"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useId, useState } from "react";
import { usePreferences } from "@/lib/preferences";

type Template = "thumbnail" | "carousel" | "quote";
type PaletteId = "navy" | "tungsten" | "electric";

const palettes: Record<PaletteId, { label: string; bg: string; fg: string; accent: string; swatch: string[] }> = {
  navy: { label: "Brand navy", bg: "linear-gradient(135deg,#0a0f1e,#1b2541)", fg: "#ffffff", accent: "#5b8cf6", swatch: ["#0a0f1e", "#5b8cf6", "#ffffff"] },
  tungsten: { label: "Warm tungsten", bg: "linear-gradient(135deg,#3a2c1c,#c08a4a)", fg: "#fbf8f2", accent: "#f4c98a", swatch: ["#3a2c1c", "#c08a4a", "#fbf8f2"] },
  electric: { label: "Electric", bg: "linear-gradient(135deg,#1d4fd0,#7dd3fc)", fg: "#ffffff", accent: "#0a0f1e", swatch: ["#1d4fd0", "#7dd3fc", "#0a0f1e"] },
};

const templates: { id: Template; label: string; ratio: string; aspect: string }[] = [
  { id: "thumbnail", label: "YouTube thumbnail", ratio: "16:9", aspect: "aspect-video" },
  { id: "carousel", label: "Carousel slide", ratio: "4:5", aspect: "aspect-4/5" },
  { id: "quote", label: "Quote card", ratio: "1:1", aspect: "aspect-square" },
];

const carouselBodies = ["The idea in one line.", "Why it matters to your customer.", "What to do next."];

/** Live template designer: format, palette and headline update the preview. */
export function DesignStudio() {
  const { reducedMotion } = usePreferences();
  const [template, setTemplate] = useState<Template>("thumbnail");
  const [palette, setPalette] = useState<PaletteId>("tungsten");
  const [headline, setHeadline] = useState("Behind the shoot");
  const [slide, setSlide] = useState(0);
  const inputId = useId();
  const p = palettes[palette];
  const t = templates.find((x) => x.id === template)!;
  const text = headline.trim() || "Your headline";

  return (
    <div className="grid gap-6 rounded-card bg-white p-5 ring-1 ring-navy-900/10 md:grid-cols-[1fr_1.2fr] md:p-8">
      <div className="space-y-6">
        <fieldset>
          <legend className="eyebrow mb-3 text-[#8a5a24]">Format</legend>
          <div role="radiogroup" className="grid gap-2">
            {templates.map((x) => (
              <button
                key={x.id}
                type="button"
                role="radio"
                aria-checked={template === x.id}
                onClick={() => {
                  setTemplate(x.id);
                  setSlide(0);
                }}
                className={`tap-min flex justify-between rounded-control border px-3 py-2.5 text-sm ${
                  template === x.id ? "border-navy-900 bg-navy-900 text-cream-50" : "border-navy-900/15 text-navy-900 hover:border-navy-900/40"
                }`}
              >
                {x.label}
                <span className="font-mono text-xs opacity-70">{x.ratio}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="eyebrow mb-3 text-[#8a5a24]">Palette</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(palettes) as PaletteId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={palette === id}
                onClick={() => setPalette(id)}
                className={`tap-min flex items-center gap-2 rounded-control border px-3 py-2 text-xs font-semibold ${
                  palette === id ? "border-navy-900 text-navy-900" : "border-navy-900/15 text-navy-900/65"
                }`}
              >
                <span className="flex" aria-hidden>
                  {palettes[id].swatch.map((c) => (
                    <span key={c} className="-ml-1 h-4 w-4 rounded-full border border-white first:ml-0" style={{ background: c }} />
                  ))}
                </span>
                {palettes[id].label}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={inputId} className="eyebrow text-[#8a5a24]">
            Headline
          </label>
          <input
            id={inputId}
            value={headline}
            maxLength={36}
            onChange={(e) => setHeadline(e.target.value)}
            className="mt-2 w-full rounded-control border border-navy-900/20 px-3 py-2.5 text-sm text-navy-900 focus:border-navy-900 focus:outline-none"
          />
          <p className="mt-1 text-xs text-navy-900/45">{36 - headline.length} characters left</p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-4 rounded-card bg-cream-100 p-5">
        <motion.div
          layout={!reducedMotion}
          className={`relative w-full overflow-hidden rounded-card shadow-[0_30px_60px_-30px_rgba(10,15,30,0.6)] ${t.aspect} ${template === "thumbnail" ? "max-w-md" : "max-w-70"}`}
          style={{ background: p.bg, color: p.fg }}
          transition={{ duration: reducedMotion ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
          aria-label={`${t.label} preview`}
          role="img"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${template}-${slide}`}
              className="absolute inset-0 p-[7%]"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: reducedMotion ? 0 : 0.25 }}
            >
              {template === "thumbnail" && (
                <>
                  <div className="absolute bottom-0 right-[6%] h-[78%] w-[34%] rounded-t-full opacity-80" style={{ background: "rgba(0,0,0,0.35)" }} />
                  <p className="relative max-w-[62%] font-display text-[clamp(1.2rem,4.2vw,2.1rem)] font-bold uppercase leading-[0.95]">{text}</p>
                  <span className="absolute bottom-[8%] left-[7%] rounded-control px-2 py-0.5 text-xs font-bold" style={{ background: p.accent, color: palette === "electric" ? "#fff" : "#0a0f1e" }}>
                    NEW
                  </span>
                </>
              )}
              {template === "carousel" && (
                <>
                  <p className="font-mono text-[0.65rem] opacity-70">
                    {slide + 1} / {carouselBodies.length}
                  </p>
                  <p className="mt-[12%] font-display text-2xl leading-tight">{slide === 0 ? text : carouselBodies[slide]}</p>
                  <div className="absolute bottom-[8%] left-[7%] h-1 w-12 rounded-full" style={{ background: p.accent }} />
                </>
              )}
              {template === "quote" && (
                <>
                  <p className="font-display text-6xl leading-none" style={{ color: p.accent }}>
                    “
                  </p>
                  <p className="font-display text-2xl italic leading-snug">{text}</p>
                  <p className="absolute bottom-[8%] left-[7%] text-xs uppercase tracking-[0.2em] opacity-70">Your brand</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
        {template === "carousel" && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSlide((s) => Math.max(0, s - 1))}
              disabled={slide === 0}
              className="rounded-control border border-navy-900/20 px-3 py-1 text-sm text-navy-900 disabled:opacity-30"
              aria-label="Previous slide"
            >
              ←
            </button>
            <span className="font-mono text-xs text-navy-900/60" aria-live="polite">
              Slide {slide + 1} of {carouselBodies.length}
            </span>
            <button
              type="button"
              onClick={() => setSlide((s) => Math.min(carouselBodies.length - 1, s + 1))}
              disabled={slide === carouselBodies.length - 1}
              className="rounded-control border border-navy-900/20 px-3 py-1 text-sm text-navy-900 disabled:opacity-30"
              aria-label="Next slide"
            >
              →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
