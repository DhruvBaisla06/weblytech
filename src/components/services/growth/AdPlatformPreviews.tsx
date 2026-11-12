"use client";

import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/lib/preferences";
import { Illustrative } from "./Illustrative";

type Placement = "search" | "feed" | "video";

const headlines = ["Book a Free Growth Audit", "Leads That Turn Into Sales", "Ads Measured End to End"];
const descriptions = [
  "Tracking fixed first, then campaigns that are tested, logged and reported honestly. Talk to a strategist.",
  "Landing pages, paid media and CRM routing run as one system. See what we would fix first.",
];
const ctas = ["Learn more", "Get quote", "Book now"] as const;

/** Character counter against the platform-style limit. */
function Count({ value, limit }: { value: string; limit: number }) {
  const over = value.length > limit;
  return (
    <span className={`font-mono text-[0.62rem] ${over ? "text-signal-red" : "text-cream-100/55"}`}>
      {value.length}/{limit}
    </span>
  );
}

function SearchAd({ headline, description }: { headline: string; description: string }) {
  return (
    <div className="rounded-card bg-white p-4 text-[#202124] sm:p-5">
      <div className="flex items-center gap-2 rounded-full border border-black/10 px-4 py-2 text-sm text-black/70">
        <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
          <circle cx="9" cy="9" r="6" />
          <path d="M14 14l4 4" strokeLinecap="round" />
        </svg>
        lead generation agency
      </div>
      <div className="mt-4">
        <p className="text-xs">
          <span className="font-semibold">Sponsored</span>
          <span className="ml-2 text-black/60">yourbrand.example</span>
        </p>
        <p className="mt-1 text-lg leading-snug text-[#1a0dab]">{headline} | Your Brand</p>
        <p className="mt-1 text-sm leading-snug text-black/70">{description}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#1a0dab]">
          {["Free audit", "How we report", "Case studies"].map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      </div>
      <div className="mt-5 space-y-2 opacity-40" aria-hidden>
        <div className="h-3 w-1/3 rounded bg-black/20" />
        <div className="h-3 w-2/3 rounded bg-black/10" />
      </div>
    </div>
  );
}

function FeedAd({ headline, description, cta }: { headline: string; description: string; cta: string }) {
  return (
    <div className="mx-auto max-w-sm overflow-hidden rounded-card bg-white text-[#050505]">
      <div className="flex items-center gap-2 p-3">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-navy-900 text-xs font-bold text-white">YB</span>
        <div>
          <p className="text-sm font-semibold leading-tight">Your Brand</p>
          <p className="text-[0.68rem] text-black/55">Sponsored</p>
        </div>
      </div>
      <p className="px-3 pb-3 text-sm leading-snug">{description}</p>
      <div className="relative aspect-square bg-linear-to-br from-electric-600 to-[#7dd3fc]">
        <p className="absolute bottom-4 left-4 right-4 font-display text-2xl leading-tight text-white">{headline}</p>
      </div>
      <div className="flex items-center justify-between gap-3 bg-[#f0f2f5] p-3">
        <div className="min-w-0">
          <p className="text-[0.65rem] uppercase text-black/50">yourbrand.example</p>
          <p className="truncate text-sm font-semibold">{headline}</p>
        </div>
        <span className="shrink-0 rounded-control bg-[#e4e6eb] px-3 py-1.5 text-sm font-semibold">{cta}</span>
      </div>
    </div>
  );
}

function VideoAd({ headline, cta, active }: { headline: string; cta: string; active: boolean }) {
  const { reducedMotion } = usePreferences();
  const [left, setLeft] = useState(5);
  useEffect(() => {
    if (!active || reducedMotion) return;
    const id = setInterval(() => setLeft((s) => (s <= 0 ? 5 : s - 1)), 1000);
    return () => clearInterval(id);
  }, [active, reducedMotion]);
  return (
    <div className="relative mx-auto aspect-video max-w-xl overflow-hidden rounded-card bg-linear-to-br from-[#3a2c1c] to-[#c08a4a]">
      <div aria-hidden className="absolute left-1/2 top-1/2 h-24 w-16 -translate-x-1/2 -translate-y-1/2 rounded-[45%] bg-black/40" />
      <div className="absolute left-3 top-3 rounded-control bg-black/60 px-2 py-0.5 text-[0.65rem] font-semibold text-white">Ad · 0:15</div>
      <div className="absolute bottom-12 left-3 max-w-[60%] rounded-control bg-white/95 p-2.5">
        <p className="text-xs font-semibold text-black">{headline}</p>
        <span className="mt-1.5 inline-block rounded-control bg-electric-500 px-2.5 py-1 text-[0.65rem] font-semibold text-white">{cta}</span>
      </div>
      <div className="absolute bottom-12 right-0 rounded-l-control bg-black/70 px-3 py-2 text-xs text-white" aria-live="off">
        {left > 0 ? `Skip in ${left}` : "Skip ad ▸"}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-white/20">
        <div className="h-full bg-signal-amber transition-[width] duration-1000 ease-linear" style={{ width: `${((5 - left) / 5) * 100}%` }} />
      </div>
    </div>
  );
}

/**
 * Search, feed and video placements in interface-INSPIRED mock-ups (no
 * platform logos, not affiliated). Editing the headline or CTA updates every
 * placement, with platform-style character limits.
 */
export function AdPlatformPreviews() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const [placement, setPlacement] = useState<Placement>("search");
  const [h, setH] = useState(0);
  const [d, setD] = useState(0);
  const [cta, setCta] = useState<(typeof ctas)[number]>("Learn more");
  const { reducedMotion } = usePreferences();

  return (
    <div ref={ref} className="rounded-card border border-white/10 bg-navy-950 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Ad placement" className="flex flex-wrap gap-1 font-mono text-xs">
          {(
            [
              ["search", "Search ad"],
              ["feed", "Social feed ad"],
              ["video", "Video ad"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={placement === id}
              onClick={() => setPlacement(id)}
              className={`tap-min rounded-control px-3 py-2 ${placement === id ? "bg-sky-300 text-navy-950" : "text-cream-100/60 hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <Illustrative>Interface-inspired mock-up</Illustrative>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 flex w-full justify-between text-xs text-cream-100/65">
              Headline <Count value={headlines[h]} limit={30} />
            </legend>
            <div className="grid gap-1.5">
              {headlines.map((x, i) => (
                <button
                  key={x}
                  type="button"
                  aria-pressed={h === i}
                  onClick={() => setH(i)}
                  className={`tap-min rounded-control border px-3 py-2 text-left text-sm ${h === i ? "border-sky-300 bg-sky-300/10 text-white" : "border-white/10 text-cream-100/70 hover:border-white/30"}`}
                >
                  {x}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 flex w-full justify-between text-xs text-cream-100/65">
              Description <Count value={descriptions[d]} limit={110} />
            </legend>
            <div className="grid gap-1.5">
              {descriptions.map((x, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={d === i}
                  onClick={() => setD(i)}
                  className={`tap-min rounded-control border px-3 py-2 text-left text-xs leading-snug ${d === i ? "border-sky-300 bg-sky-300/10 text-white" : "border-white/10 text-cream-100/70 hover:border-white/30"}`}
                >
                  {x}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-xs text-cream-100/65">Call to action</legend>
            <div className="flex flex-wrap gap-1.5">
              {ctas.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={cta === c}
                  onClick={() => setCta(c)}
                  className={`tap-min rounded-control border px-3 py-1.5 text-xs ${cta === c ? "border-sky-300 bg-sky-300/10 text-white" : "border-white/10 text-cream-100/70"}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="flex items-center rounded-card bg-[#e9ecf2] p-4 sm:p-6">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={placement}
              className="w-full"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: reducedMotion ? 0 : 0.25 }}
            >
              {placement === "search" && <SearchAd headline={headlines[h]} description={descriptions[d]} />}
              {placement === "feed" && <FeedAd headline={headlines[h]} description={descriptions[d]} cta={cta} />}
              {placement === "video" && <VideoAd headline={headlines[h]} cta={cta} active={inView} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <p className="mt-4 text-xs text-cream-100/55">
        Mock-ups inspired by common search, social and video ad formats. Not affiliated with or endorsed by any ad platform.
      </p>
    </div>
  );
}
