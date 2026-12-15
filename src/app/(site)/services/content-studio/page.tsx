import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { TrackView } from "@/components/analytics/TrackView";
import { CtaBand } from "@/components/layout/CtaBand";
import { ContentCalendar } from "@/components/services/content/ContentCalendar";
import { ContentOfferingsScatter } from "@/components/services/content/ContentOfferingsScatter";
import { DesignStudio } from "@/components/services/content/DesignStudio";
import { EditingTimeline } from "@/components/services/content/EditingTimeline";
import { FilmingSet } from "@/components/services/content/FilmingSet";
import { FormatPreviews } from "@/components/services/content/FormatPreviews";
import { PhotographyEquipmentStage } from "@/components/services/content/PhotographyEquipmentStage";
import { TiltBrushHeroStage } from "@/components/services/content/TiltBrushHeroStage";
import { DemoFrame, Deliverables, Faqs, Process, RelatedWork } from "@/components/services/shared";
import { Arrow, LinkButton } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/layout";
import { departmentById } from "@/content/departments";
import { platforms, services } from "@/content/services";

const dept = departmentById("content");
const detail = services.content;
const contactHref = "/contact?service=content";

export const metadata: Metadata = pageMetadata({ title: detail.metaTitle, description: detail.metaDescription, path: "/services/content-studio" });

/** Section heading in the Content Studio voice: warm amber-orange label + display headline. */
function StudioHeading({ id, label, title, intro }: { id: string; label: string; title: string; intro?: string }) {
  return (
    <div className="mb-12 grid gap-6 md:grid-cols-[1fr_1fr] md:items-end">
      <TrackView event="service_page_view" props={{ service: "content" }} />
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-electric-300">{label}</p>
        <h2 id={id} className="heading-headline mt-3 text-white">
          {title}
        </h2>
      </div>
      {intro && <p className="text-cream-100/70">{intro}</p>}
    </div>
  );
}

export default function ContentStudioPage() {
  return (
    <div className="bg-navy-900 text-cream-50">
      {/* HERO: full-bleed interactive 3D Tilt Brush studio space */}
      <section aria-labelledby="content-title" className="relative min-h-[min(92svh,880px)] overflow-hidden bg-[#14110d] pt-[calc(var(--header-h)+2.5rem)] pb-32 text-cream-50 sm:pt-[calc(var(--header-h)+3.5rem)] sm:pb-28">
        <TiltBrushHeroStage />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex h-6 items-center gap-3 overflow-hidden bg-black/60 px-3">
          {Array.from({ length: 60 }, (_, i) => (
            <span key={i} className="h-2.5 w-4 shrink-0 rounded-xs bg-cream-50/20" />
          ))}
        </div>
        <Container className="pointer-events-none relative z-30 flex min-h-[calc(min(92svh,880px)-var(--header-h)-9rem)] items-center">
          <div className="max-w-2xl">
            <p className="eyebrow text-[#e6b778]">Department {dept.index} · Content Studio</p>
            <h1 id="content-title" className="mt-5 font-display text-4xl leading-[1.02] sm:mt-6 sm:text-7xl">
              Make Your Brand <em className="text-[#e6b778]">Impossible</em> to Ignore.
            </h1>
            <p className="text-lead-copy mt-6 max-w-xl text-cream-100/80">{detail.proposition}</p>
            <div className="pointer-events-auto mt-9 flex flex-wrap gap-3">
              <LinkButton href={contactHref} variant="light" size="lg">
                {detail.cta.label} <Arrow />
              </LinkButton>
              <LinkButton href="#set" variant="secondary" size="lg">
                Step onto the set
              </LinkButton>
            </div>
            <p className="mt-10 font-mono text-xs text-cream-100/60">{platforms.map((p) => p.name).join(" · ")}</p>
          </div>
        </Container>
      </section>

      <Section space="lg" labelledBy="content-services">
        <StudioHeading id="content-services" label="Services" title="One studio, every format." intro={detail.intro} />
        <ContentOfferingsScatter offerings={detail.offerings} />
      </Section>

      <Section space="md" labelledBy="content-platforms" className="pt-0!">
        <StudioHeading id="content-platforms" label="Platforms" title="Made for where your audience watches." />
        <ul className="grid gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {platforms.map((p) => (
            <li key={p.name} className="bg-navy-850 p-6">
              <h3 className="font-display text-2xl text-white">{p.name}</h3>
              <p className="mt-2 text-sm text-cream-100/70">{p.formats}</p>
            </li>
          ))}
        </ul>
      </Section>

      <section id="set" aria-labelledby="content-demos" className="scroll-mt-24 border-y border-white/10 bg-navy-950 py-20 sm:py-32">
        <Container>
          <StudioHeading
            id="content-demos"
            label="On set"
            title="Step onto the set."
            intro="Light the subject, move the camera, cut the edit, design the post and plan the month. Everything here responds to you."
          />
          <div className="grid gap-20">
            <DemoFrame label="Filming" title="Light it, then move the camera" description="Choose a creator or product shoot, switch the softboxes, shift colour temperature and dolly from a wide to a close-up.">
              <FilmingSet />
            </DemoFrame>
            <DemoFrame label="Studio gear" title="Inside the lighting rig." description="Explore the studio photography setup in 3D: softboxes, strobes, backdrop stands and camera framing before your shoot day.">
              <PhotographyEquipmentStage />
            </DemoFrame>
            <DemoFrame label="In the edit" title="The cut comes together" description="A real timeline structure with titles, picture, voice and music. Play it, or drag to scrub.">
              <EditingTimeline />
            </DemoFrame>
            <DemoFrame label="Design" title="Graphics that stay on brand" description="Pick a format and palette, then type a headline. Templates like these keep every post consistent.">
              <DesignStudio />
            </DemoFrame>
            <DemoFrame label="Delivery" title="One shoot, every platform" description="The same material reframed for each placement, with captions kept inside safe zones.">
              <FormatPreviews />
            </DemoFrame>
            <DemoFrame label="Publishing" title="A calendar you can see" description="A sample fortnight of posts. Filter by platform to see each channel's rhythm.">
              <ContentCalendar />
            </DemoFrame>
          </div>
        </Container>
      </section>

      <Section space="lg" labelledBy="content-process">
        <StudioHeading id="content-process" label="Production process" title="From brief to broadcast." />
        <Process id="content" steps={detail.process} />
      </Section>

      <Section space="md" labelledBy="content-deliverables" className="pt-0!">
        <StudioHeading id="content-deliverables" label="Deliverables" title="What lands in your hands." />
        <Deliverables groups={detail.deliverables} tone="engineering" />
      </Section>

      <Section tone="deep" space="lg" divided labelledBy="content-work">
        <StudioHeading id="content-work" label="Portfolio" title="Selected productions" />
        <RelatedWork id="content" />
      </Section>

      <Section space="md" labelledBy="content-faq">
        <StudioHeading id="content-faq" label="FAQ" title="Before you book a shoot" />
        <Faqs faqs={detail.faqs} tone="engineering" />
      </Section>

      <CtaBand title={detail.cta.title} text={detail.cta.text} cta={detail.cta.label} href={contactHref} />
    </div>
  );
}
