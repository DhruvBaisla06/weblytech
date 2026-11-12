import { Arrow, LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { aboutClosing, aboutOpening } from "@/content/about";
import { ParticleHeadline } from "./ParticleHeadline";

/** Section 07: cinematic closing. Same particle motif as the opening, electric accent light, CTA to /contact. */
export function AboutClosing() {
  return (
    <section aria-labelledby="closing-title" className="relative isolate overflow-hidden bg-navy-950 py-24 text-center sm:py-36">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-px bg-linear-to-r from-transparent via-electric-400 to-transparent" />
      <div aria-hidden className="absolute bottom-0 left-1/2 -z-10 h-80 w-4/5 -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(37,99,235,0.38),transparent)]" />
      <Container>
        <ParticleHeadline
          id="closing-title"
          lines={aboutOpening.headline}
          className="mx-auto w-full max-w-5xl"
          headingClassName="text-[clamp(2.25rem,7.5vw,6rem)] leading-[1.06] tracking-tight"
        />
        <div className="mt-12">
          <LinkButton href={aboutClosing.href} size="lg" className="h-auto! max-w-full whitespace-normal! py-4 text-center leading-snug">
            {aboutClosing.cta} <Arrow />
          </LinkButton>
        </div>
      </Container>
    </section>
  );
}
