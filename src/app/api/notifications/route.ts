import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const db = getDb();

  // Lazily create a single daily notification if SM-2 cards are due today (no duplicates)
  const dueCount = (
    db.prepare("SELECT COUNT(*) AS c FROM revision_cards WHERE user_id = ? AND due_at <= datetime('now')").get(user.id) as { c: number }
  ).c;

  if (dueCount > 0) {
    const today = new Date().toISOString().slice(0, 10);
    const existsToday = db
      .prepare(
        `SELECT 1 FROM notifications
         WHERE user_id = ? AND type = 'revision_due' AND substr(created_at, 1, 10) = ?`
      )
      .get(user.id, today);
    if (!existsToday) {
      db.prepare(
        `INSERT INTO notifications (user_id, type, title, body, link)
         VALUES (?, 'revision_due', ?, ?, '/revision')`
      ).run(user.id, `${dueCount} Smart Revision card${dueCount === 1 ? "" : "s"} due`, "Review them now before your forgetting curve drops.");
    }
  }

  // Welcome notification for newly registered users with 0 notifications
  const totalNotif = (db.prepare("SELECT COUNT(*) AS c FROM notifications WHERE user_id = ?").get(user.id) as { c: number }).c;
  if (totalNotif === 0) {
    db.prepare(
      `INSERT INTO notifications (user_id, type, title, body, link)
       VALUES (?, 'welcome', 'Welcome to ExamPrep AI', 'Start with Practice Zone or a quick Mock Test to unlock your live Exam Readiness Score.', '/practice')`
    ).run(user.id);
  }

  const notifications = db
    .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 30")
    .all(user.id);

  const unreadCount = (
    db.prepare("SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0").get(user.id) as { c: number }
  ).c;

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  let body: { id?: number; markAll?: boolean } = {};
  try {
    body = (await req.json()) as { id?: number; markAll?: boolean };
  } catch {
    body = { markAll: true };
  }

  const db = getDb();
  if (body.markAll) {
    db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(user.id);
  } else if (body.id) {
    db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?").run(body.id, user.id);
  }

  const unreadCount = (
    db.prepare("SELECT COUNT(*) AS c FROM notifications WHERE user_id = ? AND is_read = 0").get(user.id) as { c: number }
  ).c;
  return NextResponse.json({ ok: true, unreadCount });
}
