import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { TrackView } from "@/components/analytics/TrackView";
import { CtaBand } from "@/components/layout/CtaBand";
import { ArchitectureDiagram } from "@/components/services/engineering/ArchitectureDiagram";
import { BuildTerminal } from "@/components/services/engineering/BuildTerminal";
import { CodeEditor } from "@/components/services/engineering/CodeEditor";
import { MobilePreview } from "@/components/services/engineering/MobilePreview";
import { ProjectPreviews } from "@/components/services/engineering/ProjectPreviews";
import { TechStack } from "@/components/services/engineering/TechStack";
import { WireframeAssembly } from "@/components/services/engineering/WireframeAssembly";
import { DemoFrame, Deliverables, Faqs, Offerings, Process, RelatedWork } from "@/components/services/shared";
import { Arrow, LinkButton } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/layout";
import { departmentById } from "@/content/departments";
import { services } from "@/content/services";

const dept = departmentById("engineering");
const detail = services.engineering;
const contactHref = "/contact?service=engineering";

export const metadata: Metadata = pageMetadata({ title: detail.metaTitle, description: detail.metaDescription, path: "/services/digital-engineering", image: "/services/digital-engineering/opengraph-image" });

/** Section heading in the Engineering voice: mono path label + sans headline. */
function EngHeading({ id, label, title, intro }: { id: string; label: string; title: string; intro?: string }) {
  return (
    <div className="mb-12 max-w-3xl">
      <TrackView event="service_page_view" props={{ service: "engineering" }} />
      <p className="font-mono text-xs text-electric-300">
        <span className="text-cream-100/40">{"// "}</span>
        {label}
      </p>
      <h2 id={id} className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        {title}
      </h2>
      {intro && <p className="text-lead-copy mt-4 text-cream-100/65">{intro}</p>}
    </div>
  );
}

export default function DigitalEngineeringPage() {
  return (
    <div className="bg-navy-900">
      {/* HERO: a development environment. Copy left, live CI terminal right. */}
      <section aria-labelledby="eng-title" className="relative overflow-hidden pt-[calc(var(--header-h)+3.5rem)] pb-20 sm:pb-28">
        <div aria-hidden className="blueprint-grid absolute inset-0 mask-[radial-gradient(80%_70%_at_30%_30%,black,transparent)]" />
        <Container className="relative grid items-center gap-14 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="font-mono text-xs text-electric-300">
              ~/webly-tech/departments/<span className="text-white">01-digital-engineering</span>
            </p>
            <h1 id="eng-title" className="mt-6 text-4xl font-semibold leading-[1.04] tracking-tight text-white sm:text-6xl">
              {dept.headline}
            </h1>
            <p className="text-lead-copy mt-6 max-w-xl text-cream-100/75">{detail.proposition}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <LinkButton href={contactHref} size="lg">
                {detail.cta.label} <Arrow />
              </LinkButton>
              <LinkButton href="#demos" variant="secondary" size="lg">
                See how we build
              </LinkButton>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-cream-100/55" aria-label="What we build">
              {detail.offerings.map((o) => (
                <li key={o.title}>
                  <span className="text-electric-400">▸</span> {o.title}
                </li>
              ))}
            </ul>
          </div>
          <BuildTerminal compact />
        </Container>
      </section>

      <Section labelledBy="eng-services" space="md">
        <EngHeading id="eng-services" label="services" title="What we build" intro={detail.intro} />
        <Offerings id="engineering" offerings={detail.offerings} />
      </Section>

      <Section id="demos" tone="deep" space="lg" divided labelledBy="eng-demos">
        <EngHeading
          id="eng-demos"
          label="live environment"
          title="Watch a product take shape."
          intro="Working demonstrations of how an idea moves from structure to shipped software. Each one is interactive."
        />
        <div className="grid gap-20">
          <DemoFrame title="From wireframe to interface" description="Structure comes first, then the design system, then real interaction. Switch stages or let it assemble.">
            <WireframeAssembly />
          </DemoFrame>
          <DemoFrame title="Code you can trust" description="Typed, tested components with clear intent. The preview on the right is the component being written.">
            <CodeEditor />
          </DemoFrame>
          <div className="grid gap-20 lg:grid-cols-[1fr_1.4fr] lg:gap-12">
            <DemoFrame title="Mobile, built natively" description="Cross-platform apps with real navigation. Tap the tabs and time slots.">
              <MobilePreview />
            </DemoFrame>
            <DemoFrame title="Architecture that scales" description="Select any component to see its role. Packets show requests flowing through the system.">
              <ArchitectureDiagram />
            </DemoFrame>
          </div>
          <DemoFrame title="Project previews" description="Three concept builds: a store, a SaaS dashboard and a booking flow. Switch viewport to see responsive layouts.">
            <ProjectPreviews />
          </DemoFrame>
        </div>
      </Section>

      <Section space="lg" labelledBy="eng-process">
        <EngHeading id="eng-process" label="process" title="How a build runs" />
        <Process id="engineering" steps={detail.process} />
      </Section>

      <Section tone="deep" space="lg" divided labelledBy="eng-stack">
        <EngHeading
          id="eng-stack"
          label="stack"
          title="Technology we build with"
          intro="Proven, well-supported tools chosen per project. We recommend the simplest stack that meets the requirements."
        />
        <TechStack />
      </Section>

      <Section space="lg" labelledBy="eng-deliverables">
        <EngHeading id="eng-deliverables" label="deliverables" title="What you receive" />
        <Deliverables groups={detail.deliverables} tone="engineering" />
      </Section>

      <Section space="md" labelledBy="eng-work" className="pt-0!">
        <EngHeading id="eng-work" label="work" title="Selected projects" />
        <RelatedWork id="engineering" />
      </Section>

      <Section space="lg" labelledBy="eng-faq">
        <EngHeading id="eng-faq" label="faq" title="Questions we are often asked" />
        <Faqs faqs={detail.faqs} tone="engineering" />
      </Section>

      <CtaBand title={detail.cta.title} text={detail.cta.text} cta={detail.cta.label} href={contactHref} />
    </div>
  );
}
