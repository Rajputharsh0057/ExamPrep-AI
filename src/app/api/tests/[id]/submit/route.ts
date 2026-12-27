import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { finalizeTestSession } from "@/lib/tests";

export async function POST(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const testId = Number(id);
  if (!Number.isInteger(testId) || testId <= 0) {
    return NextResponse.json({ error: "Invalid test id" }, { status: 400 });
  }

  try {
    const result = finalizeTestSession(testId, user.id, "submitted");
    return NextResponse.json({ session: result });
  } catch (err) {
    if (err instanceof Error && err.message === "TEST_NOT_FOUND") {
      return NextResponse.json({ error: "Test session not found" }, { status: 404 });
    }
    console.error("[tests/submit]", err);
    return NextResponse.json({ error: "Failed to submit test" }, { status: 500 });
  }
}
