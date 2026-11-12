import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { pageMetadata } from "@/lib/seo";
import { TrackView } from "@/components/analytics/TrackView";
import { CtaBand } from "@/components/layout/CtaBand";
import { Container, PageHeader } from "@/components/ui/layout";
import { Badge } from "@/components/ui/section";
import { CaseStudyMedia } from "@/components/work/CaseStudyMedia";
import { ProjectCover } from "@/components/work/ProjectCard";
import { departmentById } from "@/content/departments";
import { approvedMedia, categoryLabel, verifiedResults, workTypeLabel } from "@/content/projects";
import { getPortfolio, getProject } from "@/lib/server/portfolio";

export async function generateStaticParams() {
  return (await getPortfolio()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const project = await getProject(slug);
  if (!project) return { title: "Project not found" };
  return pageMetadata({ title: project.title, description: project.summary, path: `/work/${project.slug}` });
}

function CaseSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="scroll-mt-28">
      <h2 id={id} className="heading-headline text-white">
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

/**
 * Project page. Every section reads from the portfolio record and renders only
 * what the record supports: no invented narrative, metrics or quotes.
 */
export default async function ProjectPage(props: PageProps<"/work/[slug]">) {
  const { slug } = await props.params;
  const all = await getPortfolio();
  const project = all.find((p) => p.slug === slug);
  if (!project) notFound();
  const dept = departmentById(project.department);
  const next = all[(all.findIndex((p) => p.slug === slug) + 1) % all.length];
  const results = verifiedResults(project);
  const media = approvedMedia(project);
  const sections = [
    ["scope", "Scope of work"],
    ...(project.approach.length ? [["direction", "Direction"]] : []),
    ["media", "Work"],
    ["results", "Results"],
  ];

  return (
    <article>
      <TrackView event="portfolio_project_view" props={{ project: project.slug, workType: project.workType }} />
      <PageHeader
        id="case-title"
        className="pb-10!"
        eyebrow={
          <nav aria-label="Breadcrumb" className="normal-case tracking-normal">
            <Link href="/work" className="hover:text-white">
              Work
            </Link>{" "}
            /{" "}
            <Link href={`/work?category=${project.categories[0]}`} className="text-cream-100/70 hover:text-white">
              {categoryLabel(project.categories[0])}
            </Link>
          </nav>
        }
        title={project.title}
        intro={project.summary}
      >
        <div className="mt-8 flex flex-wrap gap-2">
          <Badge tone={project.workType === "client" ? "neutral" : "amber"}>{workTypeLabel(project.workType)}</Badge>
          {project.categories.map((c) => (
            <Badge key={c} tone="blue">
              {categoryLabel(c)}
            </Badge>
          ))}
        </div>
        {project.workType !== "client" && (
          <p className="mt-6 max-w-2xl border-l-2 border-signal-amber/60 pl-5 text-sm text-cream-100/75">
            {project.workType === "concept"
              ? "This is concept work: a speculative direction, not a project commissioned or delivered for a client."
              : "This is a capability showcase that demonstrates a technique or direction. It is not client work."}
          </p>
        )}
      </PageHeader>

      <Container>
        <ProjectCover project={project} priority sizes="100vw" className="aspect-4/3 rounded-card sm:aspect-21/9" />
      </Container>

      <Container className="grid gap-14 py-20 lg:grid-cols-[1fr_2.2fr]">
        <aside className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
          <dl className="divide-y divide-white/10 border-y border-white/10 text-sm">
            {(
              [
                ["Brand", project.brand ?? "Not named"],
                ["Industry", project.industry],
                ["Instagram", project.handle],
                ["Year", project.year],
                ["Lead team", dept.name],
              ] as const
            )
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="grid grid-cols-[110px_1fr] gap-3 py-3">
                  <dt className="text-cream-100/50">{k}</dt>
                  <dd className="wrap-break-word text-white">{v}</dd>
                </div>
              ))}
            <div className="grid grid-cols-[110px_1fr] gap-3 py-3">
              <dt className="text-cream-100/50">Teams</dt>
              <dd className="flex flex-col gap-1">
                {project.disciplines.map((d) => (
                  <Link key={d} href={departmentById(d).href} className="tap-link text-white hover:text-electric-300">
                    {departmentById(d).name}
                  </Link>
                ))}
              </dd>
            </div>
          </dl>
          {(project.instagramUrl || project.websiteUrl) && (
            <div className="mt-6 flex flex-col gap-2">
              {project.instagramUrl && (
                <a href={project.instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-between rounded-control border border-white/15 px-4 py-3 text-sm text-white hover:border-white/40">
                  {project.instagramKind === "reel" ? "Watch the featured reel" : "View on Instagram"}
                  <span aria-hidden>↗</span>
                  <span className="sr-only">(opens Instagram in a new tab)</span>
                </a>
              )}
              {project.websiteUrl && (
                <a href={project.websiteUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-between rounded-control border border-white/15 px-4 py-3 text-sm text-white hover:border-white/40">
                  Visit the website <span aria-hidden>↗</span>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
            </div>
          )}
          <nav aria-label="On this page" className="mt-8 hidden lg:block">
            <p className="eyebrow text-cream-100/55">On this page</p>
            <ul className="mt-3 space-y-2 text-sm">
              {sections.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="text-cream-100/65 hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <div className="space-y-20">
          <CaseSection id="scope" title="Scope of work">
            {project.overview && <p className="text-lead-copy mb-8 text-cream-100/80">{project.overview}</p>}
            <ul className="grid gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 sm:grid-cols-2">
              {project.scope.map((s, i) => (
                <li key={s} className="flex items-baseline gap-4 bg-navy-900 p-5">
                  <span className="font-mono text-xs text-electric-300">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-white">{s}</span>
                </li>
              ))}
            </ul>
          </CaseSection>

          {project.approach.length > 0 && (
            <CaseSection id="direction" title="Direction">
              <ul className="space-y-3">
                {project.approach.map((a) => (
                  <li key={a} className="border-l-2 border-electric-400/60 pl-5 text-lead-copy text-cream-100/85">
                    {a}
                  </li>
                ))}
              </ul>
            </CaseSection>
          )}

          <CaseSection id="media" title="Work">
            {media.length ? (
              <CaseStudyMedia project={project} />
            ) : (
              <div className="rounded-card border border-white/10 bg-navy-850 p-6 text-cream-100/70">
                <p>
                  {project.instagramUrl
                    ? "The work for this brand is published on Instagram. Open the link to see it where it lives."
                    : "Original photographs and video for this project are being prepared for the site."}
                </p>
                {project.instagramUrl && (
                  <a href={project.instagramUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-electric-300 hover:text-white">
                    {project.instagramKind === "reel" ? "Watch the featured reel" : "View the brand on Instagram"} <span aria-hidden>↗</span>
                    <span className="sr-only">(opens Instagram in a new tab)</span>
                  </a>
                )}
              </div>
            )}
          </CaseSection>

          <CaseSection id="results" title="Results">
            {results.length ? (
              <ul className="grid gap-4 sm:grid-cols-2">
                {results.map((r) => (
                  <li key={r.metric} className="rounded-card border border-white/10 bg-navy-850 p-6">
                    <p className="font-display text-4xl text-white">{r.value}</p>
                    <p className="mt-1 font-semibold text-white">{r.metric}</p>
                    <p className="mt-2 text-sm text-cream-100/70">{r.context}</p>
                    <p className="mt-4 text-xs text-cream-100/55">
                      {r.period} · Verified by: {r.verifiedBy}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="max-w-2xl rounded-card border border-white/10 bg-navy-850 p-6 text-cream-100/70">
                We publish results only when they are verified and the brand has agreed to share them. None are listed for this project.
              </p>
            )}
          </CaseSection>
        </div>
      </Container>

      {next && next.slug !== project.slug && (
        <nav aria-label="Next project" className="border-t border-white/10">
          <Container className="py-10">
            <Link href={`/work/${next.slug}`} className="group flex items-center justify-between gap-6">
              <span>
                <span className="eyebrow text-cream-100/50">Next project</span>
                <span className="mt-2 block font-display text-3xl text-white group-hover:text-electric-300">{next.title}</span>
              </span>
              <span aria-hidden className="text-3xl text-electric-300 transition-transform group-hover:translate-x-1">
                →
              </span>
            </Link>
          </Container>
        </nav>
      )}
      <CtaBand />
    </article>
  );
}
