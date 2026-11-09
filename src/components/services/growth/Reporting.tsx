import { reportingModel } from "@/content/services";
import { Reveal } from "@/components/motion/Reveal";

/** How Growth Lab reports: cadence, format and how attribution is presented. */
export function Reporting() {
  return (
    <Reveal className="grid gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 md:grid-cols-2 lg:grid-cols-4">
      {reportingModel.map((r) => (
        <article key={r.title} data-reveal className="bg-navy-950 p-6">
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-sky-300">{r.cadence}</p>
          <h3 className="mt-3 text-lg font-semibold text-white">{r.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-cream-100/70">{r.text}</p>
        </article>
      ))}
    </Reveal>
  );
}
