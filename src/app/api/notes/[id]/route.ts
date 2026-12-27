import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { updateNoteSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const noteId = Number(id);
  if (!Number.isInteger(noteId) || noteId <= 0) {
    return NextResponse.json({ error: "Invalid note id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = updateNoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid note" }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare("SELECT * FROM user_notes WHERE id = ? AND user_id = ?").get(noteId, user.id) as
    | { title: string; content: string }
    | undefined;
  if (!existing) return NextResponse.json({ error: "Note not found" }, { status: 404 });

  db.prepare(
    `UPDATE user_notes SET title = ?, content = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?`
  ).run(parsed.data.title ?? existing.title, parsed.data.content ?? existing.content, noteId, user.id);

  const note = db.prepare("SELECT * FROM user_notes WHERE id = ?").get(noteId);
  return NextResponse.json({ note });
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const noteId = Number(id);
  if (!Number.isInteger(noteId) || noteId <= 0) {
    return NextResponse.json({ error: "Invalid note id" }, { status: 400 });
  }
  const db = getDb();
  const res = db.prepare("DELETE FROM user_notes WHERE id = ? AND user_id = ?").run(noteId, user.id);
  if (res.changes === 0) return NextResponse.json({ error: "Note not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
