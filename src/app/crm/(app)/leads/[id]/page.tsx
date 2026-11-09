import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addActivity,
  assignLead,
  createProposal,
  createTask,
  deleteLead,
  retryEmail,
  setNextFollowUp,
  toggleTask,
  updateLeadContact,
  updateProposalStatus,
  updateStage,
} from "@/app/crm/actions/leads";
import { ActionForm, AutoSubmitSelect, ConfirmSubmit, SubmitButton } from "@/components/crm/forms";
import { Empty, Field, PROPOSAL_STATUSES, Panel, Pill, STAGES, fmtDate, fmtDateTime, fmtMoney, inputClass, toDateInput } from "@/components/crm/ui";
import { departmentById } from "@/content/departments";
import { can, requireUser } from "@/lib/server/auth/dal";
import { activeUsers, getLead } from "@/lib/server/crm/queries";
import { label as deliveryLabel } from "@/lib/server/email/outbox";

export const metadata: Metadata = { title: "Lead" };

const deptName = (d: string) => (["engineering", "content", "growth"].includes(d) ? departmentById(d as "engineering").name : d);
const ACTIVITY_LABEL: Record<string, string> = {
  SUBMISSION: "Inquiry",
  NOTE: "Note",
  CALL: "Call",
  EMAIL: "Email",
  MEETING: "Meeting",
  STAGE_CHANGE: "Stage",
  ASSIGNMENT: "Owner",
  FOLLOW_UP: "Follow-up",
  PROPOSAL: "Proposal",
  DELIVERY: "Delivery",
  SYSTEM: "System",
};
/** Precise wording: SENT means the provider accepted the message, not that it reached the inbox. */
const DELIVERY_LABEL: Record<string, string> = {
  PENDING: "Queued",
  SENT: "Accepted by provider",
  FAILED: "Failed, will retry",
  GAVE_UP: "Failed",
  SKIPPED: "Not sent: not configured",
};
const deliveryTone = (s: string) => (s === "SENT" ? "green" : s === "FAILED" || s === "GAVE_UP" ? "red" : s === "SKIPPED" ? "amber" : "neutral") as "green" | "red" | "amber" | "neutral";

