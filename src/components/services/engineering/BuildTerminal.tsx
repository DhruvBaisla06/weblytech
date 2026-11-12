"use client";

import { useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/lib/preferences";

type Line = { text: string; tone?: "cmd" | "ok" | "dim" | "info" | "warn"; delay: number };

/**
 * Staged pipeline for a sample project. Numbers (test counts, sizes,
 * timings) are illustrative output from a demo project, not client data.
 */
const SCRIPT: Line[] = [
  { text: "$ npm run check", tone: "cmd", delay: 0 },
  { text: "› installing dependencies (lockfile frozen)", tone: "dim", delay: 500 },
  { text: "✓ typecheck   strict mode, 0 errors", tone: "ok", delay: 900 },
  { text: "✓ lint        0 problems", tone: "ok", delay: 650 },
  { text: "› running unit tests…", tone: "dim", delay: 400 },
  { text: "✓ tests       96 passed · 0 failed", tone: "ok", delay: 1100 },
  { text: "› building production bundle…", tone: "dim", delay: 400 },
  { text: "  ○ /            static", tone: "info", delay: 700 },
  { text: "  ○ /products    static", tone: "info", delay: 120 },
  { text: "  ƒ /api/orders  server", tone: "info", delay: 120 },
  { text: "✓ build       compiled successfully", tone: "ok", delay: 500 },
  { text: "✓ a11y        0 violations (axe, 14 pages)", tone: "ok", delay: 800 },
  { text: "✓ e2e         checkout flow passed", tone: "ok", delay: 900 },
  { text: "› deploying preview…", tone: "dim", delay: 400 },
  { text: "✓ preview     https://preview.example.dev/pr-128", tone: "ok", delay: 1000 },
];

const toneClass: Record<NonNullable<Line["tone"]>, string> = {
  cmd: "text-white",
  ok: "text-signal-green",
  dim: "text-cream-100/55",
  info: "text-electric-300",
  warn: "text-signal-amber",
};

/** Terminal that streams staged build and test events when it scrolls into view. */
export function BuildTerminal({ compact = false }: { compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4, once: true });
  const { reducedMotion } = usePreferences();
  const [shown, setShown] = useState(0);
  const [run, setRun] = useState(0);

  const visible = reducedMotion ? SCRIPT.length : shown;
  const done = visible >= SCRIPT.length;

  useEffect(() => {
    if (!inView || reducedMotion) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let at = 300;
    SCRIPT.forEach((line, i) => {
      at += line.delay;
      timers.push(setTimeout(() => setShown(i + 1), at));
    });
    return () => timers.forEach(clearTimeout);
  }, [inView, reducedMotion, run]);

  return (
    <div ref={ref} className="overflow-hidden rounded-card border border-electric-400/25 bg-[#070c18] shadow-panel">
      <div className="flex items-center justify-between border-b border-white/10 bg-[#0b1220] px-3 py-2">
        <div className="flex items-center gap-1.5" aria-hidden>
          {["#ef4444", "#f5b544", "#34d399"].map((c) => (
            <span key={c} className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />
          ))}
        </div>
        <p className="font-mono text-[0.68rem] text-cream-100/50">sample-store · ci</p>
        <button
          type="button"
          onClick={() => {
            setShown(0);
            setRun((r) => r + 1);
          }}
          disabled={!done}
          className="-my-3.5 px-1 py-3.5 font-mono text-[0.68rem] text-electric-300 hover:text-white disabled:opacity-30"
        >
          ↻ Re-run
        </button>
      </div>
      <div
        role="log"
        aria-live="off"
        aria-label="Sample build pipeline output"
        tabIndex={0}
        className={`overflow-x-auto overflow-y-hidden p-4 font-mono leading-6 ${compact ? "h-75 text-[0.72rem]" : "h-95 text-[0.78rem]"}`}
      >
        {SCRIPT.slice(0, visible).map((l, i) => (
          <p key={i} className={`whitespace-pre ${toneClass[l.tone ?? "dim"]}`}>
            {l.text}
          </p>
        ))}
        {!done && <span className="animate-blink inline-block h-4 w-2 translate-y-0.5 bg-electric-400" aria-hidden />}
      </div>
      <div className="flex items-center justify-between border-t border-white/10 px-4 py-2 font-mono text-[0.65rem]">
        <span className={done ? "text-signal-green" : "text-cream-100/50"}>{done ? "● pipeline passed" : "● running"}</span>
        <span className="text-cream-100/55">illustrative sample output</span>
      </div>
      <p className="sr-only" aria-live="polite">
        {done ? "Sample pipeline finished: type check, lint, tests, build, accessibility and end-to-end checks passed; preview deployed." : ""}
      </p>
    </div>
  );
}
