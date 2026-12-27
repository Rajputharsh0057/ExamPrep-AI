import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const db = getDb();
  const user = await getSessionUser();
  const examIdParam = Number(req.nextUrl.searchParams.get("examId") || "0");
  const examId = examIdParam || user?.target_exam_id || (db.prepare("SELECT id FROM exams ORDER BY id ASC LIMIT 1").get() as { id: number } | undefined)?.id || 0;

  const exam = db.prepare("SELECT id, name, short_name FROM exams WHERE id = ?").get(examId);
  if (!exam) return NextResponse.json({ error: "Exam not found" }, { status: 404 });

  const totalQuestions = (db.prepare("SELECT COUNT(*) AS c FROM questions WHERE exam_id = ?").get(examId) as { c: number }).c;

  // Year list
  const years = (
    db.prepare("SELECT DISTINCT year FROM questions WHERE exam_id = ? AND year IS NOT NULL ORDER BY year ASC").all(examId) as Array<{ year: number }>
  ).map((y) => y.year);

  // Subject difficulty mix
  const subjectMix = db.prepare(
    `SELECT s.id, s.name,
            COUNT(q.id) AS total,
            SUM(CASE WHEN q.difficulty = 'easy' THEN 1 ELSE 0 END) AS easy,
            SUM(CASE WHEN q.difficulty = 'medium' THEN 1 ELSE 0 END) AS medium,
            SUM(CASE WHEN q.difficulty = 'hard' THEN 1 ELSE 0 END) AS hard,
            AVG(q.difficulty_b) AS avg_b
     FROM subjects s
     LEFT JOIN questions q ON q.subject_id = s.id
     WHERE s.exam_id = ?
     GROUP BY s.id
     ORDER BY s.sort_order ASC`
  ).all(examId);

  // Topic frequency + user accuracy for ROI ranking
  const topics = db
    .prepare(
      `SELECT t.id, t.name, t.weightage_hint, s.name AS subject_name,
              COUNT(q.id) AS question_count,
              AVG(CASE q.difficulty WHEN 'easy' THEN 1.5 WHEN 'medium' THEN 3.0 ELSE 4.5 END) AS diff_score
       FROM topics t
       JOIN subjects s ON s.id = t.subject_id
       LEFT JOIN questions q ON q.topic_id = t.id
       WHERE s.exam_id = ?
       GROUP BY t.id
       ORDER BY question_count DESC, t.weightage_hint DESC`
    )
    .all(examId) as Array<{ id: number; name: string; weightage_hint: number; subject_name: string; question_count: number; diff_score: number | null }>;

  const yearTopicRows = db
    .prepare(
      `SELECT topic_id, year, COUNT(*) AS cnt
       FROM questions
       WHERE exam_id = ? AND year IS NOT NULL
       GROUP BY topic_id, year`
    )
    .all(examId) as Array<{ topic_id: number; year: number; cnt: number }>;

  const heatmap = topics.map((t) => {
    const byYear: Record<number, number> = {};
    for (const y of years) byYear[y] = 0;
    for (const r of yearTopicRows) {
      if (r.topic_id === t.id) byYear[r.year] = r.cnt;
    }

    let userAccuracy: number | null = null;
    let userAttempts = 0;
    if (user) {
      const a = db
        .prepare(
          `SELECT COUNT(*) AS attempts, SUM(CASE WHEN qa.is_correct = 1 THEN 1 ELSE 0 END) AS correct
           FROM question_attempts qa
           JOIN questions q ON q.id = qa.question_id
           WHERE qa.user_id = ? AND q.topic_id = ?`
        )
        .get(user.id, t.id) as { attempts: number; correct: number | null };
      userAttempts = a.attempts;
      userAccuracy = a.attempts > 0 ? Number(((a.correct ?? 0) / a.attempts).toFixed(3)) : null;
    }

    const weightagePct = totalQuestions > 0 ? Number(((t.question_count / totalQuestions) * 100).toFixed(1)) : 0;
    const clampedAcc = userAccuracy !== null ? Math.min(0.95, Math.max(0, userAccuracy)) : 0.45;
    const roiScore = Number((weightagePct * (1 - clampedAcc) * (1 + (t.diff_score ?? 3) / 10)).toFixed(1));

    return {
      topicId: t.id,
      topicName: t.name,
      subjectName: t.subject_name,
      questionCount: t.question_count,
      weightagePct,
      userAttempts,
      userAccuracy,
      roiScore,
      byYear,
    };
  });

  // Top recurring question patterns
  const patterns = db
    .prepare(
      `SELECT pattern_tag, COUNT(*) AS count, s.name AS subject_name,
              ROUND(AVG(CASE difficulty WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END), 2) AS avg_diff
       FROM questions q
       JOIN subjects s ON s.id = q.subject_id
       WHERE q.exam_id = ?
       GROUP BY q.pattern_tag, s.name
       ORDER BY count DESC, pattern_tag ASC
       LIMIT 12`
    )
    .all(examId);

  const blueprint = [...heatmap]
    .sort((a, b) => b.roiScore - a.roiScore)
    .map((h, idx) => ({
      priority: idx + 1,
      ...h,
      recommendedSharePct: Math.max(5, Math.round((h.weightagePct / 100) * 100)),
    }));

  const sourceBreakdown = db
    .prepare("SELECT source_type, COUNT(*) AS count FROM questions WHERE exam_id = ? GROUP BY source_type")
    .all(examId) as Array<{ source_type: string; count: number }>;

  const yearlyTrends = years.map((y) => {
    const row = db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN difficulty = 'easy' THEN 1 ELSE 0 END) AS easy,
                SUM(CASE WHEN difficulty = 'medium' THEN 1 ELSE 0 END) AS medium,
                SUM(CASE WHEN difficulty = 'hard' THEN 1 ELSE 0 END) AS hard
         FROM questions WHERE exam_id = ? AND year = ?`
      )
      .get(examId, y) as { total: number; easy: number; medium: number; hard: number };
    return { year: String(y), ...row };
  });

  return NextResponse.json({
    exam,
    totalQuestions,
    sourceBreakdown,
    yearlyTrends,
    years,
    subjectMix,
    heatmap,
    patterns,
    blueprint,
  });
}
