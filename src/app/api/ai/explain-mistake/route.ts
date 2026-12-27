import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { AiAuthError, AiNotConfiguredError, AiRateLimitError, buildTutorSystemContext, generateTutorReply } from "@/lib/ai";
import { checkRateLimit } from "@/lib/rate-limit";
import { explainMistakeSchema } from "@/lib/validation";
import { safeJsonParse } from "@/lib/format";

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const rl = checkRateLimit(`mistake:${user.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limit exceeded. Please wait a moment." }, { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = explainMistakeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  if (!process.env.GEMINI_API_KEY?.trim()) {
    return NextResponse.json(
      {
        code: "AI_NOT_CONFIGURED",
        requiredEnv: "GEMINI_API_KEY",
        error: "AI Mistake Explainer requires a real GEMINI_API_KEY in .env.local. Configure it to generate personalized mistake diagnostics.",
      },
      { status: 503 }
    );
  }

  const db = getDb();
  const q = db
    .prepare(
      `SELECT id, exam_id, concept_id, stem, options_json, correct_answer_json, explanation
       FROM questions WHERE id = ?`
    )
    .get(parsed.data.questionId) as
    | {
        id: number;
        exam_id: number;
        concept_id: number;
        stem: string;
        options_json: string;
        correct_answer_json: string;
        explanation: string;
      }
    | undefined;

  if (!q) return NextResponse.json({ error: "Question not found" }, { status: 404 });

  const options = safeJsonParse<string[]>(q.options_json, []);
  const picked = parsed.data.selectedAnswer;
  const pickedLabel = Array.isArray(picked)
    ? picked
        .map((i) => (options[i] ? `${String.fromCharCode(65 + i)}) ${options[i]}` : String(i)))
        .join(", ")
    : typeof picked === "number" && options[picked]
      ? `${String.fromCharCode(65 + picked)}) ${options[picked]}`
      : String(picked);

  try {
    const systemInstruction = buildTutorSystemContext(user.id, {
      examId: q.exam_id,
      questionId: q.id,
      conceptId: q.concept_id,
    });
    const reply = await generateTutorReply({
      systemInstruction,
      history: [
        {
          role: "user",
          content: `I answered this question wrong by choosing: ${pickedLabel}.\nExplain in clear beginner-friendly steps:\n1) Why my chosen option is wrong (the exact misconception or trap)\n2) The correct derivation\n3) One quick memory trick so I never miss this again.`,
        },
      ],
    });
    return NextResponse.json({ explanation: reply.text, model: reply.model });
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
    return NextResponse.json({ code: "AI_UPSTREAM_ERROR", error: err instanceof Error ? err.message : "Gemini request failed" }, { status: 502 });
  }
}
