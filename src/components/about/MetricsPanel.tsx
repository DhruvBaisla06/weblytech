import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section";
import { activeMetrics, metrics as defaults, type Metric } from "@/content/about";

/**
 * Section 03: reusable metrics block. Renders only metrics that are enabled AND carry a verification source and period
 * (see `activeMetrics`). With none active it renders nothing, so no unverified figure can reach the public page.
 */
export function MetricsPanel({ metrics = defaults }: { metrics?: Metric[] }) {
  const live = activeMetrics(metrics);
  if (live.length === 0) return null;
  return (
    <Section tone="deep" space="lg" divided labelledBy="impact-title">
      <SectionHeading id="impact-title" eyebrow="Our impact" title="The work, in numbers." />
      <dl className="mt-14 grid gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
        {live.map((m) => (
          <div key={m.id} className="bg-navy-950 p-8">
            <dd className="font-display text-5xl text-white sm:text-6xl">{m.value}</dd>
            <dt className="mt-3 text-sm uppercase tracking-[0.14em] text-cream-100/70">{m.label}</dt>
            <p className="mt-4 text-xs text-cream-100/50">
              Verified by {m.verifiedBy}, {m.period}
            </p>
          </div>
        ))}
      </dl>
    </Section>
  );
}
