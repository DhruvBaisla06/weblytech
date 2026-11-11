"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { usePreferences } from "@/lib/preferences";
import { Illustrative } from "./Illustrative";

const variants = [
  { id: "A", hook: "Launch faster.", body: "Your product, live in weeks.", bg: "linear-gradient(135deg,#1d4fd0,#7dd3fc)" },
  { id: "B", hook: "See it in action.", body: "A 30-second walkthrough.", bg: "linear-gradient(135deg,#3a2c1c,#c08a4a)" },
  { id: "C", hook: "Built for teams.", body: "Less admin, more work done.", bg: "linear-gradient(135deg,#0e1426,#2563eb)" },
];

/**
 * Creative testing walkthrough. "Run test" produces random illustrative
 * engagement scores to show how a winner is chosen. It is not real data.
 */
export function AdVariantTest() {
  const { reducedMotion } = usePreferences();
  const [scores, setScores] = useState<number[] | null>(null);
  const [run, setRun] = useState(0);

  const runTest = () => {
    setScores(variants.map(() => 0.35 + Math.random() * 0.6));
    setRun((r) => r + 1);
  };
  const winner = scores ? scores.indexOf(Math.max(...scores)) : -1;

  return (
    <div className="rounded-card border border-white/10 bg-navy-950 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Illustrative>Simulated test</Illustrative>
        <button
          type="button"
          onClick={runTest}
          className="tap-min rounded-full bg-sky-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-navy-950 hover:bg-sky-200"
        >
          {scores ? "Run again" : "Run test"}
        </button>
      </div>
      <ul className="mt-5 grid gap-4 sm:grid-cols-3">
        {variants.map((v, i) => (
          <li
            key={v.id}
            className={`overflow-hidden rounded-lg bg-white transition-shadow ${winner === i ? "ring-2 ring-signal-green" : "ring-1 ring-white/10"}`}
          >
            <div className="relative aspect-4/3 p-3 text-white" style={{ background: v.bg }}>
              <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[0.6rem]">Variant {v.id}</span>
              <p className="absolute bottom-3 left-3 right-3 font-display text-xl leading-tight">{v.hook}</p>
            </div>
            <div className="p-3 text-navy-900">
              <p className="text-xs text-navy-900/70">{v.body}</p>
              <span className="mt-2 inline-block rounded-full bg-electric-500 px-3 py-1 text-[0.65rem] font-semibold text-white">Learn more</span>
            </div>
            <div className="border-t border-navy-900/10 bg-navy-900 p-3">
              <div className="flex justify-between font-mono text-[0.62rem] text-cream-100/60">
                <span>Relative engagement</span>
                <span>{scores ? `${Math.round(scores[i] * 100)}` : "—"}</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  key={run}
                  className={`h-full rounded-full ${winner === i ? "bg-signal-green" : "bg-sky-300"}`}
                  initial={{ width: 0 }}
                  animate={{ width: scores ? `${scores[i] * 100}%` : 0 }}
                  transition={{ duration: reducedMotion ? 0 : 1.2, ease: "easeOut" }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-cream-100/45" aria-live="polite">
        {scores
          ? `Variant ${variants[winner].id} wins this simulated round. In a real test, budget shifts only after results reach statistical confidence.`
          : "Press Run test to simulate a round of creative testing."}
      </p>
    </div>
  );
}
