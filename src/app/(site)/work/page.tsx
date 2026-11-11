import type { Metadata } from "next";
import { Suspense } from "react";
import { pageMetadata } from "@/lib/seo";
import { CtaBand } from "@/components/layout/CtaBand";
import { PageHeader, Section } from "@/components/ui/layout";
import { ProjectCard } from "@/components/work/ProjectCard";
import { PortfolioGrid } from "@/components/work/PortfolioGrid";
import { WorkStory } from "@/components/work/WorkStory";
import { workTypes, type Project } from "@/content/projects";
import { getPortfolio } from "@/lib/server/portfolio";

export const metadata: Metadata = pageMetadata({
  title: "Work",
  path: "/work",
  description: "Social media, brand shoots, reels, performance marketing and software projects from Webly Tech, for brands across real estate, wellness, fashion, food and fitness.",
});

/** Static fallback while the filterable grid reads the URL: every project, unfiltered. */
function GridFallback({ projects }: { projects: Project[] }) {
  return (
    <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {projects.map((p) => (
        <li key={p.slug}>
          <ProjectCard project={p} headingLevel="h2" />
        </li>
      ))}
    </ul>
  );
}

export default async function WorkPage() {
  const projects = await getPortfolio();
  const brands = new Set(projects.filter((p) => p.workType === "client").map((p) => p.brand)).size;
  return (
    <>
      <PageHeader
        id="work-title"
        eyebrow="Work"
        title="Brands we create with."
        intro={`${brands} brands across real estate, wellness, hospitality, fashion, education and fitness. Each project lists the services we delivered and links to the work where it lives.`}
      >
        <dl className="mt-10 grid max-w-3xl gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 sm:grid-cols-3">
          {workTypes.map((w) => (
            <div key={w.id} className="bg-navy-900 p-4">
              <dt className="text-sm font-semibold text-white">{w.label}</dt>
              <dd className="mt-1 text-xs leading-relaxed text-cream-100/60">{w.description}</dd>
            </div>
          ))}
        </dl>
      </PageHeader>
      <WorkStory projects={projects} />
      <Section id="projects" label="Projects" space="sm" className="pt-0!">
        <Suspense fallback={<GridFallback projects={projects} />}>
          <PortfolioGrid projects={projects} />
        </Suspense>
      </Section>
      <CtaBand />
    </>
  );
}
