"use client";

import { motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/lib/preferences";

const stages = ["Wireframe", "Design", "Build"] as const;
type Stage = (typeof stages)[number];

/**
 * A website UI assembling itself: grey wireframe blocks gain typography,
 * colour and imagery, then live interaction states. Auto-plays once in
 * view; the stage tabs give full manual control.
 */
export function WireframeAssembly() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const { reducedMotion } = usePreferences();
  const [stage, setStage] = useState<Stage>("Wireframe");
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (!inView || manual || reducedMotion) return;
    const id = setInterval(() => {
      setStage((s) => stages[(stages.indexOf(s) + 1) % stages.length]);
    }, 2600);
    return () => clearInterval(id);
  }, [inView, manual, reducedMotion]);

  const wf = stage === "Wireframe";
  const built = stage === "Build";
  const block = (designed: string) =>
    wf ? "border border-dashed border-electric-300/50 bg-transparent" : designed;

  return (
    <div ref={ref} className="overflow-hidden rounded-lg border border-electric-400/25 bg-navy-950">
      <div role="tablist" aria-label="Build stage" className="flex border-b border-white/10 font-mono text-xs">
        {stages.map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={stage === s}
            onClick={() => {
              setManual(true);
              setStage(s);
            }}
            className={`tap-min flex-1 px-4 py-3 transition-colors ${stage === s ? "bg-electric-500/15 text-white" : "text-cream-100/50 hover:text-white"}`}
          >
            {String(stages.indexOf(s) + 1).padStart(2, "0")} {s}
          </button>
        ))}
      </div>

      {/* browser chrome */}
      <div className="p-4 sm:p-6">
        <div className={`overflow-hidden rounded-md transition-colors duration-700 ${wf ? "bg-navy-900" : "bg-[#f7f8fb]"}`}>
          <div className={`flex items-center gap-1.5 px-3 py-2 ${wf ? "border-b border-dashed border-electric-300/30" : "bg-[#e6e9f0]"}`}>
            {[0, 1, 2].map((i) => (
              <span key={i} className={`h-2.5 w-2.5 rounded-full ${wf ? "border border-electric-300/50" : ["bg-signal-red", "bg-signal-amber", "bg-signal-green"][i]}`} />
            ))}
            <span className={`ml-3 h-4 flex-1 rounded ${wf ? "border border-dashed border-electric-300/30" : "bg-white"}`} />
          </div>

          <div className="space-y-4 p-4 sm:p-6">
            {/* nav */}
            <div className="flex items-center justify-between">
              <motion.div layout className={`h-5 w-20 rounded transition-colors duration-700 ${block("bg-navy-900")}`} />
              <div className="hidden gap-3 sm:flex">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`h-3 w-12 rounded transition-colors duration-700 ${block("bg-navy-900/20")}`} />
                ))}
              </div>
            </div>
            {/* hero */}
            <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr]">
              <div className="space-y-3">
                {wf ? (
                  <>
                    <div className={`h-7 w-11/12 rounded ${block("")}`} />
                    <div className={`h-7 w-8/12 rounded ${block("")}`} />
                  </>
                ) : (
                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="font-display text-2xl leading-tight text-navy-900 sm:text-3xl"
                  >
                    Book your next appointment in seconds.
                  </motion.p>
                )}
                <div className={`h-3 w-10/12 rounded transition-colors duration-700 ${block("bg-navy-900/15")}`} />
                <div className={`h-3 w-7/12 rounded transition-colors duration-700 ${block("bg-navy-900/15")}`} />
                <motion.div
                  whileHover={built ? { scale: 1.04 } : undefined}
                  className={`mt-2 inline-flex h-10 w-36 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-700 ${
                    wf ? block("") : "bg-electric-500 text-white"
                  } ${built ? "cursor-pointer shadow-[0_10px_30px_-10px_rgba(37,99,235,0.9)]" : ""}`}
                >
                  {!wf && "Get started"}
                </motion.div>
              </div>
              <div className={`relative aspect-4/3 overflow-hidden rounded-lg transition-colors duration-700 ${block("bg-linear-to-br from-electric-500 to-sky-300")}`}>
                {wf && (
                  <svg aria-hidden className="absolute inset-0 h-full w-full text-electric-300/40" preserveAspectRatio="none">
                    <line x1="0" y1="0" x2="100%" y2="100%" stroke="currentColor" />
                    <line x1="100%" y1="0" x2="0" y2="100%" stroke="currentColor" />
                  </svg>
                )}
                {built && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute bottom-3 left-3 right-3 rounded-md bg-white/90 p-3 text-[0.7rem] text-navy-900 shadow-lg"
                  >
                    <p className="font-semibold">Tomorrow · 10:30</p>
                    <p className="text-navy-900/60">Slot reserved</p>
                  </motion.div>
                )}
              </div>
            </div>
            {/* feature cards */}
            <div className="grid grid-cols-3 gap-3">
              {["Fast", "Secure", "Accessible"].map((f, i) => (
                <motion.div
                  key={f}
                  layout
                  transition={{ delay: i * 0.08 }}
                  className={`rounded-md p-3 transition-colors duration-700 ${block("bg-white shadow-sm")}`}
                >
                  <div className={`h-6 w-6 rounded ${wf ? "border border-dashed border-electric-300/40" : "bg-electric-500/15"}`} />
                  <p className={`mt-2 text-xs font-semibold ${wf ? "text-transparent" : "text-navy-900"}`}>{f}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-3 font-mono text-[0.7rem] text-cream-100/55" aria-live="polite">
          {stage === "Wireframe" && "// structure first: layout, hierarchy, content priorities"}
          {stage === "Design" && "// design system applied: type, colour, imagery"}
          {stage === "Build" && "// production build: interaction states, data, responsive behaviour"}
        </p>
      </div>
    </div>
  );
}
