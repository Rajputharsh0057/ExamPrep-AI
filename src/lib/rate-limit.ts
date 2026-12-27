interface Bucket {
  count: number;
  resetAt: number;
}

type GlobalWithRL = typeof globalThis & { __examprepRateLimit?: Map<string, Bucket> };
const g = globalThis as GlobalWithRL;

function getStore(): Map<string, Bucket> {
  if (!g.__examprepRateLimit) g.__examprepRateLimit = new Map();
  return g.__examprepRateLimit;
}

export function checkRateLimit(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
  const store = getStore();
  const now = Date.now();
  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    if (store.size > 5000) {
      for (const [k, v] of store.entries()) {
        if (v.resetAt <= now) store.delete(k);
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  }
  if (bucket.count >= limit) {
    return { allowed: false, retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
