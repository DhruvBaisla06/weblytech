import type { ReactNode } from "react";
import { HorizontalStory, type StoryScene } from "@/components/story/HorizontalStory";
import { Arrow, LinkButton } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/section";
import { departmentById, type DepartmentId } from "@/content/departments";
import type { Project } from "@/content/projects";
import { workTypes } from "@/content/projects";
import { deriveWorkStoryStats, departmentFact, workStoryCopy as copy } from "@/content/work-story";
import "./work-story.css";

/**
 * Introduction to /work: five scenes told with aggregate counts from the published portfolio records.
 * Server component: it only prepares scene content for the generic HorizontalStory engine.
 * Typographic on purpose; no media, results or brand names (none are approved for it).
 */

function Scene({ eyebrow, title, children, aside }: { eyebrow: string; title: string; children?: ReactNode; aside: ReactNode }) {
  return (
    <div className="work-story-scene mx-auto grid h-full w-full max-w-7xl content-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16 lg:px-10">
      <div>
        <Eyebrow className="mb-4">{eyebrow}</Eyebrow>
        <h2 className="heading-headline max-w-[20ch] text-white">{title}</h2>
        {children}
      </div>
      <div>{aside}</div>
    </div>
  );
}

function Provenance() {
  return <p className="mt-4 text-xs text-cream-100/50">{copy.provenance}</p>;
}

function DepartmentScene({ id, count, clientTotal, index }: { id: DepartmentId; count: number; clientTotal: number; index: string }) {
  const dept = departmentById(id);
  const text = copy.departments[id];
  const fact = departmentFact(count, clientTotal, dept.name);
  return (
    <Scene
      eyebrow={`${index} · ${dept.name}`}
      title={text.title}
      aside={
        <div>
          <div className="rounded-card border border-white/10 bg-navy-850 p-6 sm:p-8">
            <p className="text-5xl font-semibold tracking-tight text-white tabular-nums sm:text-6xl">
              {fact.figure}
              <span className="ml-3 text-2xl font-normal text-cream-100/50">{fact.of}</span>
            </p>
            <p className="mt-3 text-sm leading-relaxed text-cream-100/70">{fact.text}</p>
          </div>
          <Provenance />
        </div>
      }
    >
      <p className="text-lead-copy mt-5 max-w-xl text-cream-100/70">{text.text}</p>
      <LinkButton href={dept.href} variant="text" className="tap-link work-story-link mt-6">
        About {dept.name} <Arrow />
      </LinkButton>
    </Scene>
  );
}

export function WorkStory({ projects }: { projects: readonly Project[] }) {
  const stats = deriveWorkStoryStats(projects);
  // Nothing to introduce without client work (empty database, everything held): the archive stands alone.
  if (stats.byType.client === 0) return null;
  const clientTotal = stats.byType.client;

  const scenes: StoryScene[] = [
    {
      id: "work-story-read",
      label: "How to read this work",
      content: (
        <Scene
          eyebrow={`01 · ${copy.read.eyebrow}`}
          title={copy.read.title}
          aside={
            <div>
              <dl className="grid gap-px overflow-hidden rounded-card border border-white/10 bg-white/10">
                {workTypes.map((w) => (
                  <div key={w.id} className="flex items-baseline justify-between gap-6 bg-navy-850 p-5">
                    <dt className="text-sm font-semibold text-white">{w.label}</dt>
                    <dd className="text-sm text-cream-100/70 tabular-nums">{stats.byType[w.id] > 0 ? stats.byType[w.id] : copy.read.none}</dd>
                  </div>
                ))}
              </dl>
              <Provenance />
            </div>
          }
        >
          <p className="text-lead-copy mt-5 max-w-xl text-cream-100/70">{copy.read.text}</p>
        </Scene>
      ),
    },
    { id: "work-story-content", label: "Content Studio", content: <DepartmentScene id="content" index="02" count={stats.clientByDepartment.content} clientTotal={clientTotal} /> },
    { id: "work-story-growth", label: "Growth Lab", content: <DepartmentScene id="growth" index="03" count={stats.clientByDepartment.growth} clientTotal={clientTotal} /> },
    { id: "work-story-engineering", label: "Digital Engineering", content: <DepartmentScene id="engineering" index="04" count={stats.clientByDepartment.engineering} clientTotal={clientTotal} /> },
    {
      id: "work-story-process",
      label: "How we work",
      content: (
        <Scene
          eyebrow={`05 · ${copy.process.eyebrow}`}
          title={copy.process.title}
          aside={
            <ol className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 sm:grid-cols-3">
              {copy.process.steps.map((step, i) => (
                <li key={step} className="bg-navy-850 p-5">
                  <span className="text-xs text-electric-300 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <span className="mt-2 block text-base font-semibold text-white">{step}</span>
                </li>
              ))}
            </ol>
          }
        >
          <LinkButton href="#projects" className="mt-8">
            {copy.process.cta} <Arrow />
          </LinkButton>
        </Scene>
      ),
    },
  ];

  return (
    <HorizontalStory
      label={copy.label}
      scenes={scenes}
      skipLink={{ href: "#projects", label: copy.skip }}
      labels={copy.labels}
    />
  );
}
