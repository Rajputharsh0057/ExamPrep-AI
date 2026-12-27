import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const db = getDb();

  const totals = db
    .prepare(
      `SELECT COUNT(*) AS total_attempts,
              SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS total_correct,
              SUM(time_spent_seconds) AS total_time_seconds,
              AVG(time_spent_seconds) AS avg_time_seconds
       FROM question_attempts
       WHERE user_id = ?`
    )
    .get(user.id) as {
    total_attempts: number;
    total_correct: number | null;
    total_time_seconds: number | null;
    avg_time_seconds: number | null;
  };

  const mockStats = db
    .prepare(
      `SELECT COUNT(*) AS completed_tests, AVG(CASE WHEN max_score > 0 THEN score / max_score ELSE NULL END) AS avg_pct
       FROM test_sessions
       WHERE user_id = ? AND status IN ('submitted', 'expired')`
    )
    .get(user.id) as { completed_tests: number; avg_pct: number | null };

  const dueCards = (
    db.prepare("SELECT COUNT(*) AS c FROM revision_cards WHERE user_id = ? AND due_at <= datetime('now')").get(user.id) as { c: number }
  ).c;

  const ability = db
    .prepare("SELECT theta, samples FROM student_ability WHERE user_id = ? AND scope_type = 'overall' AND scope_id = 0")
    .get(user.id) as { theta: number; samples: number } | undefined;

  // Accuracy trend by day (last 30 active days)
  const dailyTrend = db
    .prepare(
      `SELECT substr(created_at, 1, 10) AS date,
              COUNT(*) AS attempts,
              SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correct,
              ROUND(AVG(is_correct) * 100.0, 1) AS accuracy_pct,
              ROUND(AVG(time_spent_seconds), 1) AS avg_time
       FROM question_attempts
       WHERE user_id = ?
       GROUP BY substr(created_at, 1, 10)
       ORDER BY date ASC
       LIMIT 30`
    )
    .all(user.id);

  // Subject mastery breakdown
  const subjectMastery = db
    .prepare(
      `SELECT s.name AS subject, e.short_name AS exam,
              COUNT(qa.id) AS attempts,
              ROUND(AVG(qa.is_correct) * 100.0, 1) AS accuracy_pct,
              ROUND(AVG(qa.time_spent_seconds), 1) AS avg_time
       FROM question_attempts qa
       JOIN questions q ON q.id = qa.question_id
       JOIN subjects s ON s.id = q.subject_id
       JOIN exams e ON e.id = q.exam_id
       WHERE qa.user_id = ?
       GROUP BY s.id
       ORDER BY attempts DESC`
    )
    .all(user.id);

  // Mock score progression
  const mockTrend = db
    .prepare(
      `SELECT id, title, score, max_score, ROUND(accuracy * 100.0, 1) AS accuracy_pct,
              substr(submitted_at, 1, 10) AS date
       FROM test_sessions
       WHERE user_id = ? AND status IN ('submitted', 'expired')
       ORDER BY id ASC
       LIMIT 20`
    )
    .all(user.id);

  // Consistency heatmap (last 56 days)
  const activityRows = db
    .prepare(
      `SELECT substr(created_at, 1, 10) AS date, COUNT(*) AS events, SUM(duration_seconds) AS seconds
       FROM study_events
       WHERE user_id = ? AND created_at >= datetime('now', '-56 days')
       GROUP BY substr(created_at, 1, 10)`
    )
    .all(user.id) as Array<{ date: string; events: number; seconds: number }>;

  const activityByDate = new Map(activityRows.map((r) => [r.date, r]));
  const heatmap: Array<{ date: string; events: number; minutes: number }> = [];
  let streak = 0;
  let countingStreak = true;
  const now = new Date();
  for (let i = 0; i < 56; i++) {
    const d = new Date(now.getTime() - i * 86_400_000).toISOString().slice(0, 10);
    const row = activityByDate.get(d);
    const events = row?.events ?? 0;
    const minutes = Math.round((row?.seconds ?? 0) / 60);
    if (countingStreak) {
      if (events > 0) streak++;
      else if (i > 0) countingStreak = false;
    }
    heatmap.unshift({ date: d, events, minutes });
  }

  // Weakest & strongest practiced concepts
  const weakConcepts = db
    .prepare(
      `SELECT c.id, c.name, s.name AS subject, e.short_name AS exam, cm.mastery_score, cm.attempts_count
       FROM concept_mastery cm
       JOIN concepts c ON c.id = cm.concept_id
       JOIN topics t ON t.id = c.topic_id
       JOIN subjects s ON s.id = t.subject_id
       JOIN exams e ON e.id = s.exam_id
       WHERE cm.user_id = ?
       ORDER BY cm.mastery_score ASC
       LIMIT 6`
    )
    .all(user.id);

  // Predicted score range for target exam based strictly on weighted mastery vs exam total_marks
  let predictedScore: {
    examName: string;
    low: number;
    high: number;
    maxMarks: number;
    coveragePct: number;
    practicedConcepts: number;
    totalConcepts: number;
    confidence: "low" | "moderate" | "good";
  } | null = null;
  if (user.target_exam_id) {
    const exam = db.prepare("SELECT id, short_name, total_marks FROM exams WHERE id = ?").get(user.target_exam_id) as
      | { id: number; short_name: string; total_marks: number }
      | undefined;
    if (exam) {
      const mRow = db
        .prepare(
          `SELECT COUNT(c.id) AS total_concepts,
                  COUNT(cm.concept_id) AS practiced_concepts,
                  AVG(cm.mastery_score) AS avg_mastery
           FROM concepts c
           JOIN topics t ON t.id = c.topic_id
           JOIN subjects s ON s.id = t.subject_id
           LEFT JOIN concept_mastery cm ON cm.concept_id = c.id AND cm.user_id = ?
           WHERE s.exam_id = ?`
        )
        .get(user.id, exam.id) as { total_concepts: number; practiced_concepts: number; avg_mastery: number | null };

      if (mRow.practiced_concepts > 0 && mRow.avg_mastery !== null) {
        const covRatio = mRow.practiced_concepts / Math.max(1, mRow.total_concepts);
        const mid = mRow.avg_mastery * exam.total_marks;
        const spread = Math.max(0.06, 0.22 * (1 - covRatio)) * exam.total_marks;
        predictedScore = {
          examName: exam.short_name,
          low: Math.max(0, Math.round(mid - spread)),
          high: Math.min(exam.total_marks, Math.round(mid + spread)),
          maxMarks: exam.total_marks,
          coveragePct: Math.round(covRatio * 100),
          practicedConcepts: mRow.practiced_concepts,
          totalConcepts: mRow.total_concepts,
          confidence: covRatio >= 0.6 ? "good" : covRatio >= 0.25 ? "moderate" : "low",
        };
      }
    }
  }

  const focusTimeSeconds = (
    db.prepare("SELECT COALESCE(SUM(duration_seconds), 0) AS s FROM study_sessions WHERE user_id = ? AND mode = 'focus'").get(user.id) as { s: number }
  ).s;

  const totalRevisionCards = (
    db.prepare("SELECT COUNT(*) AS c FROM revision_cards WHERE user_id = ?").get(user.id) as { c: number }
  ).c;

  // Exam Readiness Score (0-100): dynamically reweighted over signals that actually have real DB records
  const attemptAccNorm = totals.total_attempts > 0 ? (totals.total_correct ?? 0) / totals.total_attempts : null;
  const mockAccNorm = mockStats.avg_pct;
  const coverageNorm = predictedScore ? predictedScore.coveragePct / 100 : null;
  const revisionHealthNorm = totalRevisionCards > 0 ? Math.max(0, 1 - dueCards / totalRevisionCards) : null;

  const weights: Array<[number | null, number]> = [
    [attemptAccNorm, 0.4],
    [mockAccNorm, 0.25],
    [coverageNorm, 0.2],
    [revisionHealthNorm, 0.15],
  ];
  let wSum = 0;
  let scoreAcc = 0;
  for (const [val, w] of weights) {
    if (val !== null) {
      wSum += w;
      scoreAcc += val * w;
    }
  }
  const readinessScore = wSum > 0 ? Math.round((scoreAcc / wSum) * 100) : 0;

  const accuracy = attemptAccNorm !== null ? Number(attemptAccNorm.toFixed(4)) : null;

  return NextResponse.json({
    summary: {
      totalAttempts: totals.total_attempts,
      totalCorrect: totals.total_correct ?? 0,
      accuracy,
      totalTimeMinutes: Math.round(((totals.total_time_seconds ?? 0) + focusTimeSeconds) / 60),
      focusTimeMinutes: Math.round(focusTimeSeconds / 60),
      avgTimeSeconds: totals.avg_time_seconds ? Math.round(totals.avg_time_seconds) : 0,
      completedTests: mockStats.completed_tests,
      avgMockPct: mockStats.avg_pct !== null ? Number((mockStats.avg_pct * 100).toFixed(1)) : null,
      dueRevisionCards: dueCards,
      totalRevisionCards,
      theta: ability?.theta ?? 0,
      streakDays: streak,
      readinessScore,
      readinessBreakdown: {
        mastery: attemptAccNorm !== null ? Math.round(attemptAccNorm * 100) : null,
        mockAccuracy: mockAccNorm !== null ? Math.round(mockAccNorm * 100) : null,
        coverage: coverageNorm !== null ? Math.round(coverageNorm * 100) : null,
        revisionHealth: revisionHealthNorm !== null ? Math.round(revisionHealthNorm * 100) : null,
      },
    },
    dailyTrend,
    subjectMastery,
    mockTrend,
    heatmap,
    weakConcepts,
    predictedScore,
  });
}
