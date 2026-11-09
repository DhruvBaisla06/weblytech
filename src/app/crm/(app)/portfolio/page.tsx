import type { Metadata } from "next";
import Link from "next/link";
import { importSeedProjects, moveProject, setFeatured, setPublished } from "@/app/crm/actions/portfolio";
import { ActionForm, SubmitButton } from "@/components/crm/forms";
import { Empty, PageTitle, Pill, btn } from "@/components/crm/ui";
import { categoryLabel, projects as seedProjects, workTypeLabel, type WorkType } from "@/content/projects";
import { can, requireUser } from "@/lib/server/auth/dal";
import { db } from "@/lib/server/db";

export const metadata: Metadata = { title: "Portfolio" };

export default async function PortfolioAdminPage() {
  const user = await requireUser("portfolio:write");
  const projects = await db().portfolioProject.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { media: true, results: true } }, media: { where: { approved: true }, select: { id: true } } },
  });
  const publisher = can(user, "portfolio:publish");

  return (
    <div className="space-y-6">
      <PageTitle
        title="Portfolio"
        description="Projects shown on /work. Changes to published projects go live immediately."
        actions={
          <Link href="/crm/portfolio/new" className={btn.primary}>
            New project
          </Link>
        }
      />

      {publisher && (
        <ActionForm action={importSeedProjects} className="rounded-card border border-white/10 bg-navy-900 p-4 text-sm">
          <p className="text-cream-100/75">
            Import the {seedProjects.length} brand records transcribed from the company portfolio PDF. Safe to run again: existing projects are never overwritten.
          </p>
          <div className="mt-3">
            <SubmitButton variant="secondary" pendingLabel="Importing…">
              Import from portfolio PDF
            </SubmitButton>
          </div>
        </ActionForm>
      )}

      {projects.length ? (
        <ol className="divide-y divide-white/10 rounded-card border border-white/10 bg-navy-900">
          {projects.map((p, i) => (
            <li key={p.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="flex flex-col gap-1">
                <form action={moveProject}>
                  <input type="hidden" name="projectId" value={p.id} />
                  <input type="hidden" name="dir" value="up" />
                  <button type="submit" disabled={i === 0} aria-label={`Move ${p.title} up`} className={btn.ghost}>
                    ↑
                  </button>
                </form>
                <form action={moveProject}>
                  <input type="hidden" name="projectId" value={p.id} />
                  <input type="hidden" name="dir" value="down" />
                  <button type="submit" disabled={i === projects.length - 1} aria-label={`Move ${p.title} down`} className={btn.ghost}>
                    ↓
                  </button>
                </form>
              </div>
              <span aria-hidden className="h-10 w-1.5 rounded-full" style={{ background: p.tint }} />
              <div className="min-w-0 flex-1">
                <Link href={`/crm/portfolio/${p.id}`} className="font-medium text-white hover:text-electric-300">
                  {p.title}
                </Link>
                <p className="text-xs text-cream-100/55">
                  {workTypeLabel(p.workType.toLowerCase() as WorkType)} · {p.categories.map(categoryLabel).join(", ")} · {p.media.length}/{p._count.media} media approved
                  {p._count.results ? ` · ${p._count.results} verified result(s)` : ""}
                </p>
                {p.verificationNote && <p className="mt-1 text-xs text-signal-amber">To verify: {p.verificationNote}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {p.published ? <Pill tone="green">Published</Pill> : <Pill>Draft</Pill>}
                {p.featured && <Pill tone="blue">Featured</Pill>}
                <form action={setFeatured}>
                  <input type="hidden" name="projectId" value={p.id} />
                  <input type="hidden" name="featured" value={String(!p.featured)} />
                  <button type="submit" className={btn.ghost}>
                    {p.featured ? "Unfeature" : "Feature"}
                  </button>
                </form>
                {publisher && (
                  <form action={setPublished}>
                    <input type="hidden" name="projectId" value={p.id} />
                    <input type="hidden" name="published" value={String(!p.published)} />
                    <button type="submit" className={btn.secondary}>
                      {p.published ? "Unpublish" : "Publish"}
                    </button>
                  </form>
                )}
                <a href={`/work/${p.slug}`} target="_blank" rel="noopener" className={btn.ghost}>
                  View ↗
                </a>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <Empty title="No projects in the database yet">
          {publisher ? "Import the PDF records above, or create a project." : "Ask an admin to import the portfolio records."} Until then, /work shows the records from the portfolio PDF.
        </Empty>
      )}
    </div>
  );
}
