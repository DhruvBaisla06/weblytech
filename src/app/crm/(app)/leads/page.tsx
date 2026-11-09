import type { Metadata } from "next";
import Link from "next/link";
import { updateStage } from "@/app/crm/actions/leads";
import { AutoSubmitSelect } from "@/components/crm/forms";
import { Empty, PageTitle, STAGES, StageBadge, btn, fmtDate, inputClass } from "@/components/crm/ui";
import { can, requireUser } from "@/lib/server/auth/dal";
import { activeUsers, listLeads, parseLeadFilters, pipeline, type LeadFilters } from "@/lib/server/crm/queries";

export const metadata: Metadata = { title: "Leads" };

const DEPTS = [
  { value: "", label: "All departments" },
  { value: "engineering", label: "Digital Engineering" },
  { value: "content", label: "Content Studio" },
  { value: "growth", label: "Growth Lab" },
];
const DEPT_SHORT: Record<string, string> = { engineering: "Eng", content: "Content", growth: "Growth" };

function qs(f: Partial<LeadFilters> & { view?: string }, patch: Record<string, string | number | undefined>) {
  const p = new URLSearchParams();
  const merged: Record<string, string | number | undefined> = { q: f.q, stage: f.stage, dept: f.dept, assignee: f.assignee, source: f.source, sort: f.sort === "newest" ? undefined : f.sort, view: f.view, page: f.page && f.page > 1 ? f.page : undefined, ...patch };
  for (const [k, v] of Object.entries(merged)) if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}

