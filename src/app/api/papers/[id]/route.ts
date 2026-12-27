import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getDatabasePath } from "@/lib/env";

function getPapersDir(): string {
  return path.join(path.dirname(path.resolve(process.cwd(), getDatabasePath())), "papers");
}

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const paperId = Number(id);
  if (!Number.isInteger(paperId) || paperId <= 0) {
    return NextResponse.json({ error: "Invalid paper id" }, { status: 400 });
  }

  const db = getDb();
  const row = db.prepare("SELECT file_name, file_path, mime_type FROM exam_papers WHERE id = ?").get(paperId) as
    | { file_name: string; file_path: string; mime_type: string }
    | undefined;
  if (!row) return NextResponse.json({ error: "Paper not found" }, { status: 404 });

  const papersDir = getPapersDir();
  const resolved = path.resolve(papersDir, path.basename(row.file_path));
  if (!resolved.startsWith(papersDir + path.sep) || !fs.existsSync(resolved)) {
    return NextResponse.json({ error: "PDF file missing on disk" }, { status: 404 });
  }

  const buf = fs.readFileSync(resolved);
  const download = req.nextUrl.searchParams.get("download") === "1";
  const safeDispositionName = path.basename(row.file_name).replace(/["\r\n]/g, "_");
  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": row.mime_type || "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${safeDispositionName}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const { id } = await context.params;
  const paperId = Number(id);
  if (!Number.isInteger(paperId) || paperId <= 0) {
    return NextResponse.json({ error: "Invalid paper id" }, { status: 400 });
  }
  const db = getDb();
  const row = db.prepare("SELECT file_path FROM exam_papers WHERE id = ?").get(paperId) as { file_path: string } | undefined;
  if (!row) return NextResponse.json({ error: "Paper not found" }, { status: 404 });

  db.prepare("DELETE FROM exam_papers WHERE id = ?").run(paperId);
  const papersDir = getPapersDir();
  const resolved = path.resolve(papersDir, path.basename(row.file_path));
  if (resolved.startsWith(papersDir + path.sep) && fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
  return NextResponse.json({ ok: true });
}
