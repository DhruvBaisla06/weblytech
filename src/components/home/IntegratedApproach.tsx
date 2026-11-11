import { approach } from "@/content/home";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/layout";
import { Eyebrow } from "@/components/ui/section";

/**
 * Three ruled panels joined by a single hand-off line (horizontal on desktop, vertical on mobile), each saying what it
 * passes to the next. Static: no JavaScript, no oval diagram. A return line under the row carries the feedback loop.
 */
export function IntegratedApproach() {
  return (
    <section aria-labelledby="approach-title" className="border-y border-white/10 bg-navy-900 py-20 sm:py-32">
      <Container>
        <Reveal>
          <div data-reveal className="max-w-3xl">
            <Eyebrow className="mb-5">{approach.eyebrow}</Eyebrow>
            <h2 id="approach-title" className="heading-headline text-white">
              {approach.title}
            </h2>
            <p className="text-lead-copy mt-5 text-cream-100/70">{approach.intro}</p>
          </div>

          <ol className="relative mt-14 grid gap-px overflow-hidden rounded-card border border-white/10 bg-white/10 sm:mt-20 lg:grid-cols-3">
            {approach.steps.map((s, i) => (
              <li key={s.index} data-reveal className="relative flex flex-col bg-navy-850 p-7 sm:p-9">
                <span className="font-display text-6xl leading-none text-white/10" aria-hidden>
                  {s.index}
                </span>
                <p className="mt-6 font-mono text-xs tracking-[0.14em] text-electric-300">{s.dept.toUpperCase()}</p>
                <h3 className="mt-3 text-xl font-semibold leading-snug text-white">{s.verb}</h3>
                <p className="mt-3 text-sm leading-relaxed text-cream-100/70">{s.text}</p>
                <p className="mt-auto border-t border-white/10 pt-5 text-sm text-cream-50/90 lg:mt-8">
                  <span aria-hidden className="mr-2 text-electric-400">
                    {i < 2 ? "→" : "↺"}
                  </span>
                  {s.gives}
                </p>
              </li>
            ))}
          </ol>
          <p data-reveal className="mt-8 max-w-2xl text-sm text-cream-100/55">
            {approach.loop}
          </p>
        </Reveal>
      </Container>
    </section>
  );
}
