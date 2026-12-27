import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb, withTransaction } from "@/lib/db";
import { AiAuthError, AiNotConfiguredError, AiRateLimitError, buildTutorSystemContext, generateTutorReply } from "@/lib/ai";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendTutorMessageSchema } from "@/lib/validation";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const rl = checkRateLimit(`tutor:${user.id}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Please wait a moment." }, { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } });
  }

  const { id } = await context.params;
  const threadId = Number(id);
  if (!Number.isInteger(threadId) || threadId <= 0) {
    return NextResponse.json({ error: "Invalid thread id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = sendTutorMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid message" }, { status: 400 });
  }

  const db = getDb();
  const thread = db
    .prepare("SELECT * FROM tutor_threads WHERE id = ? AND user_id = ?")
    .get(threadId, user.id) as
    | { id: number; exam_id: number | null; question_id: number | null; concept_id: number | null }
    | undefined;
  if (!thread) return NextResponse.json({ error: "Thread not found" }, { status: 404 });

  if (!process.env.GEMINI_API_KEY?.trim()) {
    return NextResponse.json(
      {
        code: "AI_NOT_CONFIGURED",
        requiredEnv: "GEMINI_API_KEY",
        error: "AI Tutor requires a real GEMINI_API_KEY in .env.local. No simulated responses are returned.",
      },
      { status: 503 }
    );
  }

  const existingHistory = db
    .prepare("SELECT role, content FROM tutor_messages WHERE thread_id = ? ORDER BY id ASC LIMIT 29")
    .all(threadId) as Array<{ role: "user" | "assistant"; content: string }>;

  const historyForModel = [...existingHistory, { role: "user" as const, content: parsed.data.content }];

  try {
    const systemInstruction = buildTutorSystemContext(user.id, {
      examId: thread.exam_id,
      questionId: thread.question_id,
      conceptId: thread.concept_id,
    });
    const reply = await generateTutorReply({ systemInstruction, history: historyForModel });

    // Atomically persist both user + assistant messages ONLY after Gemini succeeds (no orphan user msgs on failure)
    const saved = withTransaction((tx) => {
      const userMsgRes = tx
        .prepare("INSERT INTO tutor_messages (thread_id, role, content) VALUES (?, 'user', ?)")
        .run(threadId, parsed.data.content);

      const assistantRes = tx
        .prepare(
          `INSERT INTO tutor_messages (thread_id, role, content, model, prompt_tokens, completion_tokens)
           VALUES (?, 'assistant', ?, ?, ?, ?)`
        )
        .run(threadId, reply.text, reply.model, reply.promptTokens, reply.completionTokens);

      tx.prepare("UPDATE tutor_threads SET updated_at = datetime('now') WHERE id = ?").run(threadId);
      tx.prepare("INSERT INTO study_events (user_id, event_type, duration_seconds, meta_json) VALUES (?, 'tutor_chat', 60, ?)").run(
        user.id,
        JSON.stringify({ threadId, model: reply.model })
      );

      return {
        userMessage: tx.prepare("SELECT * FROM tutor_messages WHERE id = ?").get(Number(userMsgRes.lastInsertRowid)),
        assistantMessage: tx.prepare("SELECT * FROM tutor_messages WHERE id = ?").get(Number(assistantRes.lastInsertRowid)),
      };
    });

    return NextResponse.json(saved);
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json({ code: "AI_NOT_CONFIGURED", requiredEnv: "GEMINI_API_KEY", error: err.message }, { status: 503 });
    }
    if (err instanceof AiRateLimitError) {
      return NextResponse.json({ code: "AI_RATE_LIMITED", error: err.message }, { status: 429 });
    }
    if (err instanceof AiAuthError) {
      return NextResponse.json({ code: "AI_AUTH_ERROR", error: err.message }, { status: 502 });
    }
    console.error("[tutor/messages]", err instanceof Error ? err.message : "unknown");
    return NextResponse.json(
      { code: "AI_UPSTREAM_ERROR", error: err instanceof Error ? err.message : "Failed to reach Gemini API." },
      { status: 502 }
    );
  }
}
