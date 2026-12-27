import { NextRequest, NextResponse } from "next/server";
import { requireUser, verifyCsrfOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { updateMistakeSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;
  const user = await requireUser();
  if (user instanceof NextResponse) return user;

  const { id } = await context.params;
  const attemptId = Number(id);
  if (!Number.isInteger(attemptId) || attemptId <= 0) {
    return NextResponse.json({ error: "Invalid attempt id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = updateMistakeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }

  const db = getDb();
  const res = db
    .prepare(
      `UPDATE question_attempts
       SET error_category = ?, reflection_note = ?
       WHERE id = ? AND user_id = ?`
    )
    .run(parsed.data.errorCategory, parsed.data.reflectionNote, attemptId, user.id);

  if (res.changes === 0) return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
