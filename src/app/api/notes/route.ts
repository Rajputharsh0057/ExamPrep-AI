import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createNoteSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const db = getDb();
  const examId = Number(req.nextUrl.searchParams.get("examId") || "0");
  const cond = examId > 0 ? "AND n.exam_id = ?" : "";
  const params: number[] = examId > 0 ? [user.id, examId] : [user.id];

  const notes = db
    .prepare(
      `SELECT n.*, e.short_name AS exam_name, c.name AS concept_name
       FROM user_notes n
       LEFT JOIN exams e ON e.id = n.exam_id
       LEFT JOIN concepts c ON c.id = n.concept_id
       WHERE n.user_id = ? ${cond}
       ORDER BY n.updated_at DESC, n.id DESC`
    )
    .all(...params);

  return NextResponse.json({ notes });
}

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = createNoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid note" }, { status: 400 });
  }

  const db = getDb();
  const d = parsed.data;
  const res = db
    .prepare(
      `INSERT INTO user_notes (user_id, exam_id, concept_id, question_id, title, content)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(user.id, d.examId ?? null, d.conceptId ?? null, d.questionId ?? null, d.title, d.content);

  const note = db.prepare("SELECT * FROM user_notes WHERE id = ?").get(Number(res.lastInsertRowid));
  return NextResponse.json({ note }, { status: 201 });
}
