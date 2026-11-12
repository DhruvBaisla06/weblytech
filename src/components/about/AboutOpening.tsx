import { Container } from "@/components/ui/layout";
import { Eyebrow } from "@/components/ui/section";
import { aboutOpening } from "@/content/about";
import { ParticleHeadline } from "./ParticleHeadline";

/** Section 01: cinematic opening. The h1 is real text; the particle field is an enhancement (see ParticleHeadline). */
export function AboutOpening() {
  return (
    <header className="relative isolate overflow-hidden bg-navy-950 pt-[calc(var(--header-h)+2.5rem)] pb-20 sm:pb-28">
      {/* Single electric practical, top centre, over a faint blueprint grid. */}
      <div aria-hidden className="blueprint-grid absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(60%_70%_at_50%_30%,#000,transparent)]" />
      <div aria-hidden className="absolute left-1/2 top-0 -z-10 h-96 w-3/4 -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(37,99,235,0.35),transparent)]" />
      <Container className="flex min-h-[calc(100svh-var(--header-h)-6rem)] flex-col items-center justify-center text-center">
        <Eyebrow className="justify-center">{aboutOpening.descriptor}</Eyebrow>
        <ParticleHeadline
          as="h1"
          id="about-title"
          lines={aboutOpening.headline}
          className="mx-auto mt-8 w-full max-w-6xl"
          headingClassName="text-[clamp(2.5rem,9vw,7.5rem)] leading-[1.06] tracking-tight"
        />
        <p className="text-lead-copy mt-8 max-w-xl text-cream-100/70">Webly Tech, founded in 2024.</p>
        <a
          href="#story"
          className="mt-12 inline-flex items-center gap-3 rounded-control px-3 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-cream-100/70 hover:text-white"
        >
          Our story
          <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.6}>
            <path d="M8 2v11M4 9l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </Container>
      {/* Soft fade into the story section. */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-b from-transparent to-navy-900" />
    </header>
  );
}
