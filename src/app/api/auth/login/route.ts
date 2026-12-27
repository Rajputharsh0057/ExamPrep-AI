import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { attachSessionCookie, createSession, getClientMeta, verifyCsrfOrigin, verifyPassword } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;

  const { userAgent, ip } = await getClientMeta();
  const rl = checkRateLimit(`login:${ip || "local"}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many login attempts. Try again shortly." }, { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid credentials" }, { status: 400 });
  }

  const db = getDb();
  const email = parsed.data.email.toLowerCase();
  const row = db
    .prepare(
      `SELECT id, email, name, password_hash, role, target_exam_id, daily_goal_minutes, exam_date, created_at
       FROM users WHERE lower(email) = ?`
    )
    .get(email) as
    | {
        id: number;
        email: string;
        name: string;
        password_hash: string;
        role: "student" | "admin";
        target_exam_id: number | null;
        daily_goal_minutes: number;
        exam_date: string | null;
        created_at: string;
      }
    | undefined;

  if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  const { token, expiresAt } = createSession(row.id, userAgent, ip);
  const { password_hash: _pw, ...user } = row;
  void _pw;

  const res = NextResponse.json({ user });
  attachSessionCookie(res, token, expiresAt);
  return res;
}
