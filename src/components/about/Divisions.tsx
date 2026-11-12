import Link from "next/link";
import { Reveal } from "@/components/motion/Reveal";
import { Container } from "@/components/ui/layout";
import { Eyebrow } from "@/components/ui/section";
import { Illustrative } from "@/components/services/growth/Illustrative";
import { DepartmentArt } from "@/components/studio/DepartmentArt";
import { divisions, type DivisionStory } from "@/content/about";
import { departmentById } from "@/content/departments";

function Visual({ id }: { id: DivisionStory["id"] }) {
  return (
    <div className="relative overflow-hidden border border-white/10">
      <DepartmentArt id={id} cover className="aspect-4/3 w-full" />
    </div>
  );
}

function Explore({ id, tone }: { id: DivisionStory["id"]; tone: string }) {
  const d = departmentById(id);
  return (
    <Link
      href={d.href}
      className={`mt-10 inline-flex items-center gap-2 rounded-control text-[0.72rem] font-semibold uppercase tracking-[0.18em] hover:underline hover:underline-offset-8 ${tone}`}
    >
      Explore {d.name}
      <span aria-hidden>→</span>
    </Link>
  );
}

/** Section 05: three divisions, each with its own visual identity. Services and stack come from content/about.ts. */
export function Divisions() {
  const [eng, content, growth] = divisions;
  const engD = departmentById("engineering");
  const contentD = departmentById("content");
  const growthD = departmentById("growth");
  return (
    <section aria-labelledby="divisions-title" className="bg-navy-900">
      <Container className="pt-20 sm:pt-32">
        <Eyebrow className="mb-5">Three divisions</Eyebrow>
        <h2 id="divisions-title" className="heading-headline max-w-3xl text-white">
          Three divisions. One plan.
        </h2>
      </Container>

      {/* 01 Digital Engineering: blueprint grid, code-lit blue, monospaced precision. */}
      <div className="mt-16 border-y border-white/10 bg-navy-950">
        <div className="blueprint-grid [mask-image:none]">
          <Container className="grid gap-12 py-20 lg:grid-cols-2 lg:gap-20 sm:py-28">
            <Reveal className="lg:order-2">
              <div data-reveal>
                <Visual id="engineering" />
              </div>
              {eng.stack && (
                <div data-reveal className="mt-8">
                  <p className="eyebrow text-cream-100/60">Core technology stack</p>
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-white/10 pt-4 font-mono text-sm text-electric-300">
                    {eng.stack.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
            </Reveal>
            <Reveal>
              <p data-reveal className="font-mono text-xs" style={{ color: engD.accent }}>
                {engD.index} / {eng.kicker}
              </p>
              <h3 data-reveal className="heading-headline mt-3 text-white">
                {engD.name}
              </h3>
              <ul data-reveal className="mt-8 divide-y divide-white/10 border-y border-white/10">
                {eng.services.map((s, i) => (
                  <li key={s} className="flex gap-4 py-3 text-cream-100/80">
                    <span className="w-6 font-mono text-xs text-electric-300">{String(i + 1).padStart(2, "0")}</span>
                    {s}
                  </li>
                ))}
              </ul>
              <div data-reveal>
                <Explore id="engineering" tone="text-electric-300" />
              </div>
            </Reveal>
          </Container>
        </div>
      </div>

      {/* 02 Content Studio: warm key light, editorial type, services read as a running line of work. */}
      <div className="relative overflow-hidden border-b border-white/10 bg-[radial-gradient(60%_80%_at_15%_20%,rgba(244,201,138,0.16),transparent),linear-gradient(135deg,#17120c,#0a0907)]">
        <Container className="grid gap-12 py-20 lg:grid-cols-2 lg:gap-20 sm:py-28">
          <Reveal>
            <div data-reveal>
              <Visual id="content" />
            </div>
          </Reveal>
          <Reveal>
            <p data-reveal className="font-mono text-xs" style={{ color: contentD.accent }}>
              {contentD.index} / {content.kicker}
            </p>
            <h3 data-reveal className="heading-headline mt-3 text-cream-50">
              {contentD.name}
            </h3>
            <ul data-reveal className="mt-8 font-display text-2xl leading-snug text-cream-100/90 sm:text-3xl">
              {content.services.map((s) => (
                <li key={s} className="inline after:mx-3 after:text-[#f4c98a] after:content-['/'] last:after:content-none">
                  {s}
                </li>
              ))}
            </ul>
            <div data-reveal>
              <Explore id="content" tone="text-[#f4c98a]" />
            </div>
          </Reveal>
        </Container>
      </div>

      {/* 03 Growth Lab: cool rings lit from one point, steps read as a rising sequence. */}
      <div className="rings-backdrop relative overflow-hidden bg-[linear-gradient(160deg,#07121c,#060a15)]">
        <Container className="grid gap-12 py-20 lg:grid-cols-2 lg:gap-20 sm:py-28">
          <Reveal className="lg:order-2">
            <div data-reveal>
              <Visual id="growth" />
            </div>
            <p data-reveal className="mt-3">
              <Illustrative>Illustrative artwork</Illustrative>
            </p>
            {growth.note && (
              <p data-reveal className="mt-6 border-l-2 pl-4 text-sm text-cream-100/70" style={{ borderColor: growthD.accent }}>
                {growth.note}
              </p>
            )}
          </Reveal>
          <Reveal>
            <p data-reveal className="font-mono text-xs" style={{ color: growthD.accent }}>
              {growthD.index} / {growth.kicker}
            </p>
            <h3 data-reveal className="heading-headline mt-3 text-white">
              {growthD.name}
            </h3>
            <ol data-reveal className="mt-8 space-y-0 border-l border-[#7dd3fc]/40">
              {growth.services.map((s) => (
                <li key={s} className="relative py-2.5 pl-8 text-cream-100/85">
                  <span aria-hidden className="absolute -left-[5px] top-[1.2rem] h-2.5 w-2.5 rounded-full bg-[#7dd3fc]" />
                  {s}
                </li>
              ))}
            </ol>
            <div data-reveal>
              <Explore id="growth" tone="text-[#7dd3fc]" />
            </div>
          </Reveal>
        </Container>
      </div>
    </section>
  );
}