export default async function LeadPage(props: PageProps<"/crm/leads/[id]">) {
  const user = await requireUser("leads:read");
  const { id } = await props.params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const [lead, users] = await Promise.all([getLead(id), activeUsers()]);
  if (!lead) notFound();
  const today = toDateInput(new Date());
  const openTasks = lead.tasks.filter((t) => !t.completedAt);

  const facts: [string, React.ReactNode][] = [
    ["Email", <a key="e" href={`mailto:${lead.email}`} className="text-electric-300 hover:text-white">{lead.email}</a>],
    ["Phone", lead.phone ? <a key="p" href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className="text-electric-300 hover:text-white">{lead.phone}</a> : "—"],
    ["Company / brand", lead.company ?? "—"],
    ["Prefers", lead.contactMethod ?? "—"],
    ["Departments", lead.departments.map(deptName).join(", ") || "—"],
    ["Services", lead.services.join(", ") || "—"],
    ["Business type", lead.businessType ?? "—"],
    ["Goal", lead.goal ?? "—"],
    ["Budget", lead.budget ?? "—"],
    ["Timeline", lead.timeline ?? "—"],
    ["Existing site", lead.existingUrl ?? "—"],
  ];
  const attribution: [string, string | null][] = [
    ["Source page", lead.sourcePath],
    ["Referrer", lead.referrer],
    ["UTM source", lead.utmSource],
    ["UTM medium", lead.utmMedium],
    ["UTM campaign", lead.utmCampaign],
    ["UTM term", lead.utmTerm],
    ["UTM content", lead.utmContent],
  ];

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-cream-100/60">
        <Link href="/crm/leads" className="hover:text-white">
          Leads
        </Link>{" "}
        / {lead.reference}
      </nav>

      <header className="flex flex-col gap-4 border-b border-white/10 pb-6 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            {lead.name}
            {lead.company && <span className="text-cream-100/60"> · {lead.company}</span>}
          </h1>
          <p className="mt-1 text-sm text-cream-100/60">
            {lead.reference} · received {fmtDateTime(lead.createdAt)}
            {lead.submissionCount > 1 && ` · ${lead.submissionCount} inquiries (latest ${fmtDateTime(lead.lastSubmittedAt)})`}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <form action={updateStage}>
            <input type="hidden" name="leadId" value={lead.id} />
            <span className="mb-1 block text-xs text-cream-100/60">Stage</span>
            <AutoSubmitSelect name="stage" label="Pipeline stage" defaultValue={lead.stage} options={STAGES.map((s) => ({ value: s.id, label: s.label }))} />
          </form>
          <form action={assignLead}>
            <input type="hidden" name="leadId" value={lead.id} />
            <span className="mb-1 block text-xs text-cream-100/60">Owner</span>
            <AutoSubmitSelect name="assignedToId" label="Assigned to" defaultValue={lead.assignedToId ?? ""} options={[{ value: "", label: "Unassigned" }, ...users.map((u) => ({ value: u.id, label: u.name }))]} />
          </form>
          <ActionForm action={setNextFollowUp} className="flex items-end gap-2">
            <input type="hidden" name="leadId" value={lead.id} />
            <div>
              <label htmlFor="nextFollowUpAt" className="mb-1 block text-xs text-cream-100/60">
                Next follow-up
              </label>
              <input id="nextFollowUpAt" name="nextFollowUpAt" type="date" defaultValue={toDateInput(lead.nextFollowUpAt)} className={`${inputClass} py-1.5`} />
            </div>
            <SubmitButton variant="secondary">Set</SubmitButton>
          </ActionForm>
        </div>
      </header>

      {lead.stage === "LOST" && lead.lostReason && <p className="text-sm text-cream-100/70">Lost reason: {lead.lostReason}</p>}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <Panel title="Inquiry" id="inquiry-title">
            {lead.summary && <p className="mb-4 text-sm text-cream-100/85">{lead.summary}</p>}
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-cream-100/50">{k}</dt>
                  <dd className="wrap-break-word text-white">{v}</dd>
                </div>
              ))}
            </dl>
            <h3 className="mt-6 text-xs font-medium text-cream-100/60">Project description</h3>
            <p className="mt-1 whitespace-pre-wrap wrap-break-word text-sm text-cream-100/90">{lead.description}</p>
            {lead.submissions.length > 1 && (
              <details className="mt-6 text-sm">
                <summary className="cursor-pointer text-electric-300">All {lead.submissions.length} submissions</summary>
                <ul className="mt-3 space-y-3">
                  {lead.submissions.map((s) => {
                    const p = s.payload as { description?: string; budget?: string; timeline?: string };
                    return (
                      <li key={s.id} className="rounded-control border border-white/10 p-3">
                        <p className="text-xs text-cream-100/50">
                          {fmtDateTime(s.createdAt)} · {s.sourcePath ?? "website"} · {p.budget} · {p.timeline}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-cream-100/85">{p.description}</p>
                      </li>
                    );
                  })}
                </ul>
              </details>
            )}
          </Panel>

          <Panel title="Activity" id="activity-title">
            <ActionForm action={addActivity} resetOnSuccess className="mb-6 space-y-3">
              <input type="hidden" name="leadId" value={lead.id} />
              <div className="flex flex-wrap gap-3">
                <div>
                  <label htmlFor="type" className="sr-only">
                    Activity type
                  </label>
                  <select id="type" name="type" defaultValue="NOTE" className={`${inputClass} w-auto`}>
                    <option value="NOTE">Note</option>
                    <option value="CALL">Call</option>
                    <option value="EMAIL">Email</option>
                    <option value="MEETING">Meeting</option>
                  </select>
                </div>
              </div>
              <label htmlFor="body" className="sr-only">
                Details
              </label>
              <textarea id="body" name="body" rows={3} required maxLength={5000} placeholder="What happened? Logging a call, email or meeting on a new lead marks it Contacted." className={inputClass} />
              <SubmitButton>Add to timeline</SubmitButton>
            </ActionForm>
            <ol className="space-y-4 border-l border-white/10 pl-5">
              {lead.activities.map((a) => (
                <li key={a.id} className="relative">
                  <span aria-hidden className="absolute left-[-1.42rem] top-1.5 h-2 w-2 rounded-full bg-electric-400" />
                  <p className="text-xs text-cream-100/50">
                    <span className="font-medium text-cream-100/80">{ACTIVITY_LABEL[a.type] ?? a.type}</span> · {fmtDateTime(a.createdAt)}
                    {a.actor ? ` · ${a.actor.name}` : ""}
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap wrap-break-word text-sm text-cream-100/90">{a.body}</p>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title={`Follow-ups${openTasks.length ? ` (${openTasks.length} open)` : ""}`} id="tasks-title">
            <ActionForm action={createTask} resetOnSuccess className="mb-5 grid gap-3 sm:grid-cols-[1fr_auto]">
              <input type="hidden" name="leadId" value={lead.id} />
              <Field label="Follow-up" htmlFor="task-title">
                <input id="task-title" name="title" required maxLength={200} placeholder="e.g. Call to discuss scope" className={inputClass} />
              </Field>
              <Field label="Due" htmlFor="task-due">
                <input id="task-due" name="dueAt" type="date" required min={today} defaultValue={today} className={inputClass} />
              </Field>
              <Field label="Assign to" htmlFor="task-assignee">
                <select id="task-assignee" name="assignedToId" defaultValue={user.id} className={inputClass}>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="flex items-end">
                <SubmitButton className="w-full">Add follow-up</SubmitButton>
              </div>
            </ActionForm>
            {lead.tasks.length ? (
              <ul className="divide-y divide-white/10">
                {lead.tasks.map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 py-3">
                    <div className={t.completedAt ? "opacity-55" : ""}>
                      <p className={`text-sm text-white ${t.completedAt ? "line-through" : ""}`}>{t.title}</p>
                      <p className={`text-xs ${!t.completedAt && t.dueAt < new Date() ? "text-signal-amber" : "text-cream-100/55"}`}>
                        Due {fmtDate(t.dueAt)}
                        {t.assignedTo ? ` · ${t.assignedTo.name}` : ""}
                        {t.completedAt ? ` · done ${fmtDate(t.completedAt)}` : ""}
                      </p>
                    </div>
                    <form action={toggleTask}>
                      <input type="hidden" name="taskId" value={t.id} />
                      <SubmitButton variant="ghost" pendingLabel="…">
                        {t.completedAt ? "Reopen" : "Mark done"}
                      </SubmitButton>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No follow-ups yet" />
            )}
          </Panel>

          <Panel title="Proposals" id="proposals-title">
            <ActionForm action={createProposal} resetOnSuccess className="mb-5 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="leadId" value={lead.id} />
              <Field label="Title" htmlFor="prop-title" className="sm:col-span-2">
                <input id="prop-title" name="title" required maxLength={200} placeholder="e.g. Website + 3-month social retainer" className={inputClass} />
              </Field>
              <Field label="Proposed value (₹)" htmlFor="prop-value" hint="Internal tracking only">
                <input id="prop-value" name="value" inputMode="decimal" placeholder="150000" className={inputClass} />
              </Field>
              <Field label="Status" htmlFor="prop-status">
                <select id="prop-status" name="status" defaultValue="DRAFT" className={inputClass}>
                  {PROPOSAL_STATUSES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <SubmitButton>Record proposal</SubmitButton>
              </div>
            </ActionForm>
            {lead.proposals.length ? (
              <ul className="divide-y divide-white/10">
                {lead.proposals.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm text-white">{p.title}</p>
                      <p className="text-xs text-cream-100/55">
                        {fmtMoney(p.valueMinor, p.currency)} · sent {fmtDate(p.sentAt)}
                        {p.decidedAt ? ` · decided ${fmtDate(p.decidedAt)}` : ""}
                      </p>
                    </div>
                    <form action={updateProposalStatus}>
                      <input type="hidden" name="proposalId" value={p.id} />
                      <AutoSubmitSelect name="status" label={`Status of ${p.title}`} defaultValue={p.status} options={PROPOSAL_STATUSES.map((s) => ({ value: s.id, label: s.label }))} />
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No proposals yet" />
            )}
          </Panel>

          <Panel title="Notifications" id="delivery-title">
            {lead.emailLogs.length ? (
              <ul className="divide-y divide-white/10">
                {lead.emailLogs.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm text-white">
                        {deliveryLabel(e.kind)} <Pill tone={deliveryTone(e.status)}>{DELIVERY_LABEL[e.status] ?? e.status}</Pill>
                      </p>
                      <p className="break-all text-xs text-cream-100/55">
                        {e.toAddress} · {e.attempts} attempt{e.attempts === 1 ? "" : "s"}
                        {e.sentAt ? ` · sent ${fmtDateTime(e.sentAt)}` : ""}
                        {e.nextAttemptAt && e.status === "FAILED" ? ` · next retry ${fmtDateTime(e.nextAttemptAt)}` : ""}
                      </p>
                      {e.lastError && <p className="text-xs text-signal-amber">{e.lastError}</p>}
                    </div>
                    {e.status !== "SENT" && e.status !== "PENDING" && (
                      <form action={retryEmail}>
                        <input type="hidden" name="emailLogId" value={e.id} />
                        <SubmitButton variant="secondary" pendingLabel="Sending…">
                          Retry now
                        </SubmitButton>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="No outbound messages" />
            )}
          </Panel>

          <Panel title="Attribution" id="attr-title">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {attribution.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-cream-100/50">{k}</dt>
                  <dd className="break-all text-white">{v ?? "—"}</dd>
                </div>
              ))}
              <div>
                <dt className="text-xs text-cream-100/50">Consent to contact</dt>
                <dd className="text-white">{fmtDateTime(lead.consentAt)}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Edit contact details" id="edit-title">
            <ActionForm action={updateLeadContact} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="leadId" value={lead.id} />
              <Field label="Name" htmlFor="edit-name">
                <input id="edit-name" name="name" defaultValue={lead.name} required className={inputClass} />
              </Field>
              <Field label="Email" htmlFor="edit-email">
                <input id="edit-email" name="email" type="email" defaultValue={lead.email} required className={inputClass} />
              </Field>
              <Field label="Phone" htmlFor="edit-phone">
                <input id="edit-phone" name="phone" defaultValue={lead.phone ?? ""} className={inputClass} />
              </Field>
              <Field label="Company / brand" htmlFor="edit-company">
                <input id="edit-company" name="company" defaultValue={lead.company ?? ""} className={inputClass} />
              </Field>
              <Field label="Budget" htmlFor="edit-budget">
                <input id="edit-budget" name="budget" defaultValue={lead.budget ?? ""} className={inputClass} />
              </Field>
              <div className="flex items-end">
                <SubmitButton variant="secondary">Save details</SubmitButton>
              </div>
            </ActionForm>
          </Panel>

          {can(user, "leads:delete") && (
            <form action={deleteLead} className="rounded-card border border-signal-red/30 p-5">
              <input type="hidden" name="leadId" value={lead.id} />
              <p className="text-sm text-cream-100/75">Delete this lead and its history permanently, for example after a deletion request. This cannot be undone.</p>
              <ConfirmSubmit className="mt-3" message={`Delete ${lead.name} (${lead.reference}) and all of its history? This cannot be undone.`}>
                Delete lead permanently
              </ConfirmSubmit>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
