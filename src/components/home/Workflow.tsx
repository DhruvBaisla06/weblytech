"use client";

import { useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { departments } from "@/content/departments";
import { usePreferences } from "@/lib/preferences";
import { getGsap } from "@/components/motion/gsap";
import { Eyebrow } from "@/components/ui/section";

const steps = [
  {
    verb: "Build",
    text: "Engineering ships the product, the landing pages and the tracking foundation every later decision depends on.",
  },
  {
    verb: "Tell",
    text: "Content Studio turns the product into stories, shoots and creative built for each platform's format and audience.",
  },
  {
    verb: "Grow",
    text: "Growth Lab puts that creative in front of the right people, measures what converts and feeds it back.",
  },
];

/**
 * Visual workflow connecting the three departments. The connecting line
 * draws as the visitor scrolls; insights loop back to the start.
 */
export function Workflow() {
  const root = useRef<HTMLElement>(null);
  const { reducedMotion } = usePreferences();

  useLayoutEffect(() => {
    if (reducedMotion || !root.current) return;
    const { gsap } = getGsap();
    const ctx = gsap.context(() => {
      const path = root.current!.querySelector<SVGPathElement>("[data-flow]");
      const loop = root.current!.querySelector<SVGPathElement>("[data-loop]");
      if (path) {
        const len = path.getTotalLength();
        gsap.fromTo(
          path,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top 70%", end: "center 45%", scrub: 0.6 } },
        );
      }
      if (loop) {
        const len = loop.getTotalLength();
        gsap.fromTo(
          loop,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "center 55%", end: "bottom 60%", scrub: 0.6 } },
        );
      }
      gsap.fromTo(
        "[data-step]",
        { autoAlpha: 0.25 },
        { autoAlpha: 1, stagger: 0.3, scrollTrigger: { trigger: root.current, start: "top 70%", end: "center 45%", scrub: true } },
      );
    }, root);
    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section ref={root} aria-labelledby="workflow-title" className="relative overflow-hidden py-24 sm:py-32">
      <div className="container-studio">
        <Eyebrow>One production line</Eyebrow>
        <h2 id="workflow-title" className="heading-headline mt-5 max-w-3xl text-white">
          Engineering, content and growth, built to hand off without friction.
        </h2>

        <div className="relative mt-16">
          <svg aria-hidden viewBox="0 0 1200 140" preserveAspectRatio="none" className="absolute left-0 top-6 hidden h-35 w-full md:block">
            <path d="M120 40 C 300 40, 420 40, 600 40 S 900 40, 1080 40" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
            <path data-flow d="M120 40 C 300 40, 420 40, 600 40 S 900 40, 1080 40" fill="none" stroke="#5b8cf6" strokeWidth="2" />
            <path data-loop d="M1080 40 C 1160 40, 1160 128, 1000 128 L 200 128 C 40 128, 40 40, 120 40" fill="none" stroke="#f4c98a" strokeWidth="1.5" strokeDasharray="4 6" opacity="0.7" />
          </svg>
          <ol className="relative grid gap-10 md:grid-cols-3 md:gap-8">
            {departments.map((d, i) => (
              <li key={d.id} data-step className="md:text-center">
                <span className="relative z-10 grid h-20 w-20 place-items-center rounded-full border border-white/15 bg-navy-850 font-display text-2xl text-white md:mx-auto">
                  {steps[i].verb}
                </span>
                <p className="mt-6 font-mono text-xs tracking-[0.14em] text-electric-300">
                  {d.index} · {d.name.toUpperCase()}
                </p>
                <p className="mx-auto mt-3 max-w-xs text-sm leading-relaxed text-cream-100/70">{steps[i].text}</p>
                <Link href={d.href} className="mt-4 inline-block text-xs font-semibold uppercase tracking-[0.16em] text-white underline-offset-4 hover:underline">
                  Visit {d.shortName}
                </Link>
              </li>
            ))}
          </ol>
          <p className="mt-14 text-center text-sm text-cream-100/50 md:mt-20">
            <span className="text-[#f4c98a]">Feedback loop:</span> campaign insights inform the next release and the next shoot.
          </p>
        </div>
      </div>
    </section>
  );
}
