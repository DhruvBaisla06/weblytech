"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePreferences } from "@/lib/preferences";

/**
 * Scroll reveal for children marked with `data-reveal`, using
 * IntersectionObserver + CSS transitions (see globals.css). Deliberately not
 * GSAP: this runs on every page, and keeping GSAP to the homepage's cinematic
 * sequences saves ~110 KB of JavaScript on content pages.
 *
 * Content is fully visible in server HTML, without JavaScript and under
 * reduced motion. Only transform/opacity animate, so there is no layout shift.
 */
export function Reveal({ children, className = "", stagger = 0.08 }: { children: ReactNode; className?: string; stagger?: number }) {
  const root = useRef<HTMLDivElement>(null);
  const { reducedMotion } = usePreferences();

  useEffect(() => {
    const el = root.current;
    if (!el || reducedMotion || typeof IntersectionObserver === "undefined") return;
    el.querySelectorAll<HTMLElement>("[data-reveal]").forEach((item, i) => item.style.setProperty("--reveal-delay", `${i * stagger}s`));
    el.dataset.revealState = "pending";
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.revealState = "in";
        io.disconnect();
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.revealState;
    };
  }, [reducedMotion, stagger]);

  return (
    <div ref={root} className={className}>
      {children}
    </div>
  );
}
