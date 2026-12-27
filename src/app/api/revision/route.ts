import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { estimateRetention } from "@/lib/algorithms/sm2";
import { createRevisionCardSchema } from "@/lib/validation";
import { safeJsonParse } from "@/lib/format";

export async function GET() {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const db = getDb();
  const cardsRaw = db
    .prepare(
      `SELECT rc.*,
              q.stem, q.options_json, q.correct_answer_json, q.explanation, q.difficulty, q.year, q.pattern_tag,
              c.name AS concept_name, c.summary AS concept_summary, c.formula_notes AS concept_formulas,
              COALESCE(s.name, cs.name) AS subject_name,
              COALESCE(e.short_name, ce.short_name) AS exam_name
       FROM revision_cards rc
       LEFT JOIN questions q ON q.id = rc.question_id
       LEFT JOIN concepts qc ON qc.id = q.concept_id
       LEFT JOIN subjects s ON s.id = q.subject_id
       LEFT JOIN exams e ON e.id = q.exam_id
       LEFT JOIN concepts c ON c.id = COALESCE(rc.concept_id, q.concept_id)
       LEFT JOIN topics ct ON ct.id = c.topic_id
       LEFT JOIN subjects cs ON cs.id = ct.subject_id
       LEFT JOIN exams ce ON ce.id = cs.exam_id
       WHERE rc.user_id = ?
       ORDER BY rc.due_at ASC, rc.id ASC`
    )
    .all(user.id) as Array<Record<string, unknown>>;

  const nowMs = Date.now();
  const cards = cardsRaw.map((r) => {
    const lastMs = r.last_reviewed_at ? new Date((r.last_reviewed_at as string).replace(" ", "T") + "Z").getTime() : null;
    const dueMs = new Date((r.due_at as string).replace(" ", "T") + "Z").getTime();
    const elapsedDays = lastMs ? Math.max(0, (nowMs - lastMs) / 86_400_000) : 0;
    const retention = lastMs ? Number(estimateRetention(elapsedDays, r.interval_days as number, r.ease_factor as number).toFixed(3)) : null;

    return {
      ...r,
      due_at: String(r.due_at ?? ""),
      options: safeJsonParse<string[]>(r.options_json as string, []),
      correctAnswer: r.correct_answer_json ? safeJsonParse(r.correct_answer_json as string, null) : null,
      isDue: dueMs <= nowMs,
      retention,
    };
  });

  // 14-day review load histogram from real due_at dates
  const forecastMap = new Map<string, number>();
  for (let i = 0; i < 14; i++) {
    const d = new Date(nowMs + i * 86_400_000).toISOString().slice(0, 10);
    forecastMap.set(d, 0);
  }
  const todayStr = new Date(nowMs).toISOString().slice(0, 10);
  for (const c of cards) {
    const day = (c.due_at as string).slice(0, 10);
    const bucket = day <= todayStr ? todayStr : day;
    if (forecastMap.has(bucket)) forecastMap.set(bucket, (forecastMap.get(bucket) ?? 0) + 1);
  }
  const forecast = Array.from(forecastMap.entries()).map(([date, count]) => ({ date, count }));

  // Mistake notebook: recent incorrect attempts
  const mistakes = db
    .prepare(
      `SELECT qa.id, qa.question_id, qa.mode, qa.error_category, qa.reflection_note, qa.time_spent_seconds, qa.created_at,
              qa.selected_answer_json,
              q.stem, q.options_json, q.correct_answer_json, q.explanation, q.difficulty, q.year,
              c.name AS concept_name, s.name AS subject_name, e.short_name AS exam_name
       FROM question_attempts qa
       JOIN questions q ON q.id = qa.question_id
       JOIN concepts c ON c.id = q.concept_id
       JOIN subjects s ON s.id = q.subject_id
       JOIN exams e ON e.id = q.exam_id
       WHERE qa.user_id = ? AND qa.is_correct = 0
       ORDER BY qa.id DESC
       LIMIT 50`
    )
    .all(user.id) as Array<Record<string, unknown>>;

  const mistakeSummary = db
    .prepare(
      `SELECT error_category, COUNT(*) AS count
       FROM question_attempts
       WHERE user_id = ? AND is_correct = 0
       GROUP BY error_category`
    )
    .all(user.id);

  return NextResponse.json({
    dueCards: cards.filter((c) => c.isDue),
    upcomingCards: cards.filter((c) => !c.isDue),
    totalCards: cards.length,
    forecast,
    mistakes: mistakes.map((m) => ({
      ...m,
      options: safeJsonParse<string[]>(m.options_json as string, []),
      selectedAnswer: safeJsonParse(m.selected_answer_json as string, null),
      correctAnswer: safeJsonParse(m.correct_answer_json as string, null),
    })),
    mistakeSummary,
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
  const parsed = createRevisionCardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  const { cardType, questionId, conceptId } = parsed.data;
  if (cardType === "question") {
    if (!questionId) return NextResponse.json({ error: "questionId is required" }, { status: 400 });
    const q = db.prepare("SELECT id FROM questions WHERE id = ?").get(questionId);
    if (!q) return NextResponse.json({ error: "Question not found" }, { status: 404 });
    const existing = db.prepare("SELECT id FROM revision_cards WHERE user_id = ? AND question_id = ?").get(user.id, questionId) as
      | { id: number }
      | undefined;
    if (existing) {
      db.prepare("UPDATE revision_cards SET due_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(existing.id);
      return NextResponse.json({ id: existing.id, created: false });
    }
    const res = db.prepare("INSERT INTO revision_cards (user_id, card_type, question_id, due_at) VALUES (?, 'question', ?, datetime('now'))").run(user.id, questionId);
    return NextResponse.json({ id: Number(res.lastInsertRowid), created: true }, { status: 201 });
  }

  if (!conceptId) return NextResponse.json({ error: "conceptId is required" }, { status: 400 });
  const c = db.prepare("SELECT id FROM concepts WHERE id = ?").get(conceptId);
  if (!c) return NextResponse.json({ error: "Concept not found" }, { status: 404 });
  const existing = db.prepare("SELECT id FROM revision_cards WHERE user_id = ? AND concept_id = ?").get(user.id, conceptId) as
    | { id: number }
    | undefined;
  if (existing) {
    db.prepare("UPDATE revision_cards SET due_at = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(existing.id);
    return NextResponse.json({ id: existing.id, created: false });
  }
  const res = db.prepare("INSERT INTO revision_cards (user_id, card_type, concept_id, due_at) VALUES (?, 'concept', ?, datetime('now'))").run(user.id, conceptId);
  return NextResponse.json({ id: Number(res.lastInsertRowid), created: true }, { status: 201 });
}
