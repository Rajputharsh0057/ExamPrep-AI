import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const db = getDb();
  const user = await getSessionUser();

  const exam = db.prepare("SELECT * FROM exams WHERE slug = ?").get(slug) as { id: number } | undefined;
  if (!exam) return NextResponse.json({ error: "Exam not found" }, { status: 404 });

  const subjects = db
    .prepare("SELECT * FROM subjects WHERE exam_id = ? ORDER BY sort_order ASC, id ASC")
    .all(exam.id) as Array<{ id: number; name: string; slug: string; description: string }>;

  const topics = db
    .prepare(
      `SELECT t.*, (SELECT COUNT(*) FROM questions q WHERE q.topic_id = t.id) AS question_count
       FROM topics t
       JOIN subjects s ON s.id = t.subject_id
       WHERE s.exam_id = ?
       ORDER BY t.sort_order ASC, t.id ASC`
    )
    .all(exam.id) as Array<{ id: number; subject_id: number; name: string; slug: string; weightage_hint: number; question_count: number }>;

  const concepts = db
    .prepare(
      `SELECT c.*,
              (SELECT COUNT(*) FROM questions q WHERE q.concept_id = c.id) AS question_count,
              ${user ? "COALESCE(cm.mastery_score, 0)" : "0"} AS mastery_score,
              ${user ? "COALESCE(cm.attempts_count, 0)" : "0"} AS attempts_count
       FROM concepts c
       JOIN topics t ON t.id = c.topic_id
       JOIN subjects s ON s.id = t.subject_id
       ${user ? "LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = ?" : ""}
       WHERE s.exam_id = ?
       ORDER BY c.difficulty_level ASC, c.id ASC`
    )
    .all(...(user ? [user.id, exam.id] : [exam.id])) as Array<{ id: number; topic_id: number; [k: string]: unknown }>;

  const tree = subjects.map((s) => ({
    ...s,
    topics: topics
      .filter((t) => t.subject_id === s.id)
      .map((t) => ({
        ...t,
        concepts: concepts.filter((c) => c.topic_id === t.id),
      })),
  }));

  const years = db
    .prepare("SELECT DISTINCT year FROM questions WHERE exam_id = ? AND year IS NOT NULL ORDER BY year DESC")
    .all(exam.id) as Array<{ year: number }>;

  return NextResponse.json({
    exam,
    subjects: tree,
    years: years.map((y) => y.year),
  });
}
