import "server-only";
import { db } from "@/lib/server/db";
import { appUrl } from "@/lib/seo";
import { getSettings } from "@/lib/server/settings";
import { DeliveryError, emailConfigured, postWebhook, sendEmail, webhookConfigured } from "./provider";
import { assessRecipient, domainAcceptsMail, envNumber } from "./recipient";
import { agencyNotification, prospectConfirmation, type LeadForEmail } from "./templates";

/**
 * DURABLE OUTBOX
 * Every outbound message is an EmailLog row created in the same transaction as
 * the lead. processEmailLog() sends one row; failures are recorded with the
 * provider's status and retried with backoff by retryDueEmails(), which runs from
 * /api/cron/outbox (scheduled) and from the CRM ("Retry now").
 * A row is SENT only when the provider accepted it.
 */
export const MAX_ATTEMPTS = 6;
const BACKOFF_MIN = [1, 5, 30, 120, 720];

const crmLeadUrl = (id: string) => {
  try {
    return new URL(`/crm/leads/${id}`, appUrl()).toString();
  } catch {
    return null;
  }
};

/** Daily ceilings (rolling 24h). Defaults sit under Resend's free tier (100/day); raise them with your plan. */
const DAY_MS = 86_400_000;
export const limits = () => ({
  confirmationsPerDay: envNumber("INQUIRY_CONFIRMATION_DAILY_CAP", 60),
  notificationsPerDay: envNumber("INQUIRY_NOTIFICATION_DAILY_CAP", 200),
});

/**
 * Abuse gate for the two email kinds that a public visitor can trigger. Returns the reason to SKIP a message, or null to send.
 * Runs on every attempt (first send, cron retry, manual "Retry"), so a retry cannot bypass it. Skipped rows keep the lead:
 * the inquiry is still stored and the team is still notified.
 */
async function sendBlockReason(log: { id: string; kind: string; channel: string; toAddress: string; createdAt: Date }): Promise<string | null> {
  if (log.channel !== "EMAIL") return null;
  const since = new Date(Date.now() - DAY_MS);
  if (log.kind === "PROSPECT_CONFIRMATION") {
    const check = assessRecipient(log.toAddress);
    if (!check.ok) return `Confirmation not sent: ${check.reason}.`;
    const domain = log.toAddress.trim().toLowerCase().split("@")[1];
    if (!(await domainAcceptsMail(domain))) return "Confirmation not sent: the recipient's domain does not accept email.";
    // Already sent to this address in the last 24h, OR an older row for it is in flight right now (claimed, not yet SENT).
    const repeat = await db().emailLog.count({
      where: {
        kind: "PROSPECT_CONFIRMATION",
        toAddress: { equals: log.toAddress.trim(), mode: "insensitive" },
        NOT: { id: log.id },
        OR: [
          { status: "SENT", sentAt: { gte: since } },
          { status: { in: ["PENDING", "FAILED"] }, attempts: { gt: 0 }, nextAttemptAt: { gt: new Date() }, createdAt: { lt: log.createdAt } },
        ],
      },
    });
    if (repeat > 0) return "Confirmation not sent: this address already received one in the last 24 hours.";
    const sent = await db().emailLog.count({ where: { kind: "PROSPECT_CONFIRMATION", status: "SENT", sentAt: { gte: since } } });
    if (sent >= limits().confirmationsPerDay) return `Confirmation not sent: daily limit of ${limits().confirmationsPerDay} confirmations reached (resets on a rolling 24h window; use Retry later).`;
  } else if (log.kind === "AGENCY_NOTIFICATION") {
    const sent = await db().emailLog.count({ where: { kind: "AGENCY_NOTIFICATION", status: "SENT", sentAt: { gte: since } } });
    if (sent >= limits().notificationsPerDay) return `Team notification not sent: daily limit of ${limits().notificationsPerDay} reached. The lead is saved in the CRM.`;
  }
  return null;
}

