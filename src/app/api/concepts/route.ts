import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const db = getDb();
  const examId = Number(req.nextUrl.searchParams.get("examId") || "0");
  const params: Array<string | number> = [];
  let where = "";
  if (examId > 0) {
    where = "WHERE s.exam_id = ?";
    params.push(examId);
  }
  const concepts = db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.summary, c.formula_notes, c.difficulty_level,
              t.id AS topic_id, t.name AS topic_name,
              s.id AS subject_id, s.name AS subject_name,
              e.id AS exam_id, e.short_name AS exam_name,
              (SELECT COUNT(*) FROM questions q WHERE q.concept_id = c.id) AS question_count
       FROM concepts c
       JOIN topics t ON t.id = c.topic_id
       JOIN subjects s ON s.id = t.subject_id
       JOIN exams e ON e.id = s.exam_id
       ${where}
       ORDER BY e.id, s.sort_order, t.sort_order, c.id`
    )
    .all(...params);

  return NextResponse.json({ concepts });
}
