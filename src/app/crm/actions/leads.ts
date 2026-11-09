"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActivityType, LeadStage, ProposalStatus } from "@/generated/prisma/client";
import { audit } from "@/lib/server/audit";
import { assertUser } from "@/lib/server/auth/dal";
import { db } from "@/lib/server/db";
import { requeueEmail } from "@/lib/server/email/outbox";
import type { FormState } from "./auth";

/**
 * Lead, follow-up and proposal mutations. Every action re-checks the session
 * and permission (never trusts the UI), validates input with zod, writes an
 * activity on the lead and an audit entry for significant changes.
 */

const id = z.string().min(1).max(40);
const STAGES = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "WON", "LOST"] as const;
const PROPOSAL = ["DRAFT", "SENT", "ACCEPTED", "DECLINED", "WITHDRAWN"] as const;
const STAGE_LABEL: Record<LeadStage, string> = { NEW: "New", CONTACTED: "Contacted", QUALIFIED: "Qualified", PROPOSAL_SENT: "Proposal sent", WON: "Won", LOST: "Lost" };

const refresh = (leadId?: string) => {
  revalidatePath("/crm", "layout");
  if (leadId) revalidatePath(`/crm/leads/${leadId}`);
};

/** "2026-11-03" (India time) → the end of that day in IST, so a follow-up is only overdue once its day has passed. */
function parseDay(v: FormDataEntryValue | null): Date | null | "invalid" {
  if (!v || typeof v !== "string" || !v.trim()) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return "invalid";
  const d = new Date(`${v}T23:59:00+05:30`);
  return Number.isNaN(d.getTime()) ? "invalid" : d;
}

// ───────────────────────────────────────────────────────────── stage / assignment / follow-up date

export async function updateStage(form: FormData) {
  const me = await assertUser("leads:write");
  const leadId = id.parse(form.get("leadId"));
  const stage = z.enum(STAGES).parse(form.get("stage"));
  const lostReason = z.string().max(300).optional().parse(form.get("lostReason") || undefined);
  const lead = await db().lead.findUniqueOrThrow({ where: { id: leadId }, select: { stage: true } });
  if (lead.stage === stage) return;
  await db().$transaction(async (tx) => {
    await tx.lead.update({ where: { id: leadId }, data: { stage, lostReason: stage === "LOST" ? (lostReason ?? null) : null } });
    await tx.leadActivity.create({
      data: { leadId, type: "STAGE_CHANGE", actorId: me.id, body: `Stage changed from ${STAGE_LABEL[lead.stage]} to ${STAGE_LABEL[stage]}.${stage === "LOST" && lostReason ? ` Reason: ${lostReason}` : ""}`, meta: { from: lead.stage, to: stage } },
    });
    await audit({ actorId: me.id, action: "lead.stage", entityType: "Lead", entityId: leadId, meta: { from: lead.stage, to: stage } }, tx);
  });
  refresh(leadId);
}

export async function assignLead(form: FormData) {
  const me = await assertUser("leads:write");
  const leadId = id.parse(form.get("leadId"));
  const raw = String(form.get("assignedToId") ?? "");
  const assignedToId = raw ? id.parse(raw) : null;
  const assignee = assignedToId ? await db().user.findFirst({ where: { id: assignedToId, active: true }, select: { name: true } }) : null;
  if (assignedToId && !assignee) throw new Error("That user cannot be assigned.");
  await db().$transaction(async (tx) => {
    await tx.lead.update({ where: { id: leadId }, data: { assignedToId } });
    await tx.leadActivity.create({ data: { leadId, type: "ASSIGNMENT", actorId: me.id, body: assignee ? `Assigned to ${assignee.name}.` : "Unassigned." } });
    await audit({ actorId: me.id, action: "lead.assign", entityType: "Lead", entityId: leadId, meta: { assignedToId } }, tx);
  });
  refresh(leadId);
}

