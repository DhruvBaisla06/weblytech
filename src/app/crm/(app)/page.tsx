import type { Metadata } from "next";
import Link from "next/link";
import { departmentById } from "@/content/departments";
import { Empty, PageTitle, Panel, StageBadge, Stat, fmtDate, fmtDateTime, fmtMoney } from "@/components/crm/ui";
import { requireUser } from "@/lib/server/auth/dal";
import { dashboard } from "@/lib/server/crm/queries";
import { emailConfigured } from "@/lib/server/email/provider";

export const metadata: Metadata = { title: "Dashboard" };

const deptName = (d: string) => (["engineering", "content", "growth"].includes(d) ? departmentById(d as "engineering").name : d);

export default async function DashboardPage() {
  const user = await requireUser("leads:read");
  const d = await dashboard();
  const open = d.stage("NEW") + d.stage("CONTACTED") + d.stage("QUALIFIED") + d.stage("PROPOSAL_SENT");

  return (
    <div className="space-y-8">
      <PageTitle title={`Hello, ${user.name.split(" ")[0]}`} description="Live figures from the CRM database." />

      {(!emailConfigured() || d.emailProblems > 0) && (
        <div role="status" className="rounded-card border border-signal-amber/40 bg-signal-amber/10 p-4 text-sm text-cream-100/85">
          {!emailConfigured() ? (
            <>Email delivery is not configured, so new inquiries are saved here but no notification or confirmation emails are sent. </>
          ) : (
            <>
              {d.emailProblems} outbound message{d.emailProblems === 1 ? "" : "s"} failed. Open the lead to see the error and retry.{" "}
            </>
          )}
          <Link href="/crm/settings" className="underline">
            Check integrations
          </Link>
        </div>
      )}

      <section aria-label="Pipeline summary" className="grid gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total leads" value={d.total} href="/crm/leads" hint={`${d.last30} in the last 30 days`} />
        <Stat label="New, awaiting contact" value={d.stage("NEW")} href="/crm/leads?stage=NEW" tone={d.stage("NEW") ? "alert" : "default"} />
        <Stat label="Qualified opportunities" value={d.stage("QUALIFIED")} href="/crm/leads?stage=QUALIFIED" />
        <Stat label="Proposals sent" value={d.stage("PROPOSAL_SENT")} href="/crm/leads?stage=PROPOSAL_SENT" hint={d.openProposals.count ? `${fmtMoney(d.openProposals.value)} awaiting decision` : undefined} />
        <Stat label="Open pipeline" value={open} href="/crm/leads?view=board" />
        <Stat label="Won" value={d.stage("WON")} href="/crm/leads?stage=WON" tone="good" />
        <Stat label="Lost" value={d.stage("LOST")} href="/crm/leads?stage=LOST" />
        <Stat label="Follow-ups due today" value={d.dueTasks} href="/crm/tasks?filter=today" tone={d.overdueTasks ? "alert" : "default"} hint={d.overdueTasks ? `${d.overdueTasks} overdue` : "None overdue"} />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Your follow-ups due" id="due-title" actions={<Link href="/crm/tasks" className="text-xs text-electric-300 hover:text-white">All follow-ups</Link>}>
          {d.myDue.length ? (
            <ul className="divide-y divide-white/10">
              {d.myDue.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm text-white">{t.title}</p>
                    {t.lead && (
                      <Link href={`/crm/leads/${t.lead.id}`} className="text-xs text-cream-100/60 hover:text-white">
                        {t.lead.name} · {t.lead.reference}
                      </Link>
                    )}
                  </div>
                  <span className={`shrink-0 text-xs ${t.dueAt < new Date() ? "text-signal-amber" : "text-cream-100/60"}`}>{fmtDate(t.dueAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Nothing due today" />
          )}
        </Panel>

        <Panel title="Newest leads" id="new-title" actions={<Link href="/crm/leads" className="text-xs text-electric-300 hover:text-white">All leads</Link>}>
          {d.recentLeads.length ? (
            <ul className="divide-y divide-white/10">
              {d.recentLeads.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <Link href={`/crm/leads/${l.id}`} className="text-sm text-white hover:text-electric-300">
                      {l.name}
                      {l.company ? ` · ${l.company}` : ""}
                    </Link>
                    <p className="text-xs text-cream-100/55">
                      {l.departments.map(deptName).join(", ") || "General"} · {fmtDateTime(l.createdAt)}
                    </p>
                  </div>
                  <StageBadge stage={l.stage} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="No leads yet">Inquiries from the website appear here as soon as they are submitted.</Empty>
          )}
        </Panel>
      </div>

      <Panel title="Recent activity" id="activity-title">
        {d.recentActivity.length ? (
          <ol className="space-y-3">
            {d.recentActivity.map((a) => (
              <li key={a.id} className="grid gap-1 text-sm sm:grid-cols-[150px_1fr]">
                <span className="text-xs text-cream-100/50">{fmtDateTime(a.createdAt)}</span>
                <span className="text-cream-100/85">
                  <Link href={`/crm/leads/${a.lead.id}`} className="font-medium text-white hover:text-electric-300">
                    {a.lead.name}
                  </Link>
                  : {a.body}
                  {a.actor ? <span className="text-cream-100/45"> · {a.actor.name}</span> : null}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <Empty title="No activity yet" />
        )}
      </Panel>
    </div>
  );
}
