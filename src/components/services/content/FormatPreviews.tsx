"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { usePreferences } from "@/lib/preferences";

const formats = [
  { id: "youtube", label: "YouTube", ratio: "16:9", w: 16, h: 9, note: "Long-form story with chapters and a custom thumbnail." },
  { id: "reels", label: "Reels / Shorts", ratio: "9:16", w: 9, h: 16, note: "Hook in the first second, captions inside the safe zone." },
  { id: "feed", label: "Feed post", ratio: "4:5", w: 4, h: 5, note: "Takes the most vertical space a feed allows." },
  { id: "square", label: "Square", ratio: "1:1", w: 1, h: 1, note: "Carousels and cross-platform posts." },
] as const;

/** One shoot, re-framed for every platform. The frame morphs between aspect ratios. */
export function FormatPreviews() {
  const { reducedMotion } = usePreferences();
  const [active, setActive] = useState<(typeof formats)[number]["id"]>("youtube");
  const f = formats.find((x) => x.id === active)!;
  const box = 300;
  const scale = Math.min(box / f.w, box / f.h);

  return (
    <div className="grid gap-6 rounded-sm bg-cream-50 p-5 ring-1 ring-navy-900/10 md:grid-cols-[1fr_1.3fr] md:p-8">
      <div>
        <div role="radiogroup" aria-label="Output format" className="grid gap-2">
          {formats.map((x) => (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={active === x.id}
              onClick={() => setActive(x.id)}
              className={`flex items-center justify-between rounded-md border px-4 py-3 text-left transition-colors ${
                active === x.id ? "border-navy-900 bg-navy-900 text-cream-50" : "border-navy-900/15 bg-white text-navy-900 hover:border-navy-900/40"
              }`}
            >
              <span className="font-semibold">{x.label}</span>
              <span className="font-mono text-xs opacity-70">{x.ratio}</span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm text-navy-900/70" aria-live="polite">
          {f.note}
        </p>
      </div>
      <div className="grid min-h-80 place-items-center">
        <motion.div
          className="relative overflow-hidden rounded-md shadow-[0_30px_60px_-30px_rgba(10,15,30,0.6)]"
          animate={{ width: f.w * scale, height: f.h * scale }}
          transition={{ duration: reducedMotion ? 0 : 0.6, ease: [0.22, 1, 0.36, 1] }}
          style={{ background: "radial-gradient(60% 60% at 45% 40%, #c08a4a, #3a2c1c 70%, #14110d)" }}
        >
          <div aria-hidden className="absolute left-1/2 top-[42%] h-24 w-16 -translate-x-1/2 -translate-y-1/2 rounded-[45%] bg-[#1d1a17]/80" />
          <div aria-hidden className="absolute inset-[8%] rounded border border-dashed border-white/40" />
          <p className="absolute bottom-[12%] left-1/2 w-[80%] -translate-x-1/2 rounded bg-black/55 px-2 py-1 text-center text-[0.7rem] font-semibold text-white">
            Captions stay inside the safe zone
          </p>
          <span className="absolute left-3 top-3 rounded bg-black/50 px-1.5 py-0.5 font-mono text-[0.6rem] text-white">{f.ratio}</span>
        </motion.div>
      </div>
    </div>
  );
}