export async function setNextFollowUp(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("leads:write");
  const leadId = id.parse(form.get("leadId"));
  const day = parseDay(form.get("nextFollowUpAt"));
  if (day === "invalid") return { ok: false, error: "Enter a valid date." };
  await db().lead.update({ where: { id: leadId }, data: { nextFollowUpAt: day } });
  await db().leadActivity.create({ data: { leadId, type: "FOLLOW_UP", actorId: me.id, body: day ? `Next follow-up set for ${day.toISOString().slice(0, 10)}.` : "Next follow-up cleared." } });
  refresh(leadId);
  return { ok: true, message: "Saved." };
}

// ───────────────────────────────────────────────────────────── activities

const ActivitySchema = z.object({
  leadId: id,
  type: z.enum(["NOTE", "CALL", "EMAIL", "MEETING"]),
  body: z.string().trim().min(1, "Write something first.").max(5000),
});

export async function addActivity(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("leads:write");
  const p = ActivitySchema.safeParse({ leadId: form.get("leadId"), type: form.get("type"), body: form.get("body") });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Invalid input." };
  await db().leadActivity.create({ data: { leadId: p.data.leadId, type: p.data.type as ActivityType, body: p.data.body, actorId: me.id } });
  // Logging an interaction on a brand-new lead moves it out of "awaiting contact".
  if (p.data.type !== "NOTE") {
    const lead = await db().lead.findUnique({ where: { id: p.data.leadId }, select: { stage: true } });
    if (lead?.stage === "NEW") {
      await db().lead.update({ where: { id: p.data.leadId }, data: { stage: "CONTACTED" } });
      await db().leadActivity.create({ data: { leadId: p.data.leadId, type: "STAGE_CHANGE", actorId: me.id, body: "Stage changed from New to Contacted (first contact logged).", meta: { from: "NEW", to: "CONTACTED" } } });
    }
  }
  refresh(p.data.leadId);
  return { ok: true, message: "Added to the timeline." };
}

// ───────────────────────────────────────────────────────────── follow-up tasks

const TaskSchema = z.object({
  leadId: z.string().max(40).optional(),
  title: z.string().trim().min(2, "Give the follow-up a short title.").max(200),
  notes: z.string().trim().max(2000).optional(),
  assignedToId: z.string().max(40).optional(),
});

export async function createTask(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("tasks:write");
  const p = TaskSchema.safeParse({
    leadId: form.get("leadId") || undefined,
    title: form.get("title"),
    notes: form.get("notes") || undefined,
    assignedToId: form.get("assignedToId") || undefined,
  });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Invalid input." };
  const due = parseDay(form.get("dueAt"));
  if (!due || due === "invalid") return { ok: false, error: "Choose a due date." };
  if (p.data.leadId && !(await db().lead.findUnique({ where: { id: p.data.leadId }, select: { id: true } }))) return { ok: false, error: "Lead not found." };
  const assignedToId = p.data.assignedToId ?? me.id;
  await db().$transaction(async (tx) => {
    const task = await tx.followUpTask.create({ data: { leadId: p.data.leadId ?? null, title: p.data.title, notes: p.data.notes ?? null, dueAt: due, assignedToId, createdById: me.id } });
    if (p.data.leadId) {
      await tx.leadActivity.create({ data: { leadId: p.data.leadId, type: "FOLLOW_UP", actorId: me.id, body: `Follow-up scheduled for ${due.toISOString().slice(0, 10)}: ${p.data.title}`, meta: { taskId: task.id } } });
      // Keep the lead's "next action" in step with its earliest open task.
      const next = await tx.followUpTask.findFirst({ where: { leadId: p.data.leadId, completedAt: null }, orderBy: { dueAt: "asc" }, select: { dueAt: true } });
      await tx.lead.update({ where: { id: p.data.leadId }, data: { nextFollowUpAt: next?.dueAt ?? null } });
    }
  });
  refresh(p.data.leadId);
  return { ok: true, message: "Follow-up created." };
}

