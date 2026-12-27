import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { logStudySessionSchema } from "@/lib/validation";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const db = getDb();
  const todaySeconds = (
    db
      .prepare(
        `SELECT COALESCE(SUM(duration_seconds), 0) AS s FROM study_sessions
         WHERE user_id = ? AND mode = 'focus' AND substr(completed_at, 1, 10) = date('now')`
      )
      .get(user.id) as { s: number }
  ).s;

  const weekSeconds = (
    db
      .prepare(
        `SELECT COALESCE(SUM(duration_seconds), 0) AS s FROM study_sessions
         WHERE user_id = ? AND mode = 'focus' AND completed_at >= datetime('now', '-7 days')`
      )
      .get(user.id) as { s: number }
  ).s;

  const sessions = db
    .prepare(
      `SELECT ss.*, e.short_name AS exam_name
       FROM study_sessions ss
       LEFT JOIN exams e ON e.id = ss.exam_id
       WHERE ss.user_id = ?
       ORDER BY ss.id DESC
       LIMIT 20`
    )
    .all(user.id);

  return NextResponse.json({
    todayMinutes: Math.round(todaySeconds / 60),
    weekMinutes: Math.round(weekSeconds / 60),
    dailyGoalMinutes: user.daily_goal_minutes,
    sessions,
  });
}

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = logStudySessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid session" }, { status: 400 });
  }

  const db = getDb();
  const d = parsed.data;
  const res = db
    .prepare(
      `INSERT INTO study_sessions (user_id, exam_id, label, duration_seconds, mode)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(user.id, d.examId ?? user.target_exam_id ?? null, d.label, d.durationSeconds, d.mode);

  if (d.mode === "focus") {
    db.prepare(
      `INSERT INTO study_events (user_id, event_type, duration_seconds, meta_json)
       VALUES (?, 'focus_timer', ?, ?)`
    ).run(user.id, d.durationSeconds, JSON.stringify({ label: d.label }));
  }

  const session = db.prepare("SELECT * FROM study_sessions WHERE id = ?").get(Number(res.lastInsertRowid));
  return NextResponse.json({ session }, { status: 201 });
}
