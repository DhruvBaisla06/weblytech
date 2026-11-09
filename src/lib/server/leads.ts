import "server-only";
import { randomBytes } from "node:crypto";
import { Prisma, type EmailKind, type EmailStatus } from "@/generated/prisma/client";
import { buildSummary, type Inquiry } from "@/lib/inquiry";
import { db } from "@/lib/server/db";
import { emailConfigured, webhookConfigured } from "@/lib/server/email/provider";
import { getSettings } from "@/lib/server/settings";
import type { Attribution } from "./attribution";

export type StoreResult = {
  leadId: string;
  reference: string;
  /** "created" new lead, "merged" into an open lead from the same email, "replayed" an already-stored submission. */
  outcome: "created" | "merged" | "replayed";
  emailLogIds: string[];
};

/** A repeat inquiry from the same address joins the open lead instead of duplicating it. */
const MERGE_WINDOW_DAYS = 90;

export function newReference() {
  return `WT-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

const blank = (s: string) => (s.trim() ? s.trim() : null);
const union = (a: string[], b: string[]) => [...new Set([...a, ...b])];

/**
 * Stores an accepted inquiry and queues its notifications in ONE transaction,
 * so a lead is never lost even when email delivery later fails. Emails are sent
 * afterwards from the outbox (lib/server/email/outbox.ts), which retries.
 */
export async function storeInquiry(inquiry: Inquiry, attr: Attribution): Promise<StoreResult> {
  const settings = await getSettings();
  const { hp: _hp, elapsedMs: _elapsed, ...fields } = inquiry;
  void _hp;
  void _elapsed;
  const summary = buildSummary(inquiry);
  const emailNormalized = inquiry.email.trim().toLowerCase();

  try {
    return await db().$transaction(async (tx) => {
      // 1. Exact replay (double click, network retry): return the original result, queue nothing new.
      const prior = await tx.inquirySubmission.findUnique({ where: { idempotencyKey: attr.submissionId }, select: { lead: { select: { id: true, reference: true } } } });
      if (prior) return { leadId: prior.lead.id, reference: prior.lead.reference, outcome: "replayed" as const, emailLogIds: [] };

      // 2. Same person, open lead, recent: merge so the pipeline shows one opportunity with full history.
      const open = await tx.lead.findFirst({
        where: { emailNormalized, stage: { notIn: ["WON", "LOST"] }, lastSubmittedAt: { gte: new Date(Date.now() - MERGE_WINDOW_DAYS * 86_400_000) } },
        orderBy: { lastSubmittedAt: "desc" },
      });

      let leadId: string;
      let reference: string;
      let outcome: "created" | "merged";
      if (open) {
        const lead = await tx.lead.update({
          where: { id: open.id },
          data: {
            submissionCount: { increment: 1 },
            lastSubmittedAt: new Date(),
            departments: union(open.departments, inquiry.departments),
            services: union(open.services, inquiry.services),
            phone: open.phone ?? blank(inquiry.phone),
            company: open.company ?? blank(inquiry.company),
          },
        });
        leadId = lead.id;
        reference = lead.reference;
        outcome = "merged";
        await tx.leadActivity.create({
          data: { leadId, type: "SUBMISSION", body: `Repeat inquiry received: ${summary}`, meta: { description: inquiry.description, budget: inquiry.budget, timeline: inquiry.timeline, sourcePath: attr.sourcePath } },
        });
      } else {
        const lead = await tx.lead.create({
          data: {
            reference: newReference(),
            name: inquiry.name.trim(),
            email: inquiry.email.trim(),
            emailNormalized,
            phone: blank(inquiry.phone),
            company: blank(inquiry.company),
            departments: inquiry.departments,
            services: inquiry.services,
            businessType: blank(inquiry.businessType),
            goal: blank(inquiry.goal),
            budget: blank(inquiry.budget),
            timeline: blank(inquiry.timeline),
            description: inquiry.description.trim(),
            existingUrl: blank(inquiry.existingUrl),
            contactMethod: blank(inquiry.contactMethod),
            summary,
            consentAt: new Date(),
            sourcePath: attr.sourcePath,
            referrer: attr.referrer,
            utmSource: attr.utmSource,
            utmMedium: attr.utmMedium,
            utmCampaign: attr.utmCampaign,
            utmTerm: attr.utmTerm,
            utmContent: attr.utmContent,
          },
        });
        leadId = lead.id;
        reference = lead.reference;
        outcome = "created";
        await tx.leadActivity.create({ data: { leadId, type: "SUBMISSION", body: `Inquiry received from ${attr.sourcePath ?? "the website"}.` } });
      }

      await tx.inquirySubmission.create({ data: { idempotencyKey: attr.submissionId, leadId, payload: { ...fields, summary } as Prisma.InputJsonValue, sourcePath: attr.sourcePath } });

      // 3. Queue notifications. Unconfigured channels are recorded as SKIPPED so the CRM shows why nothing was sent.
      const queue: { kind: EmailKind; channel: "EMAIL" | "WEBHOOK"; to: string; subject: string; status: EmailStatus }[] = [];
      const agencyTo = settings.notificationEmails.join(", ");
      queue.push({
        kind: "AGENCY_NOTIFICATION",
        channel: "EMAIL",
        to: agencyTo || "(no notification inbox configured)",
        subject: `${outcome === "merged" ? "Repeat" : "New"} inquiry ${reference}`,
        status: emailConfigured() && agencyTo ? "PENDING" : "SKIPPED",
      });
      if (settings.sendProspectConfirmation) {
        queue.push({ kind: "PROSPECT_CONFIRMATION", channel: "EMAIL", to: inquiry.email.trim(), subject: `We received your project brief (${reference})`, status: emailConfigured() ? "PENDING" : "SKIPPED" });
      }
      if (webhookConfigured()) queue.push({ kind: "CRM_WEBHOOK", channel: "WEBHOOK", to: "INQUIRY_WEBHOOK_URL", subject: `project_inquiry ${reference}`, status: "PENDING" });

      const emailLogIds: string[] = [];
      for (const q of queue) {
        const row = await tx.emailLog.create({
          data: {
            leadId,
            kind: q.kind,
            channel: q.channel,
            toAddress: q.to,
            subject: q.subject,
            status: q.status,
            lastError: q.status === "SKIPPED" ? (q.channel === "EMAIL" && !emailConfigured() ? "Email provider not configured (RESEND_API_KEY, INQUIRY_EMAIL_FROM)" : "No notification inbox configured") : null,
          },
        });
        if (q.status === "PENDING") emailLogIds.push(row.id);
      }
      return { leadId, reference, outcome, emailLogIds };
    });
  } catch (e) {
    // Two identical requests racing: the unique idempotency key rejects the second; return the first.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const prior = await db().inquirySubmission.findUnique({ where: { idempotencyKey: attr.submissionId }, select: { lead: { select: { id: true, reference: true } } } });
      if (prior) return { leadId: prior.lead.id, reference: prior.lead.reference, outcome: "replayed", emailLogIds: [] };
    }
    throw e;
  }
}
