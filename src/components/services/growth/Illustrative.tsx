/** Mandatory label for any simulated metric or dashboard. */
export function Illustrative({ children = "Illustrative data" }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-signal-amber/15 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-signal-amber">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-signal-amber" />
      {children}
    </span>
  );
}

/** Deterministic pseudo-random generator so charts are stable between renders. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
