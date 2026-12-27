import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { computeSm2 } from "@/lib/algorithms/sm2";
import { reviewCardSchema } from "@/lib/validation";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const cardId = Number(id);
  if (!Number.isInteger(cardId) || cardId <= 0) {
    return NextResponse.json({ error: "Invalid card id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = reviewCardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid quality rating" }, { status: 400 });
  }

  try {
    const updated = withTransaction((db) => {
      const card = db
        .prepare("SELECT * FROM revision_cards WHERE id = ? AND user_id = ?")
        .get(cardId, user.id) as
        | {
            id: number;
            ease_factor: number;
            interval_days: number;
            repetitions: number;
            lapses: number;
          }
        | undefined;
      if (!card) throw new Error("CARD_NOT_FOUND");

      const next = computeSm2(
        {
          easeFactor: card.ease_factor,
          intervalDays: card.interval_days,
          repetitions: card.repetitions,
          lapses: card.lapses,
        },
        parsed.data.quality
      );

      db.prepare(
        `UPDATE revision_cards
         SET ease_factor = ?, interval_days = ?, repetitions = ?, lapses = ?,
             last_quality = ?, last_reviewed_at = datetime('now'), due_at = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(next.easeFactor, next.intervalDays, next.repetitions, next.lapses, next.quality, next.nextDueIso, card.id);

      db.prepare(
        `INSERT INTO revision_logs (card_id, user_id, quality, prev_interval, next_interval, prev_ease, next_ease)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(card.id, user.id, next.quality, card.interval_days, next.intervalDays, card.ease_factor, next.easeFactor);

      db.prepare("INSERT INTO study_events (user_id, event_type, duration_seconds, meta_json) VALUES (?, 'revision_review', 30, ?)").run(
        user.id,
        JSON.stringify({ cardId: card.id, quality: next.quality })
      );

      return { cardId: card.id, ...next };
    });

    return NextResponse.json({ review: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "CARD_NOT_FOUND") {
      return NextResponse.json({ error: "Revision card not found" }, { status: 404 });
    }
    console.error("[revision/review]", err);
    return NextResponse.json({ error: "Failed to save review" }, { status: 500 });
  }
}
