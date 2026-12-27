import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { bookmarkSchema } from "@/lib/validation";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const qid = Number(id);
  if (!Number.isInteger(qid) || qid <= 0) {
    return NextResponse.json({ error: "Invalid question id" }, { status: 400 });
  }

  const db = getDb();
  const q = db.prepare("SELECT id FROM questions WHERE id = ?").get(qid);
  if (!q) return NextResponse.json({ error: "Question not found" }, { status: 404 });

  let note = "";
  try {
    const body = await req.json();
    const parsed = bookmarkSchema.safeParse(body);
    if (parsed.success && parsed.data.note) note = parsed.data.note;
  } catch {
    // optional body
  }

  const existing = db.prepare("SELECT 1 FROM bookmarks WHERE user_id = ? AND question_id = ?").get(user.id, qid);
  if (existing) {
    db.prepare("DELETE FROM bookmarks WHERE user_id = ? AND question_id = ?").run(user.id, qid);
    return NextResponse.json({ bookmarked: false });
  }

  db.prepare("INSERT INTO bookmarks (user_id, question_id, note) VALUES (?, ?, ?)").run(user.id, qid, note);
  // Also schedule bookmarked question into Smart Revision if not already there
  const rev = db
    .prepare("SELECT id FROM revision_cards WHERE user_id = ? AND card_type = 'question' AND question_id = ?")
    .get(user.id, qid);
  if (!rev) {
    db.prepare("INSERT INTO revision_cards (user_id, card_type, question_id, due_at) VALUES (?, 'question', ?, datetime('now'))").run(user.id, qid);
  }
  return NextResponse.json({ bookmarked: true });
}
