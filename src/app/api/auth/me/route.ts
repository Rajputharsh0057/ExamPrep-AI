import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/validation";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null }, { status: 200 });
  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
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

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  if (parsed.data.targetExamId !== undefined && parsed.data.targetExamId !== null) {
    const exists = db.prepare("SELECT id FROM exams WHERE id = ?").get(parsed.data.targetExamId);
    if (!exists) return NextResponse.json({ error: "Target exam not found" }, { status: 400 });
  }

  const nextName = parsed.data.name ?? user.name;
  const nextExamId = parsed.data.targetExamId !== undefined ? parsed.data.targetExamId : user.target_exam_id;
  const nextGoal = parsed.data.dailyGoalMinutes ?? user.daily_goal_minutes;
  const nextDate = parsed.data.examDate !== undefined ? parsed.data.examDate : user.exam_date;

  db.prepare(
    `UPDATE users
     SET name = ?, target_exam_id = ?, daily_goal_minutes = ?, exam_date = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(nextName, nextExamId, nextGoal, nextDate, user.id);

  const updated = db
    .prepare("SELECT id, email, name, role, target_exam_id, daily_goal_minutes, exam_date, created_at FROM users WHERE id = ?")
    .get(user.id);

  return NextResponse.json({ user: updated });
}
