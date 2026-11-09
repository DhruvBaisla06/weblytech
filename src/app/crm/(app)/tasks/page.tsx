import type { Metadata } from "next";
import Link from "next/link";
import { createTask, toggleTask } from "@/app/crm/actions/leads";
import { ActionForm, SubmitButton } from "@/components/crm/forms";
import { Empty, Field, PageTitle, Panel, fmtDate, inputClass, toDateInput } from "@/components/crm/ui";
import { requireUser } from "@/lib/server/auth/dal";
import { activeUsers, listTasks, type TaskFilter } from "@/lib/server/crm/queries";

export const metadata: Metadata = { title: "Follow-ups" };

const FILTERS: { id: TaskFilter; label: string }[] = [
  { id: "open", label: "All open" },
  { id: "today", label: "Due today" },
  { id: "overdue", label: "Overdue" },
  { id: "mine", label: "Mine" },
  { id: "done", label: "Completed" },
];

export default async function TasksPage(props: PageProps<"/crm/tasks">) {
  const user = await requireUser("leads:read");
  const sp = await props.searchParams;
  const filter = (FILTERS.find((f) => f.id === sp.filter)?.id ?? "open") as TaskFilter;
  const [tasks, users] = await Promise.all([listTasks(filter), activeUsers()]);
  const now = new Date();
  const today = toDateInput(now);

  return (
    <div className="space-y-6">
      <PageTitle title="Follow-ups" description="Calls, emails and meetings to make. Overdue items are highlighted." />

      <nav aria-label="Filter follow-ups" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.id}
            href={f.id === "open" ? "/crm/tasks" : `/crm/tasks?filter=${f.id}`}
            aria-current={filter === f.id ? "page" : undefined}
            className={`rounded-control border px-3 py-1.5 text-sm ${filter === f.id ? "border-white bg-white text-navy-900" : "border-white/15 text-cream-100/75 hover:border-white/40"}`}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div>
          {tasks.length ? (
            <ul className="divide-y divide-white/10 rounded-card border border-white/10 bg-navy-900">
              {tasks.map((t) => {
                const overdue = !t.completedAt && t.dueAt < now;
                return (
                  <li key={t.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                    <div className={`min-w-0 ${t.completedAt ? "opacity-60" : ""}`}>
                      <p className={`text-sm text-white ${t.completedAt ? "line-through" : ""}`}>{t.title}</p>
                      <p className="text-xs text-cream-100/55">
                        <span className={overdue ? "text-signal-amber" : ""}>
                          {overdue ? "Overdue · " : ""}Due {fmtDate(t.dueAt)}
                        </span>
                        {t.assignedTo ? ` · ${t.assignedTo.name}` : " · Unassigned"}
                        {t.lead && (
                          <>
                            {" · "}
                            <Link href={`/crm/leads/${t.lead.id}`} className="text-electric-300 hover:text-white">
                              {t.lead.name}
                              {t.lead.company ? ` (${t.lead.company})` : ""}
                            </Link>
                          </>
                        )}
                      </p>
                      {t.notes && <p className="mt-1 text-xs text-cream-100/70">{t.notes}</p>}
                    </div>
                    <form action={toggleTask}>
                      <input type="hidden" name="taskId" value={t.id} />
                      <SubmitButton variant="secondary" pendingLabel="…">
                        {t.completedAt ? "Reopen" : "Mark done"}
                      </SubmitButton>
                    </form>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty title={filter === "done" ? "Nothing completed yet" : "Nothing to follow up here"}>Follow-ups added on a lead appear in this list.</Empty>
          )}
        </div>

        <Panel title="New follow-up" id="new-task-title">
          <ActionForm action={createTask} resetOnSuccess className="space-y-3">
            <Field label="What needs doing" htmlFor="t-title">
              <input id="t-title" name="title" required maxLength={200} className={inputClass} />
            </Field>
            <Field label="Due" htmlFor="t-due">
              <input id="t-due" name="dueAt" type="date" required defaultValue={today} className={inputClass} />
            </Field>
            <Field label="Assign to" htmlFor="t-assignee">
              <select id="t-assignee" name="assignedToId" defaultValue={user.id} className={inputClass}>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Notes" htmlFor="t-notes">
              <textarea id="t-notes" name="notes" rows={3} maxLength={2000} className={inputClass} />
            </Field>
            <p className="text-xs text-cream-100/50">To link a follow-up to a lead, add it from the lead&apos;s page.</p>
            <SubmitButton>Add follow-up</SubmitButton>
          </ActionForm>
        </Panel>
      </div>
    </div>
  );
}
