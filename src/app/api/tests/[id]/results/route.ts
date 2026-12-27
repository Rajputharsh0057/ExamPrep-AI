import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { safeJsonParse } from "@/lib/format";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const testId = Number(id);
  if (!Number.isInteger(testId) || testId <= 0) {
    return NextResponse.json({ error: "Invalid test id" }, { status: 400 });
  }

  const db = getDb();
  const session = db
    .prepare(
      `SELECT ts.*, e.short_name AS exam_name, e.name AS exam_full_name
       FROM test_sessions ts
       JOIN exams e ON e.id = ts.exam_id
       WHERE ts.id = ? AND ts.user_id = ?`
    )
    .get(testId, user.id) as { id: number; exam_id: number; status: string; score: number; max_score: number; [k: string]: unknown } | undefined;

  if (!session) return NextResponse.json({ error: "Test session not found" }, { status: 404 });
  if (session.status === "in_progress") {
    return NextResponse.json({ error: "Submit the test first to view results." }, { status: 409 });
  }

  const items = db
    .prepare(
      `SELECT ti.*, q.stem, q.options_json, q.correct_answer_json, q.explanation, q.difficulty, q.year, q.pattern_tag,
              q.question_type, q.source_type, q.source_note, q.source_url, q.verification_status,
              q.subject_id, q.topic_id, q.concept_id,
              s.name AS subject_name, t.name AS topic_name, c.name AS concept_name
       FROM test_items ti
       JOIN questions q ON q.id = ti.question_id
       JOIN subjects s ON s.id = q.subject_id
       JOIN topics t ON t.id = q.topic_id
       JOIN concepts c ON c.id = q.concept_id
       WHERE ti.test_session_id = ?
       ORDER BY ti.position ASC`
    )
    .all(testId) as Array<Record<string, unknown>>;

  const subjectMap = new Map<string, { subject: string; total: number; correct: number; wrong: number; unattempted: number; score: number; time: number }>();
  for (const item of items) {
    const key = item.subject_name as string;
    const cur = subjectMap.get(key) ?? { subject: key, total: 0, correct: 0, wrong: 0, unattempted: 0, score: 0, time: 0 };
    cur.total++;
    cur.time += (item.time_spent_seconds as number) || 0;
    cur.score = Number((cur.score + ((item.marks_awarded as number) || 0)).toFixed(2));
    if (item.is_correct === 1) cur.correct++;
    else if (item.is_correct === 0) cur.wrong++;
    else cur.unattempted++;
    subjectMap.set(key, cur);
  }

  // Real peer percentile computed strictly from submitted DB sessions for the same exam.
  // Never show a misleading 100%ile when cohort size is too small.
  const MIN_PERCENTILE_SAMPLE = 5;
  const myPct = session.max_score > 0 ? session.score / session.max_score : 0;
  const peers = db
    .prepare(
      `SELECT score, max_score FROM test_sessions
       WHERE exam_id = ? AND status IN ('submitted', 'expired') AND max_score > 0`
    )
    .all(session.exam_id) as Array<{ score: number; max_score: number }>;

  const peerSampleSize = peers.length;
  const hasSufficientData = peerSampleSize >= MIN_PERCENTILE_SAMPLE;
  const strictlyLower = peers.filter((p) => p.score / p.max_score < myPct).length;
  const equal = peers.filter((p) => Math.abs(p.score / p.max_score - myPct) < 1e-9).length;
  // Standard mid-rank percentile formula: (L + 0.5 * E) / N * 100
  const percentile = hasSufficientData
    ? Number((((strictlyLower + 0.5 * equal) / peerSampleSize) * 100).toFixed(1))
    : null;

  return NextResponse.json({
    session,
    percentile,
    percentileStatus: hasSufficientData ? "ready" : "insufficient_data",
    minSampleRequired: MIN_PERCENTILE_SAMPLE,
    peerSampleSize,
    subjectBreakdown: Array.from(subjectMap.values()),
    items: items.map((i) => ({
      ...i,
      options: safeJsonParse<string[]>(i.options_json as string, []),
      selectedAnswer: i.selected_answer_json ? safeJsonParse(i.selected_answer_json as string, null) : null,
      correctAnswer: safeJsonParse(i.correct_answer_json as string, null),
    })),
  });
}
