import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getDatabasePath } from "@/lib/env";

function getPapersDir(): string {
  return path.join(path.dirname(path.resolve(process.cwd(), getDatabasePath())), "papers");
}
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

export async function GET(req: NextRequest) {
  const db = getDb();
  const examId = Number(req.nextUrl.searchParams.get("examId") || "0");
  const where = examId > 0 ? "WHERE p.exam_id = ?" : "";
  const params = examId > 0 ? [examId] : [];

  const papers = db
    .prepare(
      `SELECT p.id, p.exam_id, p.title, p.year, p.shift, p.source_type, p.file_name, p.size_bytes, p.created_at,
              e.short_name AS exam_name
       FROM exam_papers p
       JOIN exams e ON e.id = p.exam_id
       ${where}
       ORDER BY p.year DESC, p.id DESC`
    )
    .all(...params);

  return NextResponse.json({ papers });
}

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const formData = await req.formData();
  const file = formData.get("file");
  const examId = Number(formData.get("examId") || "0");
  const title = String(formData.get("title") || "").trim();
  const yearRaw = String(formData.get("year") || "").trim();
  const shift = String(formData.get("shift") || "").trim().slice(0, 40);
  const sourceType = String(formData.get("sourceType") || "official_pyq");

  if (!examId || !title) {
    return NextResponse.json({ error: "examId and title are required." }, { status: 400 });
  }
  const db = getDb();
  const examExists = db.prepare("SELECT id FROM exams WHERE id = ?").get(examId);
  if (!examExists) {
    return NextResponse.json({ error: "Selected exam not found." }, { status: 404 });
  }
  if (!["sample_guide", "official_pyq"].includes(sourceType)) {
    return NextResponse.json({ error: "Invalid sourceType." }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "PDF file is required." }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_PDF_BYTES) {
    return NextResponse.json({ error: "PDF size must be between 1 byte and 15 MB." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  // Verify real PDF magic header (%PDF-)
  if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
    return NextResponse.json({ error: "Uploaded file is not a valid PDF document." }, { status: 400 });
  }

  const papersDir = getPapersDir();
  fs.mkdirSync(papersDir, { recursive: true });
  const safeBase = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "paper.pdf";
  const storedName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}-${safeBase}`;
  const fullPath = path.join(papersDir, storedName);
  fs.writeFileSync(fullPath, buffer);

  const year = yearRaw ? Number(yearRaw) : null;
  const res = db
    .prepare(
      `INSERT INTO exam_papers (exam_id, title, year, shift, source_type, file_name, file_path, mime_type, size_bytes, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'application/pdf', ?, ?)`
    )
    .run(examId, title.slice(0, 140), year && Number.isInteger(year) ? year : null, shift, sourceType, safeBase, storedName, buffer.length, admin.id);

  const paper = db.prepare("SELECT * FROM exam_papers WHERE id = ?").get(Number(res.lastInsertRowid));
  return NextResponse.json({ paper }, { status: 201 });
}
