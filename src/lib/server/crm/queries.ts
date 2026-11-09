import "server-only";
import type { LeadStage, Prisma } from "@/generated/prisma/client";
import { assertUser } from "@/lib/server/auth/dal";
import { db } from "@/lib/server/db";

/**
 * CRM read models. Each function re-asserts the session itself (defence in
 * depth: a page that forgets its own check still cannot leak data).
 */

export const PAGE_SIZE = 25;
const STAGES: LeadStage[] = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "WON", "LOST"];
const SORTS = {
  newest: [{ createdAt: "desc" }],
  oldest: [{ createdAt: "asc" }],
  updated: [{ updatedAt: "desc" }],
  followup: [{ nextFollowUpAt: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
  name: [{ name: "asc" }],
} satisfies Record<string, Prisma.LeadOrderByWithRelationInput[]>;
export type LeadSort = keyof typeof SORTS;

export type LeadFilters = { q?: string; stage?: LeadStage; dept?: string; assignee?: string; source?: string; sort: LeadSort; page: number };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 120);

export function parseLeadFilters(sp: SP): LeadFilters {
  const stage = one(sp.stage);
  const sort = one(sp.sort);
  const page = Number(one(sp.page) ?? 1);
  return {
    q: one(sp.q)?.trim() || undefined,
    stage: STAGES.includes(stage as LeadStage) ? (stage as LeadStage) : undefined,
    dept: ["engineering", "content", "growth"].includes(one(sp.dept) ?? "") ? one(sp.dept) : undefined,
    assignee: one(sp.assignee) || undefined,
    source: one(sp.source)?.trim() || undefined,
    sort: sort && sort in SORTS ? (sort as LeadSort) : "newest",
    page: Number.isInteger(page) && page > 0 ? Math.min(page, 10_000) : 1,
  };
}

export function leadWhere(f: LeadFilters, meId: string): Prisma.LeadWhereInput {
  const and: Prisma.LeadWhereInput[] = [];
  if (f.q) {
    const q = f.q;
    and.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { emailNormalized: { contains: q.toLowerCase() } },
        { company: { contains: q, mode: "insensitive" } },
        { reference: { contains: q.toUpperCase() } },
        { phone: { contains: q } },
        { description: { contains: q, mode: "insensitive" } },
      ],
    });
  }
  if (f.stage) and.push({ stage: f.stage });
  if (f.dept) and.push({ departments: { has: f.dept } });
  if (f.assignee === "me") and.push({ assignedToId: meId });
  else if (f.assignee === "none") and.push({ assignedToId: null });
  else if (f.assignee) and.push({ assignedToId: f.assignee });
  if (f.source) and.push({ OR: [{ utmSource: { equals: f.source, mode: "insensitive" } }, { sourcePath: { startsWith: f.source } }] });
  return and.length ? { AND: and } : {};
}

export async function listLeads(f: LeadFilters) {
  const me = await assertUser("leads:read");
  const where = leadWhere(f, me.id);
  const [total, leads] = await Promise.all([
    db().lead.count({ where }),
    db().lead.findMany({
      where,
      orderBy: SORTS[f.sort],
      skip: (f.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        reference: true,
        name: true,
        company: true,
        email: true,
        stage: true,
        departments: true,
        budget: true,
        createdAt: true,
        nextFollowUpAt: true,
        submissionCount: true,
        sourcePath: true,
        utmSource: true,
        assignedTo: { select: { name: true } },
      },
    }),
  ]);
  return { total, leads, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Pipeline board: newest leads per stage (bounded), plus true counts. */
export async function pipeline(f: Omit<LeadFilters, "stage" | "page">) {
  const me = await assertUser("leads:read");
  const where = leadWhere({ ...f, page: 1 }, me.id);
  const [counts, leads] = await Promise.all([
    db().lead.groupBy({ by: ["stage"], where, _count: { _all: true } }),
    Promise.all(
      STAGES.map((stage) =>
        db().lead.findMany({
          where: { AND: [where, { stage }] },
          orderBy: { updatedAt: "desc" },
          take: 40,
          select: { id: true, reference: true, name: true, company: true, budget: true, departments: true, nextFollowUpAt: true, stage: true, assignedTo: { select: { name: true } } },
        }),
      ),
    ),
  ]);
  return STAGES.map((stage, i) => ({ stage, count: counts.find((c) => c.stage === stage)?._count._all ?? 0, leads: leads[i] }));
}

export async function getLead(id: string) {
  await assertUser("leads:read");
  return db().lead.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true } },
      activities: { orderBy: { createdAt: "desc" }, take: 200, include: { actor: { select: { name: true } } } },
      tasks: { orderBy: [{ completedAt: { sort: "asc", nulls: "first" } }, { dueAt: "asc" }], include: { assignedTo: { select: { name: true } } } },
      proposals: { orderBy: { createdAt: "desc" } },
      emailLogs: { orderBy: { createdAt: "desc" } },
      submissions: { orderBy: { createdAt: "desc" }, select: { id: true, createdAt: true, sourcePath: true, payload: true } },
    },
  });
}

