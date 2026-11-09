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

/**
 * SHARED (multi-instance) limiter, backed by PostgreSQL.
 *
 * One atomic upsert per call (fixed window; the clock comes from the database so instances with skewed clocks agree).
 * The in-memory limiter above stays in front as a cheap first gate; this one is authoritative for anything that
 * stores data or sends mail. Without DATABASE_URL, or if the database call fails, it falls back to the in-memory
 * limiter (logged once), so the form never breaks because of the limiter, and the weaker guarantee is explicit.
 */
let warnedShared = false;
export async function sharedRateLimit(key: string, limit: number, windowMs: number): Promise<RateResult> {
  const { isDatabaseConfigured, db } = await import("@/lib/server/db");
  if (!isDatabaseConfigured()) return rateLimit(`shared:${key}`, limit, windowMs);
  const secs = Math.max(1, Math.round(windowMs / 1000));
  try {
    const rows = await db().$queryRaw<{ count: number; retry: number }[]>`
      INSERT INTO "RateLimit" ("key", "windowStart", "count") VALUES (${key}, now(), 1)
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."windowStart" <= now() - make_interval(secs => ${secs}::double precision) THEN 1 ELSE "RateLimit"."count" + 1 END,
        "windowStart" = CASE WHEN "RateLimit"."windowStart" <= now() - make_interval(secs => ${secs}::double precision) THEN now() ELSE "RateLimit"."windowStart" END
      RETURNING "count", EXTRACT(EPOCH FROM ("windowStart" + make_interval(secs => ${secs}::double precision) - now()))::float8 AS retry`;
    if (Math.random() < 0.01) void db().$executeRaw`DELETE FROM "RateLimit" WHERE "windowStart" < now() - interval '2 days'`.catch(() => {});
    const { count, retry } = rows[0];
    return Number(count) > limit ? { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(Number(retry))) } : { allowed: true };
  } catch (e) {
    if (!warnedShared) {
      warnedShared = true;
      console.warn("[rate-limit] shared limiter unavailable, using per-instance memory:", e instanceof Error ? e.message.split("\n").pop() : "unknown error");
    }
    return rateLimit(`shared:${key}`, limit, windowMs);
  }
}
