import type { ElementType, ReactNode } from "react";
import { Eyebrow } from "./section";

/* ------------------------------------------------------------------
   Container: the single horizontal rhythm for the site.
   ------------------------------------------------------------------ */
const widths = {
  default: "max-w-7xl",
  narrow: "max-w-208",
  wide: "max-w-384",
} as const;

export function Container({
  as: As = "div",
  size = "default",
  className = "",
  children,
}: {
  as?: ElementType;
  size?: keyof typeof widths;
  className?: string;
  children: ReactNode;
}) {
  return <As className={`mx-auto w-full px-4 sm:px-6 lg:px-10 ${widths[size]} ${className}`}>{children}</As>;
}

/* ------------------------------------------------------------------
   Section: vertical rhythm + surface tone. Tones map to the studio's
   lighting: base (house lights), deep (unlit), raised (lit surface),
   light (cream editorial).
   ------------------------------------------------------------------ */
const tones = {
  base: "bg-navy-900 text-cream-50",
  deep: "bg-navy-950 text-cream-50",
  raised: "bg-navy-850 text-cream-50",
  light: "bg-cream-100 text-navy-900",
} as const;

const spacing = {
  sm: "py-12 sm:py-16",
  md: "py-16 sm:py-24",
  lg: "py-20 sm:py-32",
} as const;

export function Section({
  id,
  tone = "base",
  space = "md",
  divided = false,
  labelledBy,
  label,
  className = "",
  containerClassName = "",
  container = true,
  children,
}: {
  id?: string;
  tone?: keyof typeof tones;
  space?: keyof typeof spacing;
  /** Hairline borders top and bottom, used between contrasting sections. */
  divided?: boolean;
  labelledBy?: string;
  label?: string;
  className?: string;
  containerClassName?: string;
  container?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      aria-label={label}
      className={`${tones[tone]} ${spacing[space]} ${divided ? "border-y border-white/10" : ""} scroll-mt-24 ${className}`}
    >
      {container ? <Container className={containerClassName}>{children}</Container> : children}
    </section>
  );
}

/* ------------------------------------------------------------------
   PageHeader: the opening block of every inner page. Clears the fixed
   header and sets the page's single h1.
   ------------------------------------------------------------------ */
export function PageHeader({
  id,
  eyebrow,
  title,
  intro,
  actions,
  children,
  className = "",
}: {
  id: string;
  eyebrow?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header className={`pt-[calc(var(--header-h)+3.5rem)] pb-14 sm:pt-[calc(var(--header-h)+5rem)] sm:pb-20 ${className}`}>
      <Container>
        {eyebrow && (
          <Eyebrow className="mb-5" as={typeof eyebrow === "string" ? "p" : "div"}>
            {eyebrow}
          </Eyebrow>
        )}
        <h1 id={id} className="heading-display max-w-[22ch] text-white">
          {title}
        </h1>
        {intro && <div className="text-lead-copy mt-7 max-w-2xl text-cream-100/70">{intro}</div>}
        {actions && <div className="mt-9 flex flex-wrap gap-3">{actions}</div>}
        {children}
      </Container>
    </header>
  );
}
