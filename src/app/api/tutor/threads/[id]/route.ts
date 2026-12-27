import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const threadId = Number(id);
  if (!Number.isInteger(threadId) || threadId <= 0) {
    return NextResponse.json({ error: "Invalid thread id" }, { status: 400 });
  }

  const db = getDb();
  const thread = db
    .prepare("SELECT * FROM tutor_threads WHERE id = ? AND user_id = ?")
    .get(threadId, user.id);
  if (!thread) return NextResponse.json({ error: "Thread not found" }, { status: 404 });

  const messages = db
    .prepare("SELECT * FROM tutor_messages WHERE thread_id = ? ORDER BY id ASC")
    .all(threadId);

  return NextResponse.json({ thread, messages });
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const threadId = Number(id);
  if (!Number.isInteger(threadId) || threadId <= 0) {
    return NextResponse.json({ error: "Invalid thread id" }, { status: 400 });
  }
  const db = getDb();
  const res = db.prepare("DELETE FROM tutor_threads WHERE id = ? AND user_id = ?").run(threadId, user.id);
  if (res.changes === 0) return NextResponse.json({ error: "Thread not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
