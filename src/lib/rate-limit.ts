import "server-only";
import { ApiError } from "./api-error";

type Bucket = { count: number; resetAt: number };
const g = globalThis as unknown as { __rateLimit?: Map<string, Bucket> };
const store = g.__rateLimit ?? new Map<string, Bucket>();
g.__rateLimit = store;

/**
 * Fixed-window in-memory limiter. Fine for a single Node instance;
 * replace with a shared store (Redis) when scaling horizontally.
 */
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const bucket = store.get(key);
  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    const retry = Math.ceil((bucket.resetAt - now) / 1000);
    throw new ApiError(429, "errors.tooMany", { seconds: retry });
  }
}

export function clientIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "local";
}
