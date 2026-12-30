import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { safeJsonParse } from "@/lib/format";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT b.question_id, b.note, b.created_at,
              q.stem, q.options_json, q.correct_answer_json, q.explanation, q.difficulty, q.year, q.source_type, q.verification_status, q.source_url, q.pattern_tag,
              e.short_name AS exam_name, s.name AS subject_name, c.name AS concept_name
       FROM bookmarks b
       JOIN questions q ON q.id = b.question_id
       JOIN exams e ON e.id = q.exam_id
       JOIN subjects s ON s.id = q.subject_id
       JOIN concepts c ON c.id = q.concept_id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`
    )
    .all(user.id) as Array<Record<string, unknown>>;

  return NextResponse.json({
    bookmarks: rows.map((r) => ({
      ...r,
      options: safeJsonParse<string[]>(r.options_json as string, []),
      correctAnswer: safeJsonParse(r.correct_answer_json as string, null),
    })),
  });
}
