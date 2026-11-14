import { isDatabaseConfigured } from "@/lib/server/db";
import { emailConfigured, postWebhook, sendEmail, webhookConfigured } from "./email/provider";
import type { Inquiry } from "@/lib/inquiry";

/**
 * DIRECT DELIVERY (server only). Used when no database is configured, and as a
 * fallback if the database is unreachable, so an inquiry is still delivered.
 * With a database, delivery goes through the durable outbox (email/outbox.ts).
 *
 * Channels are enabled purely by environment variables. Any combination
 * works; every configured channel receives each inquiry.
 *
 *   CRM / automation webhook
 *     INQUIRY_WEBHOOK_URL       HTTPS endpoint (CRM inbound webhook, Zapier, Make, n8n, Slack workflow…)
 *     INQUIRY_WEBHOOK_SECRET    optional; signs the body: X-Webly-Signature: sha256=<hex HMAC of raw body>
 *
 *   Email via Resend (https://resend.com), plain HTTPS, no SDK
 *     RESEND_API_KEY            API key (server-side only)
 *     INQUIRY_EMAIL_TO          where inquiries go, e.g. hello@yourdomain.com
 *     INQUIRY_EMAIL_FROM        verified sender, e.g. "Webly Tech <inquiries@yourdomain.com>"
 *
 * Success policy (route handler): the visitor sees success only if at
 * least one configured channel accepted the inquiry.
 */
export type DeliveryPayload = Omit<Inquiry, "hp" | "elapsedMs"> & {
  reference: string;
  summary: string;
  receivedAt: string;
  source: string;
};

type Channel = { name: string; configured: () => boolean; send: (p: DeliveryPayload) => Promise<void> };

const webhook: Channel = {
  name: "webhook",
  configured: webhookConfigured,
  send: (p) => postWebhook({ type: "project_inquiry", ...p }),
};

function emailText(p: DeliveryPayload) {
  const line = (k: string, v: string | undefined) => `${k}: ${v && v.trim() ? v : "—"}`;
  return [
    `New project inquiry ${p.reference}`,
    "",
    p.summary,
    "",
    line("Name", p.name),
    line("Email", p.email),
    line("Phone", p.phone),
    line("Company", p.company),
    line("Prefers", p.contactMethod),
    "",
    line("Departments", p.departments.join(", ")),
    line("Services", p.services.join(", ")),
    line("Business type", p.businessType),
    line("Goal", p.goal),
    line("Budget", p.budget),
    line("Timeline", p.timeline),
    line("Existing site", p.existingUrl),
    "",
    "Project details:",
    p.description,
    "",
    `Received ${p.receivedAt} via ${p.source}. Consent to contact: ${p.consent ? "yes" : "no"}.`,
  ].join("\n");
}

const email: Channel = {
  name: "email",
  configured: () => emailConfigured() && !!process.env.INQUIRY_EMAIL_TO,
  async send(p) {
    await sendEmail({
      to: process.env.INQUIRY_EMAIL_TO!.split(",").map((s) => s.trim()),
      replyTo: p.email,
      subject: `Project inquiry ${p.reference}: ${p.departments.join(" + ")}`,
      text: emailText(p),
    });
  },
};

const channels: Channel[] = [webhook, email];

export const configuredChannels = () => channels.filter((c) => c.configured()).map((c) => c.name);

/**
 * What THIS deployment can actually do with an online project brief, derived from the same configuration the inquiry
 * route uses (never a separate switch that could drift from it):
 *
 *   database     DATABASE_URL set: the lead is stored (CRM); emails, if an email provider is set up, go out from the outbox
 *   direct       no database, but at least one delivery channel (webhook, or a complete email setup): forwarded, not stored
 *   unavailable  neither: the route can only answer "demo mode", so the site must not invite visitors to fill the form in
 *
 * `email` and `webhook` say which channels would really carry a brief, so public wording (the privacy notice) never names a
 * system that is not configured. Values are booleans only: no variable value ever leaves the server through this.
 */
export type InquiryDelivery = { mode: "database" | "direct" | "unavailable"; email: boolean; webhook: boolean };

export function inquiryDelivery(): InquiryDelivery {
  const database = isDatabaseConfigured();
  const live = configuredChannels();
  const mode = database ? "database" : live.length > 0 ? "direct" : "unavailable";
  return { mode, email: database ? emailConfigured() : live.includes("email"), webhook: !database && live.includes("webhook") };
}

/** True when a submitted brief would be stored or forwarded. False means the honest page is the contact notice. */
export const isInquiryDeliveryAvailable = () => inquiryDelivery().mode !== "unavailable";

/**
 * Half-finished configuration (e.g. an API key without a sender) would otherwise
 * silently fall back to demo mode while the owner believes email is live.
 * Returns the names of missing variables only, never their values.
 */
export function configurationIssues(): string[] {
  const issues: string[] = [];
  // With a database the notification inbox can come from CRM → Settings, so INQUIRY_EMAIL_TO is optional there.
  const email = process.env.DATABASE_URL ? ["RESEND_API_KEY", "INQUIRY_EMAIL_FROM"] : ["RESEND_API_KEY", "INQUIRY_EMAIL_TO", "INQUIRY_EMAIL_FROM"];
  const setEmail = email.filter((k) => process.env[k]);
  if (setEmail.length > 0 && setEmail.length < email.length) {
    issues.push(`email channel incomplete: missing ${email.filter((k) => !process.env[k]).join(", ")}`);
  }
  const key = process.env.RESEND_API_KEY;
  if (key && !/^re_[A-Za-z0-9_]{10,}$/.test(key)) issues.push("RESEND_API_KEY does not look like a Resend key (expected re_…)");
  const from = process.env.INQUIRY_EMAIL_FROM;
  if (from) {
    const addr = /<([^>]+)>\s*$/.exec(from)?.[1] ?? from.trim();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(addr)) issues.push('INQUIRY_EMAIL_FROM must be an address or "Name <address>"');
    else if (/@resend\.dev$/i.test(addr)) issues.push("INQUIRY_EMAIL_FROM uses resend.dev, which only delivers to the Resend account owner (testing only)");
  }
  for (const to of (process.env.INQUIRY_EMAIL_TO ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) issues.push("INQUIRY_EMAIL_TO contains an invalid address");
  }
  if (process.env.INQUIRY_WEBHOOK_SECRET && !process.env.INQUIRY_WEBHOOK_URL) issues.push("INQUIRY_WEBHOOK_SECRET is set but INQUIRY_WEBHOOK_URL is not");
  const hook = process.env.INQUIRY_WEBHOOK_URL;
  if (hook) {
    try {
      const u = new URL(hook);
      if (u.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(u.hostname)) issues.push("INQUIRY_WEBHOOK_URL should use https://");
    } catch {
      issues.push("INQUIRY_WEBHOOK_URL is not a valid URL");
    }
  }
  return issues;
}

export async function deliver(p: DeliveryPayload) {
  const active = channels.filter((c) => c.configured());
  const results = await Promise.allSettled(active.map((c) => c.send(p)));
  const delivered: string[] = [];
  const failed: { channel: string; error: string }[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled") delivered.push(active[i].name);
    else failed.push({ channel: active[i].name, error: r.reason instanceof Error ? r.reason.message : "unknown error" });
  });
  return { configured: active.map((c) => c.name), delivered, failed };
}
