import type { ReactNode } from "react";

/**
 * Small uppercase label that introduces a heading. A rule line gives it a fixed anchor.
 * Renders a <p> for text; pass as="div" when the content is block-level (e.g. a
 * breadcrumb <nav>): a <nav> inside a <p> is invalid HTML and breaks hydration.
 */
export function Eyebrow({
  children,
  className = "",
  tone = "blue",
  as: As = "p",
}: {
  children: ReactNode;
  className?: string;
  tone?: "blue" | "muted" | "warm";
  as?: "p" | "div";
}) {
  const color = { blue: "text-electric-300", muted: "text-cream-100/50", warm: "text-[#845619]" }[tone];
  return (
    <As className={`eyebrow flex items-center gap-3 ${color} ${className}`}>
      <span aria-hidden className="h-px w-6 bg-current opacity-60" />
      {children}
    </As>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  intro,
  align = "left",
  className = "",
  as: As = "h2",
  id,
  tone = "dark",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  intro?: ReactNode;
  align?: "left" | "center";
  className?: string;
  as?: "h1" | "h2";
  id?: string;
  tone?: "dark" | "light";
}) {
  return (
    <div className={`${align === "center" ? "mx-auto text-center" : ""} max-w-3xl ${className}`}>
      {eyebrow && (
        <Eyebrow className={`mb-5 ${align === "center" ? "justify-center" : ""}`} tone={tone === "light" ? "warm" : "blue"}>
          {eyebrow}
        </Eyebrow>
      )}
      <As id={id} className={`heading-headline ${tone === "light" ? "text-navy-900" : "text-white"}`}>
        {title}
      </As>
      {intro && <p className={`text-lead-copy mt-5 ${tone === "light" ? "text-navy-900/70" : "text-cream-100/70"}`}>{intro}</p>}
    </div>
  );
}

/** Small label used on placeholder content and illustrative data. */
export function Badge({ children, tone = "amber" }: { children: ReactNode; tone?: "amber" | "amberOnLight" | "blue" | "neutral" }) {
  const tones = {
    amber: "bg-signal-amber/15 text-signal-amber",
    amberOnLight: "bg-[#8a5a24]/12 text-[#7a4c18]",
    blue: "bg-electric-500/15 text-electric-300",
    neutral: "bg-cream-50/10 text-cream-100/80",
  };
  return (
    <span className={`inline-flex items-center rounded-control px-2 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] ${tones[tone]}`}>
      {children}
    </span>
  );
}
