import type { Metadata } from "next";
import Link from "next/link";
import { updateProposalStatus } from "@/app/crm/actions/leads";
import { AutoSubmitSelect } from "@/components/crm/forms";
import { Empty, PROPOSAL_STATUSES, PageTitle, Stat, fmtDate, fmtMoney } from "@/components/crm/ui";
import { requireUser } from "@/lib/server/auth/dal";
import { listProposals } from "@/lib/server/crm/queries";

export const metadata: Metadata = { title: "Proposals" };

export default async function ProposalsPage(props: PageProps<"/crm/proposals">) {
  await requireUser("leads:read");
  const sp = await props.searchParams;
  const status = typeof sp.status === "string" ? sp.status : undefined;
  const { rows, totals } = await listProposals(status);
  const t = (s: string) => totals.find((x) => x.status === s);

  return (
    <div className="space-y-6">
      <PageTitle title="Proposals" description="Internal tracking of proposals and their outcome. Values are what you entered; there is no billing here." />

      <section aria-label="Proposal totals" className="grid gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Awaiting decision" value={t("SENT")?._count._all ?? 0} hint={fmtMoney(t("SENT")?._sum.valueMinor ?? 0)} href="/crm/proposals?status=SENT" />
        <Stat label="Accepted" value={t("ACCEPTED")?._count._all ?? 0} hint={fmtMoney(t("ACCEPTED")?._sum.valueMinor ?? 0)} tone="good" href="/crm/proposals?status=ACCEPTED" />
        <Stat label="Declined or withdrawn" value={(t("DECLINED")?._count._all ?? 0) + (t("WITHDRAWN")?._count._all ?? 0)} href="/crm/proposals?status=DECLINED" />
        <Stat label="Drafts" value={t("DRAFT")?._count._all ?? 0} href="/crm/proposals?status=DRAFT" />
      </section>

      <nav aria-label="Filter proposals" className="flex flex-wrap gap-2">
        {[{ id: "", label: "All" }, ...PROPOSAL_STATUSES].map((s) => (
          <Link
            key={s.id}
            href={s.id ? `/crm/proposals?status=${s.id}` : "/crm/proposals"}
            aria-current={(status ?? "") === s.id ? "page" : undefined}
            className={`rounded-control border px-3 py-1.5 text-sm ${(status ?? "") === s.id ? "border-white bg-white text-navy-900" : "border-white/15 text-cream-100/75 hover:border-white/40"}`}
          >
            {s.label}
          </Link>
        ))}
      </nav>

      {rows.length ? (
        <div className="overflow-x-auto rounded-card border border-white/10">
          <table className="w-full min-w-190 text-left text-sm">
            <thead className="bg-navy-900 text-xs text-cream-100/60">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Proposal</th>
                <th scope="col" className="px-4 py-3 font-medium">Lead</th>
                <th scope="col" className="px-4 py-3 font-medium">Value</th>
                <th scope="col" className="px-4 py-3 font-medium">Sent</th>
                <th scope="col" className="px-4 py-3 font-medium">Decided</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 text-white">{p.title}</td>
                  <td className="px-4 py-3">
                    <Link href={`/crm/leads/${p.lead.id}`} className="text-electric-300 hover:text-white">
                      {p.lead.name}
                    </Link>
                    <p className="text-xs text-cream-100/50">{p.lead.company ?? p.lead.reference}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-cream-100/85">{fmtMoney(p.valueMinor, p.currency)}</td>
                  <td className="px-4 py-3 text-cream-100/70">{fmtDate(p.sentAt)}</td>
                  <td className="px-4 py-3 text-cream-100/70">{fmtDate(p.decidedAt)}</td>
                  <td className="px-4 py-3">
                    <form action={updateProposalStatus}>
                      <input type="hidden" name="proposalId" value={p.id} />
                      <AutoSubmitSelect name="status" label={`Status of ${p.title}`} defaultValue={p.status} options={PROPOSAL_STATUSES.map((s) => ({ value: s.id, label: s.label }))} />
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty title="No proposals here">Record a proposal from a lead&apos;s page.</Empty>
      )}
    </div>
  );
}
