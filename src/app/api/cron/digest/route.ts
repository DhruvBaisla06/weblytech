import { connection } from "next/server";
import { appUrl } from "@/lib/seo";
import { cronAuthorized } from "@/lib/server/cron";
import { db, isDatabaseConfigured } from "@/lib/server/db";
import { emailConfigured, sendEmail } from "@/lib/server/email/provider";
import { followUpDigest } from "@/lib/server/email/templates";

/**
 * GET /api/cron/digest: once a day, emails each active user the follow-ups that
 * are due or overdue and assigned to them (unassigned ones go to admins).
 * Every send is recorded in EmailLog with the provider's response.
 */
export async function GET(request: Request) {
  await connection();
  if (!cronAuthorized(request)) return new Response("Unauthorized", { status: 401 });
  if (!isDatabaseConfigured()) return Response.json({ ok: false, error: "database not configured" }, { status: 503 });
  if (!emailConfigured()) return Response.json({ ok: false, error: "email not configured" }, { status: 503 });

  const endOfToday = new Date();
  endOfToday.setUTCHours(18, 29, 59, 999); // 23:59:59 IST
  const tasks = await db().followUpTask.findMany({
    where: { completedAt: null, dueAt: { lte: endOfToday } },
    orderBy: { dueAt: "asc" },
    include: { lead: { select: { name: true, reference: true } } },
  });
  const users = await db().user.findMany({ where: { active: true }, select: { id: true, email: true, role: true } });
  const crmUrl = (() => {
    try {
      return new URL("/crm/tasks?filter=today", appUrl()).toString();
    } catch {
      return null;
    }
  })();

  let sent = 0;
  let failed = 0;
  for (const u of users) {
    const mine = tasks.filter((t) => t.assignedToId === u.id || (!t.assignedToId && u.role === "ADMIN"));
    if (!mine.length) continue;
    const m = followUpDigest(
      mine.map((t) => ({ title: t.title, dueAt: t.dueAt, leadName: t.lead?.name ?? null, reference: t.lead?.reference ?? null })),
      crmUrl,
    );
    const day = new Date().toISOString().slice(0, 10);
    const log = await db().emailLog.create({ data: { kind: "FOLLOW_UP_DIGEST", toAddress: u.email, subject: m.subject, attempts: 1 } });
    try {
      const providerId = await sendEmail({ to: [u.email], subject: m.subject, text: m.text, idempotencyKey: `digest-${u.id}-${day}` });
      await db().emailLog.update({ where: { id: log.id }, data: { status: "SENT", sentAt: new Date(), providerId } });
      sent++;
    } catch (e) {
      await db().emailLog.update({ where: { id: log.id }, data: { status: "GAVE_UP", lastError: (e instanceof Error ? e.message : "unknown error").slice(0, 300) } });
      failed++;
    }
  }
  return Response.json({ ok: true, sent, failed }, { headers: { "Cache-Control": "no-store" } });
}