export async function processEmailLog(id: string): Promise<"SENT" | "FAILED" | "GAVE_UP" | "SKIPPED" | "NOOP"> {
  const log = await db().emailLog.findUnique({ where: { id } });
  if (!log || (log.status !== "PENDING" && log.status !== "FAILED")) return "NOOP";

  // Claim the row: only one worker can move it from this exact state, so a message is never sent twice concurrently.
  const claimed = await db().emailLog.updateMany({
    where: { id, status: log.status, attempts: log.attempts },
    data: { attempts: { increment: 1 }, nextAttemptAt: new Date(Date.now() + 5 * 60_000) },
  });
  if (claimed.count === 0) return "NOOP";
  const attempt = log.attempts + 1;

  // Abuse gate. It runs AFTER the claim so that two concurrent rows for the same address cannot both pass: the claim marks a row
  // as in flight, and the older row wins (see sendBlockReason).
  const blockReason = await sendBlockReason(log);
  if (blockReason) {
    await db().emailLog.update({ where: { id }, data: { status: "SKIPPED", lastError: blockReason.slice(0, 300), nextAttemptAt: null } });
    if (log.leadId) await db().leadActivity.create({ data: { leadId: log.leadId, type: "DELIVERY", body: `${label(log.kind)} skipped. ${blockReason}`, meta: { emailLogId: id } } });
    return "SKIPPED";
  }

  const fail = async (message: string, permanent: boolean) => {
    const gaveUp = permanent || attempt >= MAX_ATTEMPTS;
    const delay = BACKOFF_MIN[Math.min(attempt - 1, BACKOFF_MIN.length - 1)];
    await db().emailLog.update({
      where: { id },
      data: { status: gaveUp ? "GAVE_UP" : "FAILED", lastError: message.slice(0, 300), nextAttemptAt: gaveUp ? null : new Date(Date.now() + delay * 60_000) },
    });
    if (log.leadId) {
      await db().leadActivity.create({
        data: { leadId: log.leadId, type: "DELIVERY", body: `${label(log.kind)} ${gaveUp ? "failed permanently" : "failed, will retry"}: ${message}`, meta: { emailLogId: id, attempt } },
      });
    }
    return gaveUp ? ("GAVE_UP" as const) : ("FAILED" as const);
  };

  try {
    const lead = log.leadId ? await db().lead.findUnique({ where: { id: log.leadId } }) : null;
    if (!lead) return await fail("lead no longer exists", true);
    const settings = await getSettings();
    const l: LeadForEmail = lead;

    let providerId: string | null = null;
    if (log.channel === "WEBHOOK") {
      if (!webhookConfigured()) return await fail("webhook not configured", true);
      await postWebhook({
        type: "project_inquiry",
        reference: lead.reference,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        departments: lead.departments,
        services: lead.services,
        businessType: lead.businessType,
        goal: lead.goal,
        budget: lead.budget,
        timeline: lead.timeline,
        description: lead.description,
        existingUrl: lead.existingUrl,
        contactMethod: lead.contactMethod,
        summary: lead.summary,
        sourcePath: lead.sourcePath,
        receivedAt: lead.createdAt.toISOString(),
        submissionCount: lead.submissionCount,
      });
    } else {
      if (!emailConfigured()) return await fail("email provider not configured", true);
      if (log.kind === "AGENCY_NOTIFICATION") {
        const to = settings.notificationEmails;
        if (!to.length) return await fail("no notification inbox configured", true);
        const m = agencyNotification(l, { crmUrl: crmLeadUrl(lead.id), repeat: lead.submissionCount > 1 });
        providerId = await sendEmail({ to, subject: m.subject, text: m.text, replyTo: m.replyTo, idempotencyKey: `webly-${id}` });
      } else if (log.kind === "PROSPECT_CONFIRMATION") {
        const m = prospectConfirmation(l, { email: settings.contactEmail, phones: settings.phones });
        const replyTo = settings.notificationEmails[0] ?? settings.contactEmail ?? undefined;
        providerId = await sendEmail({ to: [lead.email], subject: m.subject, text: m.text, replyTo, idempotencyKey: `webly-${id}` });
      } else {
        return await fail(`unsupported message kind ${log.kind}`, true);
      }
    }

    await db().emailLog.update({ where: { id }, data: { status: "SENT", sentAt: new Date(), providerId, lastError: null, nextAttemptAt: null } });
    await db().leadActivity.create({ data: { leadId: lead.id, type: "DELIVERY", body: log.channel === "EMAIL" ? `${label(log.kind)} accepted by the email provider for ${log.toAddress}.` : `${label(log.kind)} accepted by the webhook endpoint.`, meta: { emailLogId: id, providerId } } });
    return "SENT";
  } catch (e) {
    const permanent = e instanceof DeliveryError ? e.permanent : false;
    const message = e instanceof Error ? e.message : "unknown error";
    return await fail(message, permanent);
  }
}

export function label(kind: string) {
  return (
    {
      AGENCY_NOTIFICATION: "Team notification",
      PROSPECT_CONFIRMATION: "Confirmation to prospect",
      CRM_WEBHOOK: "CRM webhook",
      FOLLOW_UP_DIGEST: "Follow-up digest",
      PROPOSAL_STATUS: "Proposal status email",
    }[kind] ?? kind
  );
}

/** Sends everything that is due: failed rows past their backoff, and pending rows left behind by a crash. */
export async function retryDueEmails(limit = 25) {
  const now = new Date();
  const due = await db().emailLog.findMany({
    where: {
      OR: [
        { status: "FAILED", nextAttemptAt: { lte: now } },
        { status: "PENDING", OR: [{ nextAttemptAt: null, createdAt: { lte: new Date(now.getTime() - 2 * 60_000) } }, { nextAttemptAt: { lte: now } }] },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { id: true },
  });
  const results: Record<string, number> = {};
  for (const { id } of due) {
    const r = await processEmailLog(id);
    results[r] = (results[r] ?? 0) + 1;
  }
  return { checked: due.length, results };
}

/** Makes a FAILED, GAVE_UP or SKIPPED row eligible again (CRM "Retry", e.g. after configuring email). Keeps the attempt count as history. */
export async function requeueEmail(id: string) {
  await db().emailLog.updateMany({ where: { id, status: { in: ["FAILED", "GAVE_UP", "SKIPPED"] } }, data: { status: "FAILED", nextAttemptAt: new Date() } });
  return processEmailLog(id);
}
