import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { getDb } from "./db";
import { getAppOrigin, isCookieSecure } from "./env";

export const SESSION_COOKIE_NAME = "examprep_session";
const SESSION_TTL_DAYS = 14;
const SCRYPT_KEYLEN = 64;

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: "student" | "admin";
  target_exam_id: number | null;
  daily_goal_minutes: number;
  exam_date: string | null;
  created_at: string;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
    const expected = Buffer.from(hexHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function createSession(userId: number, userAgent = "", ip = ""): { token: string; expiresAt: Date } {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  const ipHash = ip ? sha256Hex(ip).slice(0, 16) : "";

  // Prune expired sessions lazily
  db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();
  db.prepare(
    `INSERT INTO sessions (user_id, token_hash, user_agent, ip_hash, expires_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(userId, tokenHash, userAgent.slice(0, 255), ipHash, expiresAt.toISOString().replace("T", " ").slice(0, 19));

  return { token, expiresAt };
}

export function destroySessionByToken(token: string | undefined): void {
  if (!token) return;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha256Hex(token));
}

export function attachSessionCookie(res: NextResponse, token: string, expiresAt: Date): void {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isCookieSecure(),
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isCookieSecure(),
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return getUserBySessionToken(token);
}

export function getUserBySessionToken(token: string): AuthUser | null {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.target_exam_id, u.daily_goal_minutes, u.exam_date, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`
    )
    .get(sha256Hex(token)) as AuthUser | undefined;
  return row ?? null;
}

export async function requireUser(): Promise<AuthUser | NextResponse> {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  return user;
}

export async function requireAdmin(): Promise<AuthUser | NextResponse> {
  const user = await requireUser();
  if (user instanceof NextResponse) return user;
  if (user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  return user;
}

export async function verifyCsrfOrigin(): Promise<NextResponse | null> {
  const h = await headers();
  const origin = h.get("origin");
  if (!origin) return null; // Non-browser clients / same-origin curl without Origin header
  const host = h.get("x-forwarded-host") || h.get("host");
  const configured = getAppOrigin();
  try {
    const originUrl = new URL(origin);
    if (configured && originUrl.origin === configured) return null;
    if (host && originUrl.host === host) return null;
  } catch {
    return NextResponse.json({ error: "Invalid Origin header" }, { status: 403 });
  }
  return NextResponse.json({ error: "CSRF origin check failed" }, { status: 403 });
}

export async function getClientMeta(): Promise<{ userAgent: string; ip: string }> {
  const h = await headers();
  const userAgent = h.get("user-agent") || "";
  const ip = (h.get("x-forwarded-for") || h.get("x-real-ip") || "").split(",")[0].trim();
  return { userAgent, ip };
}