export async function toggleTask(form: FormData) {
  const me = await assertUser("tasks:write");
  const taskId = id.parse(form.get("taskId"));
  const task = await db().followUpTask.findUniqueOrThrow({ where: { id: taskId } });
  const completedAt = task.completedAt ? null : new Date();
  await db().$transaction(async (tx) => {
    await tx.followUpTask.update({ where: { id: taskId }, data: { completedAt } });
    if (task.leadId) {
      await tx.leadActivity.create({ data: { leadId: task.leadId, type: "FOLLOW_UP", actorId: me.id, body: `${completedAt ? "Completed" : "Reopened"} follow-up: ${task.title}`, meta: { taskId } } });
      const next = await tx.followUpTask.findFirst({ where: { leadId: task.leadId, completedAt: null }, orderBy: { dueAt: "asc" }, select: { dueAt: true } });
      await tx.lead.update({ where: { id: task.leadId }, data: { nextFollowUpAt: next?.dueAt ?? null } });
    }
  });
  refresh(task.leadId ?? undefined);
}

// ───────────────────────────────────────────────────────────── proposals

const ProposalSchema = z.object({
  leadId: id,
  title: z.string().trim().min(2, "Give the proposal a title.").max(200),
  value: z
    .string()
    .trim()
    .max(20)
    .regex(/^(\d{1,12}(\.\d{1,2})?)?$/, "Enter the value as a number, e.g. 150000")
    .optional(),
  status: z.enum(PROPOSAL),
  notes: z.string().trim().max(2000).optional(),
});

export async function createProposal(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("proposals:write");
  const p = ProposalSchema.safeParse({
    leadId: form.get("leadId"),
    title: form.get("title"),
    value: (form.get("value") as string | null)?.replace(/[,\s₹]/g, "") || undefined,
    status: form.get("status") || "DRAFT",
    notes: form.get("notes") || undefined,
  });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Invalid input." };
  const valueMinor = p.data.value ? Math.round(Number(p.data.value) * 100) : null;
  const sent = p.data.status !== "DRAFT";
  await db().$transaction(async (tx) => {
    const proposal = await tx.proposal.create({
      data: { leadId: p.data.leadId, title: p.data.title, status: p.data.status as ProposalStatus, valueMinor, notes: p.data.notes ?? null, createdById: me.id, sentAt: sent ? new Date() : null, decidedAt: ["ACCEPTED", "DECLINED", "WITHDRAWN"].includes(p.data.status) ? new Date() : null },
    });
    await tx.leadActivity.create({ data: { leadId: p.data.leadId, type: "PROPOSAL", actorId: me.id, body: `Proposal “${p.data.title}” created (${p.data.status.toLowerCase()}).`, meta: { proposalId: proposal.id } } });
    if (sent) await syncLeadForProposal(tx, p.data.leadId, p.data.status, me.id);
    await audit({ actorId: me.id, action: "proposal.create", entityType: "Proposal", entityId: proposal.id, meta: { leadId: p.data.leadId, status: p.data.status } }, tx);
  });
  refresh(p.data.leadId);
  return { ok: true, message: "Proposal recorded." };
}

export async function updateProposalStatus(form: FormData) {
  const me = await assertUser("proposals:write");
  const proposalId = id.parse(form.get("proposalId"));
  const status = z.enum(PROPOSAL).parse(form.get("status"));
  const prop = await db().proposal.findUniqueOrThrow({ where: { id: proposalId } });
  if (prop.status === status) return;
  await db().$transaction(async (tx) => {
    await tx.proposal.update({
      where: { id: proposalId },
      data: {
        status,
        sentAt: status !== "DRAFT" ? (prop.sentAt ?? new Date()) : prop.sentAt,
        decidedAt: ["ACCEPTED", "DECLINED", "WITHDRAWN"].includes(status) ? new Date() : null,
      },
    });
    await tx.leadActivity.create({ data: { leadId: prop.leadId, type: "PROPOSAL", actorId: me.id, body: `Proposal “${prop.title}” marked ${status.toLowerCase()}.`, meta: { proposalId, from: prop.status, to: status } } });
    await syncLeadForProposal(tx, prop.leadId, status, me.id);
    await audit({ actorId: me.id, action: "proposal.status", entityType: "Proposal", entityId: proposalId, meta: { from: prop.status, to: status } }, tx);
  });
  refresh(prop.leadId);
}

