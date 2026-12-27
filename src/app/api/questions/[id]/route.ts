import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const qid = Number(id);
  if (!Number.isInteger(qid) || qid <= 0) {
    return NextResponse.json({ error: "Invalid question id" }, { status: 400 });
  }

  const db = getDb();
  const user = await getSessionUser();
  const row = db
    .prepare(
      `SELECT q.*, e.short_name AS exam_name, s.name AS subject_name, t.name AS topic_name, c.name AS concept_name, c.formula_notes
       FROM questions q
       JOIN exams e ON e.id = q.exam_id
       JOIN subjects s ON s.id = q.subject_id
       JOIN topics t ON t.id = q.topic_id
       JOIN concepts c ON c.id = q.concept_id
       WHERE q.id = ?`
    )
    .get(qid) as Record<string, unknown> | undefined;

  if (!row) return NextResponse.json({ error: "Question not found" }, { status: 404 });

  const stats = db
    .prepare("SELECT COUNT(*) AS attempts, SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct, AVG(time_spent_seconds) AS avg_time FROM question_attempts WHERE question_id = ?")
    .get(qid) as { attempts: number; correct: number | null; avg_time: number | null };

  const bookmarked = user
    ? Boolean(db.prepare("SELECT 1 FROM bookmarks WHERE user_id = ? AND question_id = ?").get(user.id, qid))
    : false;

  const hasAttempted = user
    ? Boolean(db.prepare("SELECT 1 FROM question_attempts WHERE user_id = ? AND question_id = ? LIMIT 1").get(user.id, qid))
    : false;

  return NextResponse.json({
    question: {
      id: row.id,
      exam_id: row.exam_id,
      subject_id: row.subject_id,
      topic_id: row.topic_id,
      concept_id: row.concept_id,
      exam_name: row.exam_name,
      subject_name: row.subject_name,
      topic_name: row.topic_name,
      concept_name: row.concept_name,
      formula_notes: row.formula_notes,
      source_type: row.source_type,
      source_note: row.source_note,
      source_url: row.source_url,
      verification_status: row.verification_status,
      year: row.year,
      shift: row.shift,
      question_type: row.question_type,
      difficulty: row.difficulty,
      difficulty_b: row.difficulty_b,
      marks: row.marks,
      negative_marks: row.negative_marks,
      stem: row.stem,
      options: safeJsonParse<string[]>(row.options_json as string, []),
      pattern_tag: row.pattern_tag,
      tags: safeJsonParse<string[]>(row.tags_json as string, []),
      is_bookmarked: bookmarked,
      // Reveal solution only after attempt (or for admins)
      correct_answer: hasAttempted || user?.role === "admin" ? safeJsonParse(row.correct_answer_json as string, null) : null,
      explanation: hasAttempted || user?.role === "admin" ? row.explanation : null,
      community: {
        attempts: stats.attempts,
        accuracy: stats.attempts > 0 ? Number(((stats.correct ?? 0) / stats.attempts).toFixed(3)) : null,
        avgTimeSeconds: stats.avg_time ? Math.round(stats.avg_time) : null,
      },
    },
  });
}
