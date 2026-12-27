import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { createThreadSchema } from "@/lib/validation";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const db = getDb();
  const threads = db
    .prepare(
      `SELECT tt.*,
              (SELECT COUNT(*) FROM tutor_messages tm WHERE tm.thread_id = tt.id) AS message_count,
              e.short_name AS exam_name,
              c.name AS concept_name
       FROM tutor_threads tt
       LEFT JOIN exams e ON e.id = tt.exam_id
       LEFT JOIN concepts c ON c.id = tt.concept_id
       WHERE tt.user_id = ?
       ORDER BY tt.updated_at DESC, tt.id DESC`
    )
    .all(user.id);

  return NextResponse.json({ threads });
}

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }
  const parsed = createThreadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  let title = parsed.data.title;
  if (!title && parsed.data.questionId) {
    const q = db.prepare("SELECT pattern_tag FROM questions WHERE id = ?").get(parsed.data.questionId) as { pattern_tag: string } | undefined;
    title = q ? `Doubt: ${q.pattern_tag}` : "Question Doubt Session";
  } else if (!title && parsed.data.conceptId) {
    const c = db.prepare("SELECT name FROM concepts WHERE id = ?").get(parsed.data.conceptId) as { name: string } | undefined;
    title = c ? `Concept: ${c.name}` : "Concept Session";
  } else if (!title) {
    title = "Study Mentor Session";
  }

  const res = db
    .prepare(
      `INSERT INTO tutor_threads (user_id, title, exam_id, question_id, concept_id)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(user.id, title, parsed.data.examId ?? user.target_exam_id ?? null, parsed.data.questionId ?? null, parsed.data.conceptId ?? null);

  const thread = db.prepare("SELECT * FROM tutor_threads WHERE id = ?").get(Number(res.lastInsertRowid));
  return NextResponse.json({ thread }, { status: 201 });
}
