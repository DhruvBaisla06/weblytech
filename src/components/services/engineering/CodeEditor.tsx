"use client";

import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/lib/preferences";

type Tok = [string, string];
const C = { kw: "#c792ea", fn: "#82aaff", st: "#c3e88d", nm: "#f78c6c", tg: "#f07178", at: "#ffcb6b", cm: "#637199", tx: "#d6deeb" } as const;
const t = (k: keyof typeof C, s: string): Tok => [k, s];

const lines: Tok[][] = [
  [t("kw", "export function "), t("fn", "BookingCard"), t("tx", "({ slot }: Props) {")],
  [t("tx", "  "), t("kw", "const "), t("tx", "[booked, setBooked] = "), t("fn", "useState"), t("tx", "("), t("kw", "false"), t("tx", ")")],
  [t("cm", "  // optimistic update, rolled back if the API fails")],
  [t("tx", "  "), t("kw", "const "), t("fn", "book "), t("tx", "= "), t("kw", "async "), t("tx", "() => {")],
  [t("tx", "    "), t("fn", "setBooked"), t("tx", "("), t("kw", "true"), t("tx", ")")],
  [t("tx", "    "), t("kw", "await "), t("fn", "api"), t("tx", "."), t("fn", "reserve"), t("tx", "(slot.id)."), t("fn", "catch"), t("tx", "(() => "), t("fn", "setBooked"), t("tx", "("), t("kw", "false"), t("tx", "))")],
  [t("tx", "  }")],
  [t("tx", "  "), t("kw", "return "), t("tx", "(")],
  [t("tx", "    <"), t("tg", "article "), t("at", "className"), t("tx", "="), t("st", "\"card\""), t("tx", ">")],
  [t("tx", "      <"), t("tg", "h3"), t("tx", ">{slot.label}</"), t("tg", "h3"), t("tx", ">")],
  [t("tx", "      <"), t("tg", "button "), t("at", "onClick"), t("tx", "={book} "), t("at", "disabled"), t("tx", "={booked}>")],
  [t("tx", "        {booked ? "), t("st", "\"Reserved\""), t("tx", " : "), t("st", "\"Book slot\""), t("tx", "}")],
  [t("tx", "      </"), t("tg", "button"), t("tx", ">")],
  [t("tx", "    </"), t("tg", "article"), t("tx", ">")],
  [t("tx", "  )")],
  [t("tx", "}")],
];
const totalChars = lines.reduce((n, l) => n + l.reduce((m, [, s]) => m + s.length, 0) + 1, 0);

type VisibleLine = { parts: Tok[]; caret: boolean; empty: boolean };

/** Pure: which characters of each line are visible after `shown` characters have been typed. */
function visibleLines(shown: number, done: boolean): VisibleLine[] {
  let budget = shown;
  return lines.map((line) => {
    if (budget <= 0) return { parts: [], caret: false, empty: true };
    const parts: Tok[] = [];
    for (const [k, s] of line) {
      if (budget <= 0) break;
      const piece = s.slice(0, budget);
      budget -= piece.length;
      parts.push([k, piece]);
    }
    budget -= 1;
    return { parts, caret: budget <= 0 && !done, empty: false };
  });
}

/**
 * Realistic editor: code types itself with syntax highlighting while a live
 * preview of the component it describes becomes interactive.
 */
export function CodeEditor() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35, once: true });
  const { reducedMotion } = usePreferences();
  const [typed, setTyped] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [booked, setBooked] = useState(false);

  // Start typing the first time the editor scrolls into view.
  const [started, setStarted] = useState(false);
  if (inView && !started) {
    setStarted(true);
    setPlaying(true);
  }

  const shown = reducedMotion ? totalChars : typed;
  const done = shown >= totalChars;

  useEffect(() => {
    if (!playing || reducedMotion || done) return;
    const id = setInterval(() => setTyped((n) => Math.min(n + 3, totalChars)), 28);
    return () => clearInterval(id);
  }, [playing, reducedMotion, done]);

  return (
    <div ref={ref} className="grid overflow-hidden rounded-lg border border-electric-400/25 bg-[#0b1220] lg:grid-cols-[1.5fr_1fr]">
      <div className="min-w-0 border-b border-white/10 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0e1628] px-3 py-2">
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="rounded bg-[#15203a] px-2.5 py-1 text-cream-50">BookingCard.tsx</span>
            <span className="hidden px-2 text-cream-100/55 sm:inline">api.ts</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setTyped(0);
              setBooked(false);
              setPlaying(true);
            }}
            className="tap-min rounded px-2 py-1 font-mono text-[0.7rem] text-electric-300 hover:bg-white/5"
          >
            ↻ Replay
          </button>
        </div>
        {/* Long lines scroll sideways on narrow screens, so keyboard users must be able to focus the scroller (tabIndex) and hear what it is. */}
        <pre role="region" tabIndex={0} className="overflow-x-auto p-4 font-mono text-[0.78rem] leading-6" aria-label="Example React component source code">
          <code>
            {visibleLines(shown, done).map((line, i) =>
              line.empty ? (
                <div key={i} className="h-6" aria-hidden />
              ) : (
                <div key={i} className="flex">
                  <span aria-hidden className="mr-4 inline-block w-5 select-none text-right text-[#3b4766]">
                    {i + 1}
                  </span>
                  <span className="whitespace-pre">
                    {line.parts.map(([k, piece], j) => (
                      <span key={j} style={{ color: C[k as keyof typeof C] }}>
                        {piece}
                      </span>
                    ))}
                    {line.caret && <span className="animate-blink ml-px inline-block h-4 w-1.75 translate-y-0.5 bg-electric-400" />}
                  </span>
                </div>
              ),
            )}
          </code>
        </pre>
        <div className="flex items-center gap-4 bg-electric-600 px-3 py-1 font-mono text-[0.68rem] text-white">
          <span>main</span>
          <span>{done ? "✓ typecheck  ✓ lint  ✓ tests" : "… compiling"}</span>
        </div>
      </div>

      <div className="flex flex-col p-5">
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-cream-100/55">Live preview</p>
        {/* min-h-46 (184 px) is the height of the finished booking card plus padding. Below 1024 px this box sits under the editor, and without
            a reserved height it grew by 120 px when typing finished, shifting everything below it (CLS 0.142 on mobile). */}
        <div className="mt-4 grid min-h-46 flex-1 place-items-center rounded-md bg-[#f7f8fb] p-6">
          <AnimatePresence mode="wait">
            {done ? (
              <motion.article
                key="card"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-55 rounded-card bg-white p-5 shadow-[0_20px_40px_-20px_rgba(10,15,30,0.4)]"
              >
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-navy-900/65">Consultation</p>
                <h4 className="mt-1 text-lg font-semibold text-navy-900">Thu · 10:30</h4>
                <button
                  type="button"
                  disabled={booked}
                  onClick={() => setBooked(true)}
                  className="mt-4 w-full rounded-full bg-electric-500 py-2 text-xs font-semibold text-white transition-colors hover:bg-electric-600 disabled:bg-signal-green disabled:text-navy-900"
                >
                  {booked ? "Reserved" : "Book slot"}
                </button>
              </motion.article>
            ) : (
              <motion.p key="wait" exit={{ opacity: 0 }} className="font-mono text-xs text-navy-900/65">
                waiting for build…
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <p className="mt-3 text-xs text-cream-100/55">The preview is a working component. Try the button.</p>
      </div>
    </div>
  );
}
