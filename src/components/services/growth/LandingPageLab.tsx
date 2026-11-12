"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { usePreferences } from "@/lib/preferences";
import { Illustrative } from "./Illustrative";

type Layer = "none" | "attention" | "scroll" | "message";

const layers: { id: Layer; label: string; note: string }[] = [
  { id: "none", label: "Page only", note: "A lead-generation landing page: one promise, one form, proof below the fold." },
  { id: "attention", label: "Attention map", note: "Where visitors look and click. Hot spots should be the headline and the form, not decoration." },
  { id: "scroll", label: "Scroll depth", note: "How far visitors get. Anything critical must sit above the point where most people stop." },
  { id: "message", label: "Message match", note: "The page headline should repeat the promise of the ad that sent the visitor here." },
];

/**
 * Landing-page optimisation lab: analysis layers over a page, plus a
 * before/after form comparison. Overlays are illustrative patterns, not data.
 */
export function LandingPageLab() {
  const { reducedMotion } = usePreferences();
  const [layer, setLayer] = useState<Layer>("attention");
  const [optimised, setOptimised] = useState(false);
  const fields = optimised ? ["Name", "Work email", "Company", "What do you need?"] : ["First name", "Last name", "Email", "Phone", "Company", "Job title", "Company size", "Budget", "How did you hear about us?"];
  const current = layers.find((l) => l.id === layer)!;

  return (
    <div className="rounded-card border border-white/10 bg-navy-950 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Analysis layer" className="flex flex-wrap gap-1 font-mono text-xs">
          {layers.map((l) => (
            <button
              key={l.id}
              role="tab"
              aria-selected={layer === l.id}
              onClick={() => setLayer(l.id)}
              className={`tap-min rounded-control px-3 py-2 ${layer === l.id ? "bg-sky-300 text-navy-950" : "text-cream-100/60 hover:text-white"}`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <Illustrative>Illustrative overlays</Illustrative>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* the page */}
        <div className="relative overflow-hidden rounded-card bg-white text-navy-900">
          <div className="flex items-center gap-2 bg-[#e6e9f0] px-3 py-1.5">
            <span className="flex-1 rounded bg-white px-2 py-0.5 text-center font-mono text-[0.6rem] text-navy-900/60">yourbrand.example/audit</span>
          </div>
          <div className="relative grid gap-4 p-5 sm:grid-cols-[1.2fr_1fr]">
            <div>
              {layer === "message" && (
                <p className="mb-2 rounded-control bg-sky-100 px-2 py-1 font-mono text-[0.62rem] text-sky-900">Ad said: “Book a Free Growth Audit”</p>
              )}
              <p className={`font-display text-2xl leading-tight ${layer === "message" ? "rounded bg-signal-green/20 outline outline-2 outline-signal-green/60" : ""}`}>
                Book a free growth audit
              </p>
              <p className="mt-2 text-xs text-navy-900/65">We review your tracking, campaigns and landing pages, then send a prioritised fix list.</p>
              <ul className="mt-3 space-y-1 text-xs text-navy-900/75">
                <li>✓ Tracking and attribution check</li>
                <li>✓ Campaign structure review</li>
                <li>✓ Written recommendations</li>
              </ul>
            </div>
            <div className="rounded-card bg-cream-100 p-3">
              <p className="text-xs font-semibold">Request your audit</p>
              <div className="mt-2 space-y-1.5">
                <AnimatePresence initial={false}>
                  {fields.map((f) => (
                    <motion.div
                      key={f}
                      layout={!reducedMotion}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="rounded-control border border-navy-900/15 bg-white px-2 py-1 text-[0.62rem] text-navy-900/65"
                    >
                      {f}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
              <div className="mt-2 rounded-control bg-electric-500 py-1.5 text-center text-[0.65rem] font-semibold text-white">Get my audit</div>
            </div>

            {/* overlays */}
            {layer === "attention" && (
              <div aria-hidden className="pointer-events-none absolute inset-0 mix-blend-multiply">
                <div className="absolute left-[8%] top-[10%] h-24 w-48 rounded-full bg-[radial-gradient(closest-side,rgba(239,68,68,0.7),rgba(245,181,68,0.35),transparent)]" />
                <div className="absolute right-[10%] top-[30%] h-32 w-32 rounded-full bg-[radial-gradient(closest-side,rgba(239,68,68,0.6),rgba(245,181,68,0.3),transparent)]" />
                <div className="absolute bottom-[8%] right-[18%] h-16 w-24 rounded-full bg-[radial-gradient(closest-side,rgba(245,181,68,0.55),transparent)]" />
              </div>
            )}
            {layer === "scroll" && (
              <div aria-hidden className="pointer-events-none absolute inset-0">
                {[
                  ["0%", "100% reach"],
                  ["40%", "~70% reach"],
                  ["75%", "~40% reach"],
                ].map(([top, label], i) => (
                  <div key={top} className="absolute inset-x-0 border-t-2 border-dashed border-sky-500/70" style={{ top }}>
                    <span className="absolute right-2 top-0.5 rounded-control bg-sky-600 px-1.5 py-0.5 font-mono text-[0.55rem] text-white">{label}</span>
                    <div className="absolute inset-x-0 top-0 h-50 bg-sky-500" style={{ opacity: 0.04 * i }} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* explanation + form experiment */}
        <div className="space-y-5">
          <p className="text-sm leading-relaxed text-cream-100/75" aria-live="polite">
            {current.note}
          </p>
          <div className="rounded-card border border-white/10 p-4">
            <p className="text-xs text-cream-100/60">Form experiment</p>
            <div role="group" aria-label="Form version" className="mt-2 flex rounded-control border border-white/10 p-0.5 text-xs">
              {[false, true].map((o) => (
                <button
                  key={String(o)}
                  type="button"
                  aria-pressed={optimised === o}
                  onClick={() => setOptimised(o)}
                  className={`tap-min flex-1 rounded-control px-3 py-1.5 ${optimised === o ? "bg-white/10 text-white" : "text-cream-100/55"}`}
                >
                  {o ? "After: 4 fields" : "Before: 9 fields"}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-cream-100/55">
              Fewer fields usually means less friction. We confirm it with an A/B test instead of assuming, and keep any field sales genuinely needs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
