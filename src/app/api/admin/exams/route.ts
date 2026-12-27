import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createExamSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = createExamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  const exists = db.prepare("SELECT id FROM exams WHERE slug = ?").get(parsed.data.slug);
  if (exists) return NextResponse.json({ error: "Exam slug already exists" }, { status: 409 });

  const d = parsed.data;
  const res = db
    .prepare(
      `INSERT INTO exams (slug, name, short_name, category, description, total_marks, duration_minutes, default_positive_marks, default_negative_marks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(d.slug, d.name, d.shortName, d.category, d.description, d.totalMarks, d.durationMinutes, d.defaultPositiveMarks, d.defaultNegativeMarks);

  const exam = db.prepare("SELECT * FROM exams WHERE id = ?").get(Number(res.lastInsertRowid));
  return NextResponse.json({ exam }, { status: 201 });
}
