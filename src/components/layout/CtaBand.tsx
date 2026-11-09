import { Arrow, LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";

/**
 * Closing conversion block. Lit from the top-left by a single electric
 * "practical"; the grain keeps the gradient from banding.
 */
export function CtaBand({
  title = "Have something worth building?",
  text = "Tell us what you are planning. We will reply with honest questions, a recommended approach and a realistic scope.",
  cta = "Start a project",
  href = "/contact",
}: {
  title?: string;
  text?: string;
  cta?: string;
  href?: string;
}) {
  return (
    <section aria-labelledby="cta-band-title" className="py-20 sm:py-24">
      <Container>
        <div className="grain relative overflow-hidden rounded-panel border border-white/10 bg-[radial-gradient(70%_120%_at_0%_0%,rgba(37,99,235,0.32),transparent_60%),linear-gradient(135deg,#0e1426,#060a15)] px-6 py-14 sm:px-14 sm:py-20">
          <span aria-hidden className="absolute left-0 top-0 h-px w-1/2 bg-linear-to-r from-electric-400 to-transparent" />
          <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              <h2 id="cta-band-title" className="heading-display max-w-[18ch] text-white">
                {title}
              </h2>
              <p className="text-lead-copy mt-6 max-w-xl text-cream-100/70">{text}</p>
            </div>
            <div className="lg:justify-self-end">
              <LinkButton href={href} size="lg">
                {cta} <Arrow />
              </LinkButton>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
