import Link from "next/link";
import { Arrow, LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { departments } from "@/content/departments";

/**
 * The not-found message, without any page chrome (no header, footer or main). Used by the root not-found page, which
 * brings its own chrome, and by app/(site)/not-found.tsx, which renders inside the site layout. Keeping the chrome out of
 * this component is what prevents a second header, footer and main landmark when a 404 is streamed into a page.
 */
export function NotFoundContent() {
  return (
    <section aria-labelledby="nf-title" className="grid min-h-[80svh] place-items-center pt-(--header-h)">
      <Container size="narrow" className="text-center">
        <p className="font-mono text-xs tracking-[0.2em] text-electric-300">404 · NO SIGNAL</p>
        <h1 id="nf-title" className="heading-display mt-5 text-white">
          This frame is empty.
        </h1>
        <p className="text-lead-copy mx-auto mt-5 max-w-md text-cream-100/65">
          The page you are looking for has moved or never existed.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <LinkButton href="/">
            Back to the studio <Arrow />
          </LinkButton>
          <LinkButton href="/contact" variant="secondary">
            Start a project
          </LinkButton>
        </div>
        <nav aria-label="Departments" className="mt-14 border-t border-white/10 pt-8">
          <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm">
            {departments.map((d) => (
              <li key={d.id}>
                <Link href={d.href} className="text-cream-100/70 hover:text-white">
                  <span className="mr-2 font-mono text-xs text-electric-300">{d.index}</span>
                  {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </section>
  );
}
