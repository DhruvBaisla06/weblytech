import { after } from "next/server";
import { buildSummary, parseInquiry, validateInquiry, type Inquiry, type InquiryResponse } from "@/lib/inquiry";
import { describeDbError, isDatabaseConfigured } from "@/lib/server/db";
import { configurationIssues, configuredChannels, deliver } from "@/lib/server/delivery";
import { processEmailLog } from "@/lib/server/email/outbox";
import { parseMeta, type Attribution } from "@/lib/server/attribution";
import { newReference, storeInquiry } from "@/lib/server/leads";
import { trustedClientIp } from "@/lib/server/client-ip";
import { rateLimit, sharedRateLimit } from "@/lib/server/rate-limit";

/**
 * POST /api/inquiry: project inquiry endpoint.
 *
 * Gates, in order (each failure returns early, nothing is delivered):
 *   1. size      body must be under MAX_BYTES                        → 413
 *   2. origin    same-origin browser request (or INQUIRY_ALLOWED_ORIGINS) → 403
 *   3. rate      per-IP and per-email sliding windows                → 429
 *   4. bot       honeypot empty, form open for at least MIN_FILL_MS  → 400 (generic)
 *   5. validate  shared schema, server-side                          → 422
 *   6. store     WITH DATABASE_URL: save the lead + queue notifications in one transaction
 *        saved                  → 200 { delivered: true, stored: true, reference }; emails are sent from the
 *                                 outbox right after the response and retried on failure (never lost)
 *        database unreachable   → fall through to direct delivery below, so the inquiry still arrives
 *   7. deliver   WITHOUT a database (or as fallback): all configured channels (lib/server/delivery.ts)
 *        none configured        → 200 { delivered: false, mode: "demo" }  (UI says "not sent")
 *        ≥1 channel accepted    → 200 { delivered: true, stored: false, reference }
 *        every channel failed   → 502 (UI shows an error, never a success)
 */
const MAX_BYTES = 32 * 1024;
const MIN_FILL_MS = 3000;
const IP_LIMIT = { limit: 5, windowMs: 10 * 60_000 };
/** Stored inquiries per client per day. Enforced in the shared (database) limiter. */
const IP_DAY_LIMIT = { limit: 25, windowMs: 24 * 60 * 60_000 };
const EMAIL_LIMIT = { limit: 3, windowMs: 60 * 60_000 };

let warnedAboutConfig = false;

