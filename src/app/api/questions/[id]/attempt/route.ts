import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { recordQuestionAttempt } from "@/lib/practice";
import { attemptSchema } from "@/lib/validation";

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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = attemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  try {
    const result = recordQuestionAttempt({
      userId: user.id,
      questionId: qid,
      mode: "pyq",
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
    console.error("[questions/attempt]", err);
    return NextResponse.json({ error: "Failed to record attempt" }, { status: 500 });
  }
}
