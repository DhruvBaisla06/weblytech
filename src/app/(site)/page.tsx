import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/content/site";
import { CtaBand } from "@/components/layout/CtaBand";
import { Workflow } from "@/components/home/Workflow";
import { Reveal } from "@/components/motion/Reveal";
import { DepartmentArt } from "@/components/studio/DepartmentArt";
import { StudioHero } from "@/components/studio/StudioHero";
import { Arrow, LinkButton } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section";
import { ProjectCard } from "@/components/work/ProjectCard";
import { departments } from "@/content/departments";
import { getPortfolio } from "@/lib/server/portfolio";

export const metadata: Metadata = pageMetadata({ path: "/", description: site.description });

export default async function HomePage() {
  const portfolio = await getPortfolio();
  const featured = [...portfolio.filter((p) => p.featured), ...portfolio.filter((p) => !p.featured)].slice(0, 3);
  return (
    <>
      {/* Full-viewport area reserved for the 3D studio (with poster, lite and no-WebGL fallbacks). */}
      <StudioHero />

      {/* Department entry points: one ruled panel, three doors. */}
      <Section space="lg" labelledBy="departments-title">
        <Reveal>
          <div data-reveal className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <SectionHeading
              id="departments-title"
              eyebrow="Inside the studio"
              title="Three departments, physically and creatively distinct."
              intro="Each department has its own people, tools and rhythm. They share one brief, one timeline and one definition of success."
            />
          </div>
          <ul className="mt-16 grid gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 lg:grid-cols-3">
            {departments.map((d) => (
              <li key={d.id} data-reveal className="group relative flex flex-col bg-navy-900 transition-colors duration-500 hover:bg-navy-850">
                <div className="relative overflow-hidden">
                  <DepartmentArt id={d.id} className="aspect-16/10 w-full transition-transform duration-700 ease-cinematic group-hover:scale-[1.03]" />
                  {/* practical light that switches on with hover/focus */}
                  <span
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-px bg-electric-400 opacity-0 shadow-[0_0_14px_2px_rgba(91,140,246,0.7)] transition-opacity duration-500 group-hover:opacity-100 group-focus-within:opacity-100"
                  />
                </div>
                <div className="flex flex-1 flex-col p-7 sm:p-8">
                  <p className="font-mono text-xs tracking-[0.14em] text-electric-300">{d.index}</p>
                  <h3 className="mt-3 font-display text-[1.75rem] leading-tight text-white">
                    <Link href={d.href} className="after:absolute after:inset-0">
                      {d.name}
                    </Link>
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-cream-100/70">{d.summary}</p>
                  <ul className="mt-6 space-y-2 border-t border-white/10 pt-5 text-sm text-cream-100/80">
                    {d.services.map((s) => (
                      <li key={s} className="flex items-center gap-3">
                        <span aria-hidden className="h-px w-3 bg-electric-400/70" />
                        {s}
                      </li>
                    ))}
                  </ul>
                  <span className="mt-auto inline-flex items-center gap-2 pt-8 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-white">
                    Enter department <Arrow className="transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

      <Workflow />

      <Section space="lg" labelledBy="work-title" tone="deep" divided>
        <Reveal>
          <div data-reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <SectionHeading
              id="work-title"
              eyebrow="Selected work"
              title="Brands we create with"
              intro="Social content, brand shoots, reels and performance campaigns for real estate, wellness, hospitality and fashion brands."
            />
            <LinkButton href="/work" variant="secondary">
              View all work <Arrow />
            </LinkButton>
          </div>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {featured.map((p) => (
              <li key={p.slug} data-reveal>
                <ProjectCard project={p} />
              </li>
            ))}
          </ul>
        </Reveal>
      </Section>

      <CtaBand />
    </>
  );
}
