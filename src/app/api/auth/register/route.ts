import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { attachSessionCookie, createSession, getClientMeta, hashPassword, verifyCsrfOrigin } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;

  const { userAgent, ip } = await getClientMeta();
  const rl = checkRateLimit(`register:${ip || "local"}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many registration attempts. Try again shortly." }, { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input", issues: parsed.error.issues }, { status: 400 });
  }

  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  const existing = db.prepare("SELECT id FROM users WHERE lower(email) = ?").get(email);
  if (existing) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  let targetExamId: number | null = parsed.data.targetExamId ?? null;
  if (targetExamId !== null) {
    const exam = db.prepare("SELECT id FROM exams WHERE id = ?").get(targetExamId);
    if (!exam) return NextResponse.json({ error: "Selected target exam does not exist." }, { status: 400 });
  } else {
    const firstExam = db.prepare("SELECT id FROM exams ORDER BY id ASC LIMIT 1").get() as { id: number } | undefined;
    targetExamId = firstExam?.id ?? null;
  }

  const passwordHash = hashPassword(parsed.data.password);
  let result;
  try {
    result = db
      .prepare(
        `INSERT INTO users (email, name, password_hash, role, target_exam_id)
         VALUES (?, ?, ?, 'student', ?)`
      )
      .run(email, parsed.data.name, passwordHash, targetExamId);
  } catch (err) {
    if (err instanceof Error && /UNIQUE constraint failed/i.test(err.message)) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }
    throw err;
  }

  const userId = Number(result.lastInsertRowid);
  const { token, expiresAt } = createSession(userId, userAgent, ip);

  const user = db
    .prepare("SELECT id, email, name, role, target_exam_id, daily_goal_minutes, exam_date, created_at FROM users WHERE id = ?")
    .get(userId);

  const res = NextResponse.json({ user }, { status: 201 });
  attachSessionCookie(res, token, expiresAt);
  return res;
}