export async function activeUsers() {
  await assertUser();
  return db().user.findMany({ where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true } });
}

function endOfTodayIST() {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 3600_000);
  ist.setUTCHours(23, 59, 59, 999);
  return new Date(ist.getTime() - 5.5 * 3600_000);
}

export async function dashboard() {
  const me = await assertUser("leads:read");
  const endToday = endOfTodayIST();
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const [byStage, total, last30, dueTasks, overdueTasks, myDue, emailProblems, recentLeads, recentActivity, openProposals] = await Promise.all([
    db().lead.groupBy({ by: ["stage"], _count: { _all: true } }),
    db().lead.count(),
    db().lead.count({ where: { createdAt: { gte: since30 } } }),
    db().followUpTask.count({ where: { completedAt: null, dueAt: { lte: endToday } } }),
    db().followUpTask.count({ where: { completedAt: null, dueAt: { lt: new Date() } } }),
    db().followUpTask.findMany({
      where: { completedAt: null, dueAt: { lte: endToday }, OR: [{ assignedToId: me.id }, { assignedToId: null }] },
      orderBy: { dueAt: "asc" },
      take: 8,
      include: { lead: { select: { id: true, name: true, reference: true } } },
    }),
    db().emailLog.count({ where: { status: { in: ["FAILED", "GAVE_UP"] } } }),
    db().lead.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, name: true, company: true, reference: true, stage: true, createdAt: true, departments: true } }),
    db().leadActivity.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { lead: { select: { id: true, name: true } }, actor: { select: { name: true } } } }),
    db().proposal.aggregate({ where: { status: "SENT" }, _count: { _all: true }, _sum: { valueMinor: true } }),
  ]);
  const stage = (s: LeadStage) => byStage.find((x) => x.stage === s)?._count._all ?? 0;
  return {
    total,
    last30,
    stage,
    dueTasks,
    overdueTasks,
    myDue,
    emailProblems,
    recentLeads,
    recentActivity,
    openProposals: { count: openProposals._count._all, value: openProposals._sum.valueMinor ?? 0 },
  };
}

export type TaskFilter = "open" | "overdue" | "today" | "done" | "mine";

export async function listTasks(filter: TaskFilter) {
  const me = await assertUser("leads:read");
  const endToday = endOfTodayIST();
  const where: Prisma.FollowUpTaskWhereInput =
    filter === "done"
      ? { completedAt: { not: null } }
      : filter === "overdue"
        ? { completedAt: null, dueAt: { lt: new Date() } }
        : filter === "today"
          ? { completedAt: null, dueAt: { lte: endToday } }
          : filter === "mine"
            ? { completedAt: null, assignedToId: me.id }
            : { completedAt: null };
  return db().followUpTask.findMany({
    where,
    orderBy: filter === "done" ? { completedAt: "desc" } : { dueAt: "asc" },
    take: 200,
    include: { lead: { select: { id: true, name: true, reference: true, company: true } }, assignedTo: { select: { name: true } } },
  });
}

export async function listProposals(status?: string) {
  await assertUser("leads:read");
  const valid = ["DRAFT", "SENT", "ACCEPTED", "DECLINED", "WITHDRAWN"];
  const where: Prisma.ProposalWhereInput = status && valid.includes(status) ? { status: status as Prisma.ProposalWhereInput["status"] } : {};
  const [rows, totals] = await Promise.all([
    db().proposal.findMany({ where, orderBy: { updatedAt: "desc" }, take: 200, include: { lead: { select: { id: true, name: true, company: true, reference: true } } } }),
    db().proposal.groupBy({ by: ["status"], _count: { _all: true }, _sum: { valueMinor: true } }),
  ]);
  return { rows, totals };
}
