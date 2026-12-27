import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { clearSessionCookie, destroySessionByToken, SESSION_COOKIE_NAME, verifyCsrfOrigin } from "@/lib/auth";

export async function POST() {
  const csrf = await verifyCsrfOrigin();
  if (csrf) return csrf;

  const store = await cookies();
  destroySessionByToken(store.get(SESSION_COOKIE_NAME)?.value);
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
