import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET() {
  const db = getDb();
  const user = await getSessionUser();

  const exams = db
    .prepare(
      `SELECT e.*,
              (SELECT COUNT(*) FROM subjects s WHERE s.exam_id = e.id) AS subject_count,
              (SELECT COUNT(*) FROM topics t JOIN subjects s ON s.id = t.subject_id WHERE s.exam_id = e.id) AS topic_count,
              (SELECT COUNT(*) FROM concepts c JOIN topics t ON t.id = c.topic_id JOIN subjects s ON s.id = t.subject_id WHERE s.exam_id = e.id) AS concept_count,
              (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS question_count
       FROM exams e
       ORDER BY e.id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  const enriched = exams.map((exam) => {
    if (!user) return { ...exam, attempted_count: 0, correct_count: 0, avg_mastery: 0 };
    const stats = db
      .prepare(
        `SELECT COUNT(DISTINCT qa.question_id) AS attempted_count,
                SUM(CASE WHEN qa.is_correct = 1 THEN 1 ELSE 0 END) AS correct_count,
                COUNT(*) AS total_attempts
         FROM question_attempts qa
         JOIN questions q ON q.id = qa.question_id
         WHERE qa.user_id = ? AND q.exam_id = ?`
      )
      .get(user.id, exam.id as number) as { attempted_count: number; correct_count: number | null; total_attempts: number };
    const mastery = db
      .prepare(
        `SELECT AVG(cm.mastery_score) AS avg_m
         FROM concept_mastery cm
         JOIN concepts c ON c.id = cm.concept_id
         JOIN topics t ON t.id = c.topic_id
         JOIN subjects s ON s.id = t.subject_id
         WHERE cm.user_id = ? AND s.exam_id = ?`
      )
      .get(user.id, exam.id as number) as { avg_m: number | null };

    return {
      ...exam,
      attempted_count: stats.attempted_count,
      correct_count: stats.correct_count ?? 0,
      total_attempts: stats.total_attempts,
      avg_mastery: mastery.avg_m ?? 0,
    };
  });

  return NextResponse.json({ exams: enriched });
}
