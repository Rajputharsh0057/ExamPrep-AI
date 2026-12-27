export function getDatabasePath(): string {
  return process.env.DATABASE_PATH?.trim() || "./data/examprep.db";
}

export function getGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export function isAiConfigured(): boolean {
  return getGeminiApiKey() !== null;
}

export function isCookieSecure(): boolean {
  if (process.env.COOKIE_SECURE === "false") return false;
  if (process.env.COOKIE_SECURE === "true") return true;
  return process.env.NODE_ENV === "production";
}

export function getAppOrigin(): string | null {
  const o = process.env.APP_ORIGIN?.trim();
  return o && o.length > 0 ? o.replace(/\/+$/, "") : null;
}