/** Moves the lead forward when a proposal is sent or decided; never moves a lead backwards automatically. */
async function syncLeadForProposal(tx: Parameters<Parameters<ReturnType<typeof db>["$transaction"]>[0]>[0], leadId: string, status: string, actorId: string) {
  const lead = await tx.lead.findUniqueOrThrow({ where: { id: leadId }, select: { stage: true } });
  const target: LeadStage | null = status === "SENT" ? "PROPOSAL_SENT" : status === "ACCEPTED" ? "WON" : null;
  const order: LeadStage[] = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "WON"];
  if (!target || lead.stage === "LOST" || order.indexOf(lead.stage) >= order.indexOf(target)) return;
  await tx.lead.update({ where: { id: leadId }, data: { stage: target } });
  await tx.leadActivity.create({ data: { leadId, type: "STAGE_CHANGE", actorId, body: `Stage changed from ${STAGE_LABEL[lead.stage]} to ${STAGE_LABEL[target]} (proposal ${status.toLowerCase()}).`, meta: { from: lead.stage, to: target } } });
}

// ───────────────────────────────────────────────────────────── lead edit / delete / email retry

const EditSchema = z.object({
  leadId: id,
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  phone: z.string().trim().max(40).optional(),
  company: z.string().trim().max(160).optional(),
  budget: z.string().trim().max(80).optional(),
});

export async function updateLeadContact(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("leads:write");
  const p = EditSchema.safeParse({
    leadId: form.get("leadId"),
    name: form.get("name"),
    email: form.get("email"),
    phone: form.get("phone") || undefined,
    company: form.get("company") || undefined,
    budget: form.get("budget") || undefined,
  });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the fields and try again." };
  const { leadId, ...data } = p.data;
  await db().lead.update({ where: { id: leadId }, data: { ...data, email: data.email.trim(), emailNormalized: data.email.trim().toLowerCase(), phone: data.phone ?? null, company: data.company ?? null, budget: data.budget ?? null } });
  await audit({ actorId: me.id, action: "lead.update", entityType: "Lead", entityId: leadId, meta: { fields: Object.keys(data) } });
  refresh(leadId);
  return { ok: true, message: "Contact details saved." };
}

export async function deleteLead(form: FormData) {
  const me = await assertUser("leads:delete");
  const leadId = id.parse(form.get("leadId"));
  const lead = await db().lead.findUniqueOrThrow({ where: { id: leadId }, select: { reference: true } });
  await db().$transaction(async (tx) => {
    await tx.lead.delete({ where: { id: leadId } });
    // The audit row keeps the reference only, not the person's details.
    await audit({ actorId: me.id, action: "lead.delete", entityType: "Lead", entityId: leadId, meta: { reference: lead.reference } }, tx);
  });
  revalidatePath("/crm", "layout");
  redirect("/crm/leads");
}

export async function retryEmail(form: FormData) {
  const me = await assertUser("leads:write");
  const emailLogId = id.parse(form.get("emailLogId"));
  const log = await db().emailLog.findUniqueOrThrow({ where: { id: emailLogId }, select: { leadId: true } });
  const result = await requeueEmail(emailLogId);
  await audit({ actorId: me.id, action: "email.retry", entityType: "EmailLog", entityId: emailLogId, meta: { result } });
  refresh(log.leadId ?? undefined);
}
