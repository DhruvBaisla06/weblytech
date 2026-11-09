import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { TrackView } from "@/components/analytics/TrackView";
import { CtaBand } from "@/components/layout/CtaBand";
import { AdPlatformPreviews } from "@/components/services/growth/AdPlatformPreviews";
import { AdVariantTest } from "@/components/services/growth/AdVariantTest";
import { AnalyticsDashboard } from "@/components/services/growth/AnalyticsDashboard";
import { AudienceSegments } from "@/components/services/growth/AudienceSegments";
import { FunnelCalculator } from "@/components/services/growth/FunnelCalculator";
import { LandingPageLab } from "@/components/services/growth/LandingPageLab";
import { LeadPipeline } from "@/components/services/growth/LeadPipeline";
import { Reporting } from "@/components/services/growth/Reporting";
import { TrafficFlow } from "@/components/services/growth/TrafficFlow";
import { DemoFrame, Deliverables, Faqs, Offerings, Process, RelatedWork } from "@/components/services/shared";
import { Arrow, LinkButton } from "@/components/ui/button";
import { Container, Section } from "@/components/ui/layout";
import { departmentById } from "@/content/departments";
import { services } from "@/content/services";

const dept = departmentById("growth");
const detail = services.growth;
const contactHref = "/contact?service=growth";

export const metadata: Metadata = pageMetadata({ title: detail.metaTitle, description: detail.metaDescription, path: "/services/growth-lab", image: "/services/growth-lab/opengraph-image" });

const signals = ["Pixel & Conversions API", "GA4 events", "Offline conversions", "CRM stages", "UTM governance"];

/** Section heading in the Growth Lab voice: monitoring label + sans headline. */
function LabHeading({ id, label, title, intro }: { id: string; label: string; title: string; intro?: string }) {
  return (
    <div className="mb-12 max-w-3xl">
      <TrackView event="service_page_view" props={{ service: "growth" }} />
      <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-sky-300">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-300" aria-hidden />
        {label}
      </p>
      <h2 id={id} className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        {title}
      </h2>
      {intro && <p className="text-lead-copy mt-4 text-cream-100/65">{intro}</p>}
    </div>
  );
}

export default function GrowthLabPage() {
  return (
    <div className="bg-navy-950">
      {/* HERO: signal-rich data terminal */}
      <section aria-labelledby="growth-title" className="relative overflow-hidden pt-[calc(var(--header-h)+4rem)] pb-20 sm:pb-28">
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ background: "radial-gradient(50% 60% at 85% 20%, rgba(125,211,252,0.2), transparent 70%), repeating-linear-gradient(90deg, rgba(125,211,252,0.05) 0 1px, transparent 1px 80px)" }}
        />
        <div aria-hidden className="absolute bottom-0 right-0 hidden h-64 w-1/2 items-end gap-2 px-10 opacity-40 lg:flex">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className="flex-1 rounded-t-sm bg-linear-to-t from-sky-300/10 to-sky-300/60" style={{ height: `${18 + ((i * 37) % 50) + i * 2}%` }} />
          ))}
        </div>
        <Container className="relative">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-sky-300">Dept. {dept.index} · Growth Lab · status: live</p>
          <h1 id="growth-title" className="mt-6 max-w-3xl text-5xl font-semibold leading-[1.02] tracking-tight text-white sm:text-7xl">
            Turn Attention <span className="text-sky-300">Into Revenue.</span>
          </h1>
          <p className="text-lead-copy mt-6 max-w-2xl text-cream-100/75">{detail.proposition}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <LinkButton href={contactHref} size="lg">
              {detail.cta.label} <Arrow />
            </LinkButton>
            <LinkButton href="#lab" variant="secondary" size="lg">
              Open the lab
            </LinkButton>
          </div>
          <ul className="mt-12 flex flex-wrap gap-2" aria-label="Measurement we set up">
            {signals.map((s) => (
              <li key={s} className="rounded-control border border-sky-300/25 bg-sky-300/5 px-3 py-1.5 font-mono text-xs text-sky-200">
                {s}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <Section tone="deep" space="md" labelledBy="growth-services">
        <LabHeading id="growth-services" label="Capabilities" title="Paid media, pages and pipeline as one system" intro={detail.intro} />
        <Offerings id="growth" offerings={detail.offerings} />
      </Section>

      <Section id="lab" tone="base" space="lg" divided labelledBy="growth-demos">
        <LabHeading
          id="growth-demos"
          label="Inside the lab"
          title="How attention becomes revenue."
          intro="Follow a campaign from the ad to the closed deal. Every number on this page is sample or simulated data, clearly labelled. We never publish invented client results."
        />
        <div className="grid gap-20">
          <DemoFrame title="1 · The ad" description="Search, feed and video placements. Change the headline, description and call to action and watch each format update.">
            <AdPlatformPreviews />
          </DemoFrame>
          <DemoFrame title="2 · Creative testing" description="Ad variants compete for attention. Run a simulated round to see how a winner is picked.">
            <AdVariantTest />
          </DemoFrame>
          <DemoFrame title="3 · The landing page" description="Switch analysis layers and compare form versions to see what we look for when optimising a page.">
            <LandingPageLab />
          </DemoFrame>
          <DemoFrame title="4 · Audiences and retargeting" description="Prospecting, retargeting and exclusions work together. Each segment gets a different message and frequency.">
            <AudienceSegments />
          </DemoFrame>
          <DemoFrame title="5 · Traffic to the page" description="Each channel sends visitors to the landing page and some become leads. Switch channels on and off.">
            <TrafficFlow />
          </DemoFrame>
          <DemoFrame title="6 · The funnel" description="Change the assumptions and watch each stage of the funnel respond.">
            <FunnelCalculator />
          </DemoFrame>
          <DemoFrame title="7 · Lead qualification and pipeline" description="Leads move from new to qualified to won. Add leads or advance them yourself.">
            <LeadPipeline />
          </DemoFrame>
          <DemoFrame title="8 · Campaign analytics" description="One view of sessions and leads, by date range. This dashboard uses generated sample data.">
            <AnalyticsDashboard />
          </DemoFrame>
        </div>
      </Section>

      <Section tone="deep" space="lg" labelledBy="growth-process">
        <LabHeading id="growth-process" label="Campaign workflow" title="The growth loop" />
        <Process id="growth" steps={detail.process} />
      </Section>

      <Section tone="deep" space="md" labelledBy="growth-reporting" className="pt-0!">
        <LabHeading
          id="growth-reporting"
          label="Reporting"
          title="Reporting you can check yourself"
          intro="You see the same numbers we do, with the changes we made and why. No vanity metrics, no surprises at the end of the month."
        />
        <Reporting />
      </Section>

      <Section tone="deep" space="lg" labelledBy="growth-deliverables">
        <LabHeading id="growth-deliverables" label="Deliverables" title="What you receive" />
        <Deliverables groups={detail.deliverables} tone="growth" />
      </Section>

      <Section tone="deep" space="md" labelledBy="growth-work" className="pt-0!">
        <LabHeading id="growth-work" label="Work" title="Selected campaigns" />
        <RelatedWork id="growth" />
      </Section>

      <Section tone="deep" space="lg" labelledBy="growth-faq">
        <LabHeading id="growth-faq" label="FAQ" title="Straight answers" />
        <Faqs faqs={detail.faqs} tone="growth" />
      </Section>

      <CtaBand title={detail.cta.title} text={detail.cta.text} cta={detail.cta.label} href={contactHref} />
    </div>
  );
}