export default async function LeadsPage(props: PageProps<"/crm/leads">) {
  const user = await requireUser("leads:read");
  const sp = await props.searchParams;
  const f = parseLeadFilters(sp);
  const view = sp.view === "board" ? "board" : "table";
  const users = await activeUsers();

  return (
    <div className="space-y-6">
      <PageTitle
        title="Leads"
        description="Every inquiry from the website, with its full history."
        actions={
          <>
            <Link href={`/crm/leads${qs({ ...f, view: undefined }, { view: view === "board" ? undefined : "board", page: undefined })}`} className={btn.secondary}>
              {view === "board" ? "Table view" : "Pipeline board"}
            </Link>
            {can(user, "leads:export") && (
              <a href={`/crm/leads/export${qs(f, { page: undefined })}`} className={btn.secondary}>
                Export CSV
              </a>
            )}
          </>
        }
      />

      <form method="get" className="grid gap-3 rounded-card border border-white/10 bg-navy-900 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]" role="search" aria-label="Filter leads">
        {view === "board" && <input type="hidden" name="view" value="board" />}
        <div>
          <label htmlFor="q" className="sr-only">
            Search
          </label>
          <input id="q" name="q" defaultValue={f.q} placeholder="Search name, email, company, reference…" className={inputClass} />
        </div>
        {view === "table" && (
          <div>
            <label htmlFor="stage" className="sr-only">
              Stage
            </label>
            <select id="stage" name="stage" defaultValue={f.stage ?? ""} className={inputClass}>
              <option value="">All stages</option>
              {STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="dept" className="sr-only">
            Department
          </label>
          <select id="dept" name="dept" defaultValue={f.dept ?? ""} className={inputClass}>
            {DEPTS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="assignee" className="sr-only">
            Assigned to
          </label>
          <select id="assignee" name="assignee" defaultValue={f.assignee ?? ""} className={inputClass}>
            <option value="">Anyone</option>
            <option value="me">Assigned to me</option>
            <option value="none">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        {view === "table" && (
          <div>
            <label htmlFor="sort" className="sr-only">
              Sort
            </label>
            <select id="sort" name="sort" defaultValue={f.sort} className={inputClass}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="updated">Recently updated</option>
              <option value="followup">Next follow-up</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        )}
        <div className="flex gap-2">
          <button type="submit" className={btn.primary}>
            Apply
          </button>
          <Link href={view === "board" ? "/crm/leads?view=board" : "/crm/leads"} className={btn.ghost}>
            Reset
          </Link>
        </div>
      </form>

      {view === "board" ? <Board f={f} /> : <Table f={f} />}
    </div>
  );
}

async function Table({ f }: { f: LeadFilters }) {
  const { total, leads, pages } = await listLeads(f);
  if (!total) return <Empty title={f.q || f.stage || f.dept || f.assignee ? "No leads match these filters" : "No leads yet"}>Website inquiries are added here automatically.</Empty>;
  return (
    <div>
      <p className="mb-3 text-sm text-cream-100/60" aria-live="polite">
        {total} lead{total === 1 ? "" : "s"}
      </p>
      <div className="overflow-x-auto rounded-card border border-white/10">
        <table className="w-full min-w-220 text-left text-sm">
          <thead className="bg-navy-900 text-xs text-cream-100/60">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Lead</th>
              <th scope="col" className="px-4 py-3 font-medium">Stage</th>
              <th scope="col" className="px-4 py-3 font-medium">Interest</th>
              <th scope="col" className="px-4 py-3 font-medium">Budget</th>
              <th scope="col" className="px-4 py-3 font-medium">Source</th>
              <th scope="col" className="px-4 py-3 font-medium">Owner</th>
              <th scope="col" className="px-4 py-3 font-medium">Next follow-up</th>
              <th scope="col" className="px-4 py-3 font-medium">Received</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {leads.map((l) => (
              <tr key={l.id} className="hover:bg-white/3">
                <td className="px-4 py-3">
                  <Link href={`/crm/leads/${l.id}`} className="font-medium text-white hover:text-electric-300">
                    {l.name}
                  </Link>
                  <p className="text-xs text-cream-100/50">
                    {l.company ? `${l.company} · ` : ""}
                    {l.reference}
                    {l.submissionCount > 1 ? ` · ${l.submissionCount} inquiries` : ""}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <StageBadge stage={l.stage} />
                </td>
                <td className="px-4 py-3 text-cream-100/80">{l.departments.map((d) => DEPT_SHORT[d] ?? d).join(", ") || "—"}</td>
                <td className="px-4 py-3 text-cream-100/80">{l.budget ?? "—"}</td>
                <td className="px-4 py-3 text-xs text-cream-100/60">{l.utmSource ?? l.sourcePath ?? "—"}</td>
                <td className="px-4 py-3 text-cream-100/80">{l.assignedTo?.name ?? <span className="text-cream-100/40">Unassigned</span>}</td>
                <td className={`px-4 py-3 ${l.nextFollowUpAt && l.nextFollowUpAt < new Date() ? "text-signal-amber" : "text-cream-100/80"}`}>{fmtDate(l.nextFollowUpAt)}</td>
                <td className="px-4 py-3 text-cream-100/60">{fmtDate(l.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
          <span className="text-cream-100/60">
            Page {f.page} of {pages}
          </span>
          <div className="flex gap-2">
            {f.page > 1 && (
              <Link href={`/crm/leads${qs(f, { page: f.page - 1 })}`} className={btn.secondary} rel="prev">
                Previous
              </Link>
            )}
            {f.page < pages && (
              <Link href={`/crm/leads${qs(f, { page: f.page + 1 })}`} className={btn.secondary} rel="next">
                Next
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}

async function Board({ f }: { f: LeadFilters }) {
  const columns = await pipeline(f);
  const stageOptions = STAGES.map((s) => ({ value: s.id, label: s.label }));
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
      <ol className="grid min-w-275 grid-cols-6 gap-3" aria-label="Pipeline stages">
        {columns.map((col) => (
          <li key={col.stage} className="flex min-h-64 flex-col rounded-card border border-white/10 bg-navy-900">
            <h2 className="flex items-center justify-between border-b border-white/10 px-3 py-2.5 text-sm">
              <StageBadge stage={col.stage} />
              <span className="font-mono text-xs text-cream-100/60">{col.count}</span>
            </h2>
            <ul className="flex-1 space-y-2 p-2">
              {col.leads.map((l) => (
                <li key={l.id} className="rounded-control border border-white/10 bg-navy-850 p-3">
                  <Link href={`/crm/leads/${l.id}`} className="block text-sm font-medium text-white hover:text-electric-300">
                    {l.name}
                  </Link>
                  <p className="truncate text-xs text-cream-100/55">{l.company ?? l.reference}</p>
                  <p className="mt-1 text-xs text-cream-100/45">
                    {l.departments.map((d) => DEPT_SHORT[d] ?? d).join(", ")}
                    {l.budget ? ` · ${l.budget}` : ""}
                  </p>
                  <form action={updateStage} className="mt-2">
                    <input type="hidden" name="leadId" value={l.id} />
                    <AutoSubmitSelect name="stage" label={`Move ${l.name} to stage`} defaultValue={l.stage} options={stageOptions} className="w-full py-1 text-xs" />
                  </form>
                </li>
              ))}
              {col.count > col.leads.length && (
                <li className="px-1 text-xs text-cream-100/50">
                  <Link href={`/crm/leads?stage=${col.stage}`} className="underline">
                    +{col.count - col.leads.length} more
                  </Link>
                </li>
              )}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
