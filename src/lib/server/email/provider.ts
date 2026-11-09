import { createHmac } from "node:crypto";

/**
 * Outbound transport primitives (server only). Pure HTTPS, no SDKs.
 *
 *   RESEND_API_KEY      Resend API key
 *   INQUIRY_EMAIL_FROM  verified sender, e.g. "Webly Tech <hello@your-domain.example>"
 *   INQUIRY_WEBHOOK_URL / INQUIRY_WEBHOOK_SECRET  optional signed webhook (Zapier, Make, n8n, Slack…)
 *   RESEND_API_BASE     TESTING ONLY: point at a local mock Resend (http://127.0.0.1:…). Ignored unless it is
 *                       https://api.resend.com or a loopback address, so a misconfiguration can never send the key elsewhere.
 *
 * "SENT" in the outbox means Resend ACCEPTED the message (HTTP 2xx with an id). It is not proof of inbox
 * delivery; bounces are visible in the Resend dashboard (or via Resend webhooks if added later).
 */
const TIMEOUT_MS = 10_000;
const DEFAULT_RESEND = "https://api.resend.com";

export function resendBase(): string {
  const v = process.env.RESEND_API_BASE?.trim();
  if (!v) return DEFAULT_RESEND;
  try {
    const u = new URL(v);
    if (u.origin === DEFAULT_RESEND) return DEFAULT_RESEND;
    if (u.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname) && process.env.VERCEL_ENV === undefined) return u.origin;
  } catch {}
  return DEFAULT_RESEND;
}

export const emailConfigured = () => !!(process.env.RESEND_API_KEY && process.env.INQUIRY_EMAIL_FROM);
export const webhookConfigured = () => !!process.env.INQUIRY_WEBHOOK_URL;

export class DeliveryError extends Error {
  /** Permanent errors (bad address, rejected sender) are not retried. */
  constructor(message: string, public permanent = false) {
    super(message);
  }
}

export type OutboundEmail = { to: string[]; subject: string; text: string; replyTo?: string; idempotencyKey?: string };

/** Sends one plain-text email. Visitor input is never interpreted as HTML. Returns the provider message id. */
export async function sendEmail(m: OutboundEmail): Promise<string | null> {
  if (!emailConfigured()) throw new DeliveryError("email provider not configured", true);
  let res: Response;
  try {
    res = await fetch(`${resendBase()}/emails`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        // Resend de-duplicates retries carrying the same key for 24h.
        ...(m.idempotencyKey ? { "Idempotency-Key": m.idempotencyKey } : {}),
      },
      body: JSON.stringify({ from: process.env.INQUIRY_EMAIL_FROM, to: m.to, subject: m.subject, text: m.text, ...(m.replyTo ? { reply_to: m.replyTo } : {}) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    throw new DeliveryError(e instanceof Error && e.name === "TimeoutError" ? "email provider timed out" : "email provider unreachable");
  }
  if (!res.ok) {
    // 4xx other than 408/429 mean the request itself is wrong: retrying will not help.
    const permanent = res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429;
    throw new DeliveryError(`email provider responded ${res.status}`, permanent);
  }
  const data = (await res.json().catch(() => null)) as { id?: string } | null;
  return data?.id ?? null;
}

/** Posts a JSON event to the configured webhook, signed with HMAC-SHA256 when a secret is set. */
export async function postWebhook(payload: Record<string, unknown>): Promise<void> {
  const url = process.env.INQUIRY_WEBHOOK_URL;
  if (!url) throw new DeliveryError("webhook not configured", true);
  const body = JSON.stringify(payload);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const secret = process.env.INQUIRY_WEBHOOK_SECRET;
  if (secret) headers["X-Webly-Signature"] = `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers, body, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new DeliveryError("webhook unreachable");
  }
  if (!res.ok) throw new DeliveryError(`webhook responded ${res.status}`, res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429);
}
