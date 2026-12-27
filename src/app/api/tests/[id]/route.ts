import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { finalizeTestSession } from "@/lib/tests";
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
  let session = db
    .prepare(
      `SELECT ts.*, e.short_name AS exam_name
       FROM test_sessions ts
       JOIN exams e ON e.id = ts.exam_id
       WHERE ts.id = ? AND ts.user_id = ?`
    )
    .get(testId, user.id) as { id: number; status: string; ends_at: string; [k: string]: unknown } | undefined;

  if (!session) return NextResponse.json({ error: "Test session not found" }, { status: 404 });

  // Server-authoritative timer expiry enforcement
  const endsMs = new Date(session.ends_at.replace(" ", "T") + "Z").getTime();
  if (session.status === "in_progress" && Date.now() >= endsMs) {
    finalizeTestSession(testId, user.id, "expired");
    session = db
      .prepare(
        `SELECT ts.*, e.short_name AS exam_name
         FROM test_sessions ts
         JOIN exams e ON e.id = ts.exam_id
         WHERE ts.id = ? AND ts.user_id = ?`
      )
      .get(testId, user.id) as { id: number; status: string; ends_at: string; [k: string]: unknown };
  }

  // Never include correct_answer_json or explanation during active attempt
  const items = db
    .prepare(
      `SELECT ti.id, ti.question_id, ti.position, ti.status, ti.selected_answer_json, ti.time_spent_seconds,
              q.stem, q.options_json, q.question_type, q.difficulty, q.year, q.pattern_tag, q.source_type, q.source_note,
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

  return NextResponse.json({
    session: {
      ...session,
      remainingSeconds: Math.max(0, Math.floor((endsMs - Date.now()) / 1000)),
      serverNow: new Date().toISOString(),
    },
    items: items.map((i) => ({
      ...i,
      options: safeJsonParse<string[]>(i.options_json as string, []),
      selectedAnswer: i.selected_answer_json ? safeJsonParse(i.selected_answer_json as string, null) : null,
    })),
  });
}
