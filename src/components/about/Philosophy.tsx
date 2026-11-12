import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section";
import { processSteps, values } from "@/content/about";

/** Section 06: values, then the approved six-step process with a rule that draws in on reveal (CSS only). */
export function Philosophy() {
  return (
    <Section tone="base" space="lg" labelledBy="philosophy-title">
      <SectionHeading id="philosophy-title" eyebrow="Our philosophy" title="What we hold to." />
      <Reveal className="mt-14 grid gap-px overflow-hidden border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
        {values.map((v, i) => (
          <p key={v} data-reveal className="bg-navy-900 p-6 sm:p-8">
            <span className="block font-mono text-xs text-electric-300">{String(i + 1).padStart(2, "0")}</span>
            <span className="mt-3 block font-display text-xl text-white">{v}</span>
          </p>
        ))}
        {/* Fills the grid's last cell so the hairline grid has no empty grey gap. */}
        <span aria-hidden className="hidden bg-navy-900 sm:block lg:hidden" />
        <span aria-hidden className="hidden bg-navy-900 lg:block" />
      </Reveal>

      <div className="mt-28">
        <h3 className="eyebrow text-cream-100/60">How a project moves</h3>
        <Reveal className="relative mt-12">
          <span aria-hidden className="process-line absolute left-[0.45rem] top-2 h-[calc(100%-1rem)] w-px bg-electric-400/60 lg:left-0 lg:top-[0.45rem] lg:h-px lg:w-full" />
          <ol className="grid gap-10 lg:grid-cols-6 lg:gap-6">
            {processSteps.map((s, i) => (
              <li key={s.id} data-reveal className="relative pl-9 lg:pl-0 lg:pt-10">
                <span aria-hidden className="absolute left-0 top-1.5 h-3 w-3 rounded-full bg-electric-400 shadow-[0_0_16px_3px_rgba(91,140,246,0.55)] lg:top-0" />
                <p className="font-mono text-xs text-electric-300">{String(i + 1).padStart(2, "0")}</p>
                <h4 className="mt-1 font-display text-2xl uppercase tracking-wide text-white">{s.label}</h4>
                <p className="mt-2 text-sm leading-relaxed text-cream-100/70">{s.text}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </Section>
  );
}
