import { howWeWork } from "@/content/home";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/layout";
import { Eyebrow } from "@/components/ui/section";

/** Understand → Plan → Create → Improve, on a ruled timeline. Static, server-rendered. */
export function HowWeWork() {
  return (
    <section aria-labelledby="process-title" className="bg-navy-950 py-20 sm:py-32">
      <Container>
        <Reveal>
          <div data-reveal className="max-w-3xl">
            <Eyebrow className="mb-5">{howWeWork.eyebrow}</Eyebrow>
            <h2 id="process-title" className="heading-headline text-white">
              {howWeWork.title}
            </h2>
          </div>
          <ol className="mt-14 grid gap-10 sm:mt-20 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {howWeWork.steps.map((s, i) => (
              <li key={s.verb} data-reveal className="relative border-t border-white/15 pt-6">
                <span aria-hidden className="absolute -top-px left-0 h-px w-12 bg-electric-400 shadow-[0_0_12px_2px_rgba(91,140,246,0.6)]" />
                <p className="font-mono text-xs tracking-[0.14em] text-electric-300">0{i + 1}</p>
                <h3 className="font-display mt-4 text-[1.9rem] leading-tight text-white">{s.verb}</h3>
                <p className="mt-3 text-sm leading-relaxed text-cream-100/70">{s.text}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </Container>
    </section>
  );
}
