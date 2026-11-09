/**
 * Basic sliding-window rate limiter (server only).
 *
 * LIMITATION: state lives in this server instance's memory. On a single
 * Node server this is effective. On serverless/edge platforms each instance
 * keeps its own window, so treat it as a speed bump, not a guarantee. For
 * stronger protection swap `hits` for a shared store (Redis/Upstash, a KV
 * store, or the hosting platform's rate-limit/WAF rules); the interface
 * below stays the same.
 */
const hits = new Map<string, number[]>();
let lastSweep = 0;

export type RateResult = { allowed: true } | { allowed: false; retryAfterSeconds: number };

export function rateLimit(key: string, limit: number, windowMs: number): RateResult {
  const now = Date.now();
  // Occasionally drop stale keys so memory cannot grow without bound.
  if (now - lastSweep > 60_000) {
    lastSweep = now;
    for (const [k, times] of hits) if (!times.some((t) => now - t < windowMs)) hits.delete(k);
  }
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return { allowed: false, retryAfterSeconds: Math.ceil((windowMs - (now - recent[0])) / 1000) };
  }
  recent.push(now);
  hits.set(key, recent);
  return { allowed: true };
}
