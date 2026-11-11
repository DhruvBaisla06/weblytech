import Link from "next/link";
import { departmentById } from "@/content/departments";
import { showcase } from "@/content/home";
import { Reveal } from "@/components/motion/Reveal";
import { Arrow } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { Eyebrow } from "@/components/ui/section";
import { ConceptScene } from "./ConceptScene";

/** Per-department identity: light colour for the rule and glow, plus the chapter wash. */
const identity = {
  engineering: { rule: "bg-[#5b8cf6]", text: "text-[#8fb0fa]", wash: "from-[#2563eb]/12" },
  content: { rule: "bg-[#f4c98a]", text: "text-[#f4c98a]", wash: "from-[#f4c98a]/10" },
  growth: { rule: "bg-[#7dd3fc]", text: "text-[#7dd3fc]", wash: "from-[#7dd3fc]/10" },
} as const;

/**
 * Three full-width department chapters. Each has its own light, a large concept visual and its own link;
 * chapters alternate sides on desktop and stack (image first) on mobile.
 */
export function DepartmentShowcase() {
  return (
    <section aria-labelledby="showcase-title" className="overflow-x-clip bg-navy-950 py-20 sm:py-32">
      <Container>
        <Reveal>
          <div data-reveal className="max-w-3xl">
            <Eyebrow className="mb-5">Inside the studio</Eyebrow>
            <h2 id="showcase-title" className="heading-headline text-white">
              Three departments, each with its own craft, light and pace.
            </h2>
            <p className="text-lead-copy mt-5 text-cream-100/70">
              Engineers, filmmakers and growth specialists work in different rooms, then meet on one brief.
            </p>
          </div>
        </Reveal>

        <ol className="mt-16 space-y-20 sm:mt-24 sm:space-y-32">
          {showcase.map((entry, i) => {
            const d = departmentById(entry.id);
            const id = identity[entry.id];
            const flip = i % 2 === 1;
            return (
              <li key={entry.id}>
                <Reveal>
                  <article
                    aria-labelledby={`dept-${entry.id}`}
                    className={`relative grid items-center gap-8 lg:grid-cols-12 lg:gap-14`}
                  >
                    <span aria-hidden className={`pointer-events-none absolute -inset-x-6 -inset-y-10 -z-10 bg-linear-to-br ${id.wash} to-transparent opacity-80`} />
                    <div data-reveal className={`lg:col-span-7 ${flip ? "lg:order-2" : ""}`}>
                      <ConceptScene
                        id={entry.id}
                        image={entry.image}
                        alt={entry.alt}
                        caption={entry.caption}
                        className="aspect-4/3 w-full sm:aspect-16/10"
                      />
                    </div>
                    <div data-reveal className={`lg:col-span-5 ${flip ? "lg:order-1" : ""}`}>
                      <p className={`font-mono text-xs tracking-[0.16em] ${id.text}`}>
                        {d.index} · {entry.setting.toUpperCase()}
                      </p>
                      <h3 id={`dept-${entry.id}`} className="font-display mt-4 text-[clamp(1.9rem,3.6vw,2.9rem)] leading-[1.08] text-white">
                        {d.name}
                      </h3>
                      <p className="mt-4 text-xl leading-snug text-cream-50">{entry.headline}</p>
                      <p className="mt-4 text-[0.95rem] leading-relaxed text-cream-100/70">{entry.body}</p>
                      <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-6 text-sm text-cream-100/85">
                        {entry.points.map((p) => (
                          <li key={p} className="flex items-center gap-3">
                            <span aria-hidden className={`h-px w-4 ${id.rule}`} />
                            {p}
                          </li>
                        ))}
                      </ul>
                      <Link
                        href={d.href}
                        className="tap-link mt-8 inline-flex items-center gap-2 text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-white hover:text-electric-300"
                      >
                        Explore {d.name} <Arrow />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}
