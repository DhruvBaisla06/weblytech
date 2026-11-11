import { close } from "@/content/home";
import { Arrow, LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";

/** Homepage closing invitation. Links to the existing /contact enquiry flow; collects nothing itself. */
export function EnquiryClose() {
  return (
    <section aria-labelledby="close-title" className="bg-navy-900 py-20 sm:py-28">
      <Container>
        <div className="grain relative overflow-hidden rounded-panel border border-white/10 bg-[radial-gradient(70%_120%_at_0%_0%,rgba(37,99,235,0.34),transparent_60%),linear-gradient(135deg,#0e1426,#060a15)] px-6 py-16 sm:px-14 sm:py-24">
          <span aria-hidden className="absolute left-0 top-0 h-px w-1/2 bg-linear-to-r from-electric-400 to-transparent" />
          <div className="max-w-3xl">
            <h2 id="close-title" className="heading-display text-white">
              {close.title}
            </h2>
            <p className="text-lead-copy mt-6 max-w-xl text-cream-100/70">{close.text}</p>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              <LinkButton href="/contact" size="lg">
                {close.cta} <Arrow />
              </LinkButton>
              <p className="text-sm text-cream-100/55">{close.note}</p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
