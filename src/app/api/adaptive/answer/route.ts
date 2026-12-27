import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { recordQuestionAttempt } from "@/lib/practice";
import { attemptSchema } from "@/lib/validation";
import { z } from "zod";

const adaptiveAnswerSchema = attemptSchema.extend({
  questionId: z.number().int().positive(),
});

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
  const parsed = adaptiveAnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  try {
    const result = recordQuestionAttempt({
      userId: user.id,
      questionId: parsed.data.questionId,
      mode: "adaptive",
      selectedAnswer: parsed.data.selectedAnswer,
      timeSpentSeconds: parsed.data.timeSpentSeconds,
      confidence: parsed.data.confidence,
      errorCategory: parsed.data.errorCategory,
      reflectionNote: parsed.data.reflectionNote,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === "QUESTION_NOT_FOUND") {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }
    console.error("[adaptive/answer]", err);
    return NextResponse.json({ error: "Failed to record adaptive answer" }, { status: 500 });
  }
}
