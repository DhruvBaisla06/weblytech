"use client";

import { useEffect, useRef } from "react";
import { usePreferences } from "@/lib/preferences";
import type { Line } from "./particle-engine";

/**
 * Headline drawn as a particle field on a 2D canvas (no WebGL, no extra dependency).
 *
 * Progressive enhancement: the real heading is always in the DOM and visible. Once the canvas is running it takes the
 * heading's place visually (`data-particles="on"` makes the heading text transparent but keeps it in layout and in the
 * accessibility tree), so there is no layout shift and screen readers, SEO and no-JS visitors get plain text.
 *
 * Performance: this component is only the markup and a trigger. The engine (`particle-engine.ts`) is a separate chunk
 * that is fetched when the block is near the viewport and the browser is idle, so it is not part of the initial
 * JavaScript and the closing headline does no work until the visitor approaches it. Reduced motion renders plain text.
 */
export function ParticleHeadline({
  lines,
  as: As = "h2",
  id,
  className = "",
  headingClassName = "",
}: {
  lines: Line[];
  as?: "h1" | "h2";
  id?: string;
  className?: string;
  headingClassName?: string;
}) {
  const { reducedMotion } = usePreferences();
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const key = JSON.stringify(lines);

  useEffect(() => {
    const hostEl = host.current;
    const canvasEl = canvas.current;
    const headingEl = heading.current;
    if (!hostEl || !canvasEl || !headingEl || reducedMotion) return;
    const spec = JSON.parse(key) as Line[];

    let cancelled = false;
    let stop: (() => void) | undefined;
    // Safari has no requestIdleCallback, so both are optional here.
    const win = window as Window & { requestIdleCallback?: Window["requestIdleCallback"]; cancelIdleCallback?: Window["cancelIdleCallback"] };
    let idleHandle = 0;
    const idle = (fn: () => void) => {
      if (win.requestIdleCallback) idleHandle = win.requestIdleCallback(fn, { timeout: 1200 });
      else idleHandle = window.setTimeout(fn, 250);
    };
    const start = () =>
      void import("./particle-engine").then((m) => {
        if (cancelled) return;
        stop = m.runParticles({ host: hostEl, canvas: canvasEl, heading: headingEl, lines: spec });
      });

    // Begin only when the block is near the viewport (the closing headline waits for the visitor).
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        idle(start);
      },
      { rootMargin: "300px 0px" },
    );
    io.observe(hostEl);

    return () => {
      cancelled = true;
      io.disconnect();
      if (win.cancelIdleCallback) win.cancelIdleCallback(idleHandle);
      else window.clearTimeout(idleHandle);
      stop?.();
    };
  }, [key, reducedMotion]);

  return (
    <div ref={host} className={`particle-host relative ${className}`}>
      <As ref={heading} id={id} className={`particle-heading font-display font-semibold text-white ${headingClassName}`}>
        {lines.map((l, i) => (
          <span key={l.text} className={`block ${l.accent ? "text-electric-400" : ""}`}>
            {l.text}
            {i < lines.length - 1 ? " " : ""}
          </span>
        ))}
      </As>
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
