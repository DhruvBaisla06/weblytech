import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { TrackView } from "@/components/analytics/TrackView";
import { CtaBand } from "@/components/layout/CtaBand";
import { ArchitectureDiagram } from "@/components/services/engineering/ArchitectureDiagram";
import { CodeEditor } from "@/components/services/engineering/CodeEditor";
import { EngineeringServicesRidge } from "@/components/services/engineering/EngineeringServicesRidge";
import { MobilePreview } from "@/components/services/engineering/MobilePreview";
import { ProjectPreviews } from "@/components/services/engineering/ProjectPreviews";
import { TechStack } from "@/components/services/engineering/TechStack";
import { WireframeAssembly } from "@/components/services/engineering/WireframeAssembly";
import { DemoFrame, Deliverables, Faqs, Process, RelatedWork } from "@/components/services/shared";
import { PrismaHero } from "@/components/ui/prisma-hero";
import { Section } from "@/components/ui/layout";
import { departmentById } from "@/content/departments";
import { services } from "@/content/services";

const dept = departmentById("engineering");
const detail = services.engineering;
const contactHref = "/contact?service=engineering";

export const metadata: Metadata = pageMetadata({ title: detail.metaTitle, description: detail.metaDescription, path: "/services/digital-engineering" });

/** Section heading in the Engineering voice: mono path label + sans headline. */
function EngHeading({ id, label, title, intro }: { id: string; label: string; title: string; intro?: string }) {
  return (
    <div className="mb-12 max-w-3xl">
      <TrackView event="service_page_view" props={{ service: "engineering" }} />
      <p className="font-mono text-xs text-electric-300">
        <span className="text-cream-100/55">{"// "}</span>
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
      <PrismaHero
        id="eng-title"
        eyebrow="~/webly-tech/departments/01-digital-engineering"
        title={dept.name}
        accentMark="*"
        subtitle={dept.headline}
        description={detail.proposition}
        ctaLabel={detail.cta.label}
        ctaHref={contactHref}
        secondaryCta={{ label: "See how we build", href: "#demos" }}
        tags={detail.offerings.map((o) => o.title)}
        imageSrc="/images/engineering-hero.jpg"
        imageAlt="Software engineer working on a glowing laptop on a grassy cliff above golden clouds"
      />

      <EngineeringServicesRidge
        offerings={detail.offerings}
        intro={detail.intro}
        ctaLabel={detail.cta.label}
        ctaHref={contactHref}
      />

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
