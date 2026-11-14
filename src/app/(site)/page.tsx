import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/content/site";
import { DepartmentShowcase } from "@/components/home/DepartmentShowcase";
import { EnquiryClose } from "@/components/home/EnquiryClose";
import { HowWeWork } from "@/components/home/HowWeWork";
import { IntegratedApproach } from "@/components/home/IntegratedApproach";
import { Reveal } from "@/components/motion/Reveal";
import { StudioHero } from "@/components/studio/StudioHero";
import { Arrow, LinkButton } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section";
import { ProjectCard } from "@/components/work/ProjectCard";
import { getPortfolio } from "@/lib/server/portfolio";

export const metadata: Metadata = pageMetadata({ path: "/", description: site.description });

export default async function HomePage() {
  const portfolio = await getPortfolio();
  const featured = [...portfolio.filter((p) => p.featured), ...portfolio.filter((p) => !p.featured)].slice(0, 3);
  return (
    <>
      {/* Full-viewport area reserved for the 3D studio (with poster, lite and no-WebGL fallbacks). */}
      <StudioHero />

      <DepartmentShowcase />

      <IntegratedApproach />

      <Section space="lg" labelledBy="work-title" tone="deep" divided>
        <Reveal>
          <div data-reveal className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <SectionHeading
              id="work-title"
              eyebrow="Selected work"
              title="Work, labelled honestly"
              intro="Every project is labelled as a portfolio project, concept or capability showcase. Imagery appears only once it is approved for publication."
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

      <HowWeWork />

      <EnquiryClose />
    </>
  );
}