function json(body: InquiryResponse, status: number, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

/** Trusted address only (see lib/server/client-ip.ts): never the client-controlled leftmost X-Forwarded-For entry. */
const clientIp = (req: Request) => trustedClientIp(req.headers);

function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  const extra = (process.env.INQUIRY_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (origin) {
    try {
      const o = new URL(origin);
      return o.host === host || extra.includes(o.origin);
    } catch {
      return false;
    }
  }
  // Browsers always send Origin on POST fetches; fall back to Fetch Metadata.
  return req.headers.get("sec-fetch-site") === "same-origin";
}

export async function POST(request: Request) {
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) return json({ ok: false, error: "Your message is too long. Please shorten it and try again." }, 413);

  if (!sameOrigin(request)) return json({ ok: false, error: "This request was blocked." }, 403);

  const ipCheck = rateLimit(`ip:${clientIp(request)}`, IP_LIMIT.limit, IP_LIMIT.windowMs);
  if (!ipCheck.allowed) {
    return json(
      { ok: false, error: "Too many inquiries from this connection. Please try again later.", retryAfter: ipCheck.retryAfterSeconds },
      429,
      { "Retry-After": String(ipCheck.retryAfterSeconds) },
    );
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }
  if (raw.length > MAX_BYTES) return json({ ok: false, error: "Your message is too long. Please shorten it and try again." }, 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }
  const inquiry = parseInquiry(body);
  if (!inquiry) return json({ ok: false, error: "Invalid request." }, 400);

  // Bot signals: deliberately generic message, nothing delivered.
  if (inquiry.hp || inquiry.elapsedMs < MIN_FILL_MS) {
    return json({ ok: false, error: "We could not accept this submission. Please review the form and try again." }, 400);
  }

  const errors = validateInquiry(inquiry);
  if (Object.keys(errors).length) return json({ ok: false, error: "Please fix the highlighted fields.", errors }, 422);

  // Authoritative, multi-instance limits (PostgreSQL). Only requests that passed validation reach this point,
  // so malformed traffic never writes to the database.
  const ip = clientIp(request);
  const limited = async (check: ReturnType<typeof sharedRateLimit>, error: string) => {
    const r = await check;
    return r.allowed ? null : json({ ok: false, error, retryAfter: r.retryAfterSeconds }, 429, { "Retry-After": String(r.retryAfterSeconds) });
  };
  const blocked =
    (await limited(sharedRateLimit(`inq-ip:${ip}`, IP_LIMIT.limit, IP_LIMIT.windowMs), "Too many inquiries from this connection. Please try again later.")) ??
    (await limited(sharedRateLimit(`inq-ip-day:${ip}`, IP_DAY_LIMIT.limit, IP_DAY_LIMIT.windowMs), "Too many inquiries from this connection today. Please try again tomorrow.")) ??
    (await limited(sharedRateLimit(`inq-email:${inquiry.email.trim().toLowerCase()}`, EMAIL_LIMIT.limit, EMAIL_LIMIT.windowMs), "We already received several inquiries from this address. We will be in touch soon."));
  if (blocked) return blocked;

  const issues = configurationIssues();
  if (issues.length && !warnedAboutConfig) {
    warnedAboutConfig = true;
    // Variable names only, never values.
    console.warn(`[inquiry] delivery configuration problems: ${issues.join("; ")}`);
  }

  if (isDatabaseConfigured()) {
    const stored = await tryStore(inquiry, parseMeta(body));
    if (stored) return json({ ok: true, delivered: true, stored: true, reference: stored }, 200);
    // Database failed: continue with direct delivery so the inquiry is not lost.
  }

  if (configuredChannels().length === 0) {
    if (isDatabaseConfigured()) {
      return json({ ok: false, error: "We could not save your inquiry right now. Nothing was sent. Please try again in a few minutes." }, 503);
    }
    if (process.env.NODE_ENV !== "production") console.info("[inquiry] demo mode: valid inquiry received, no delivery channel configured");
    return json({ ok: true, delivered: false, mode: "demo" }, 200);
  }

  const { hp: _hp, elapsedMs: _elapsed, ...fields } = inquiry;
  void _hp;
  void _elapsed;
  const ref = newReference();
  const result = await deliver({
    ...fields,
    reference: ref,
    summary: buildSummary(inquiry),
    receivedAt: new Date().toISOString(),
    source: request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "website",
  });

  // Log channel outcomes only, never the visitor's personal data.
  if (result.failed.length) console.error(`[inquiry] ${ref} delivery failures:`, result.failed);
  if (result.delivered.length === 0) {
    return json({ ok: false, error: "We could not deliver your inquiry. Nothing was sent. Please try again in a few minutes." }, 502);
  }
  return json({ ok: true, delivered: true, stored: false, reference: ref }, 200);
}

async function tryStore(inquiry: Inquiry, meta: Attribution): Promise<string | null> {
  try {
    const result = await storeInquiry(inquiry, meta);
    // Respond as soon as the lead is safe; send notifications after the response.
    // Anything that fails here stays FAILED/PENDING in the outbox and is retried by /api/cron/outbox.
    if (result.emailLogIds.length) {
      after(async () => {
        for (const id of result.emailLogIds) {
          try {
            await processEmailLog(id);
          } catch (e) {
            console.error(`[inquiry] outbox error for ${result.reference}:`, e instanceof Error ? e.message : e);
          }
        }
      });
    }
    return result.reference;
  } catch (e) {
    // Error class/message only; never the visitor's data.
    console.error(`[inquiry] could not store lead: ${describeDbError(e)}`);
    return null;
  }
}
