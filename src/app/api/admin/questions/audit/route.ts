import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const admin = await requireAdmin();
  if (admin instanceof NextResponse) return admin;

  const db = getDb();

  const perExam = db
    .prepare(
      `SELECT e.id, e.short_name, e.name,
              COUNT(q.id) AS total,
              SUM(CASE WHEN q.verification_status = 'verified_official' THEN 1 ELSE 0 END) AS verified_official,
              SUM(CASE WHEN q.verification_status = 'sample_unverified' THEN 1 ELSE 0 END) AS sample_unverified,
              SUM(CASE WHEN q.verification_status = 'ai_practice' THEN 1 ELSE 0 END) AS ai_practice
       FROM exams e
       LEFT JOIN questions q ON q.exam_id = e.id
       GROUP BY e.id
       ORDER BY total DESC, e.id ASC`
    )
    .all();

  const duplicateStems = db
    .prepare(
      `SELECT lower(trim(stem)) AS norm_stem, COUNT(*) AS count, GROUP_CONCAT(id) AS ids
       FROM questions
       GROUP BY lower(trim(stem))
       HAVING COUNT(*) > 1
       ORDER BY count DESC
       LIMIT 25`
    )
    .all();

  const incompleteExplanations = db
    .prepare(
      `SELECT q.id, e.short_name AS exam_name, q.question_type, q.verification_status, substr(q.stem, 1, 90) AS preview, length(trim(coalesce(q.explanation, ''))) AS exp_len
       FROM questions q
       JOIN exams e ON e.id = q.exam_id
       WHERE length(trim(coalesce(q.explanation, ''))) < 15
       ORDER BY exp_len ASC, q.id DESC
       LIMIT 30`
    )
    .all();

  const missingPyqSource = db
    .prepare(
      `SELECT q.id, e.short_name AS exam_name, q.year, substr(q.stem, 1, 90) AS preview
       FROM questions q
       JOIN exams e ON e.id = q.exam_id
       WHERE q.source_type = 'pyq' AND trim(coalesce(q.source_url, '')) = ''
       ORDER BY q.id DESC
       LIMIT 30`
    )
    .all();

  return NextResponse.json({
    perExam,
    duplicateStems,
    incompleteExplanations,
    missingPyqSource,
  });
}
