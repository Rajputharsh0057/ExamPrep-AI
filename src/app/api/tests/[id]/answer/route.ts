import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { finalizeTestSession } from "@/lib/tests";
import { saveTestAnswerSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const testId = Number(id);
  if (!Number.isInteger(testId) || testId <= 0) {
    return NextResponse.json({ error: "Invalid test id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = saveTestAnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  const session = db
    .prepare("SELECT id, status, ends_at, tab_switches FROM test_sessions WHERE id = ? AND user_id = ?")
    .get(testId, user.id) as { id: number; status: string; ends_at: string; tab_switches: number } | undefined;

  if (!session) return NextResponse.json({ error: "Test session not found" }, { status: 404 });
  if (session.status !== "in_progress") {
    return NextResponse.json({ error: "Test is already submitted", status: session.status }, { status: 409 });
  }

  const endsMs = new Date(session.ends_at.replace(" ", "T") + "Z").getTime();
  if (Date.now() >= endsMs) {
    finalizeTestSession(testId, user.id, "expired");
    return NextResponse.json({ error: "Test time has expired and was auto-submitted.", status: "expired" }, { status: 409 });
  }

  const serialized = parsed.data.selectedAnswer === null ? null : JSON.stringify(parsed.data.selectedAnswer);
  const res = db
    .prepare(
      `UPDATE test_items
       SET selected_answer_json = ?, status = ?, time_spent_seconds = ?, updated_at = datetime('now')
       WHERE test_session_id = ? AND question_id = ?`
    )
    .run(serialized, parsed.data.status, parsed.data.timeSpentSeconds, testId, parsed.data.questionId);

  if (res.changes === 0) {
    return NextResponse.json({ error: "Question not part of this test session" }, { status: 404 });
  }

  if (parsed.data.tabSwitches !== undefined && parsed.data.tabSwitches > session.tab_switches) {
    db.prepare("UPDATE test_sessions SET tab_switches = ? WHERE id = ?").run(parsed.data.tabSwitches, testId);
  }

  return NextResponse.json({ ok: true, remainingSeconds: Math.max(0, Math.floor((endsMs - Date.now()) / 1000)) });
}
