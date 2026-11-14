"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";

const platforms = {
  instagram: { label: "Instagram", color: "#d6336c" },
  youtube: { label: "YouTube", color: "#ef4444" },
  facebook: { label: "Facebook", color: "#2563eb" },
  linkedin: { label: "LinkedIn", color: "#0e7490" },
} as const;
type Platform = keyof typeof platforms;

type Post = { day: number; platform: Platform; type: string; title: string };

const posts: Post[] = [
  { day: 0, platform: "instagram", type: "Reel", title: "Behind the shoot" },
  { day: 0, platform: "linkedin", type: "Post", title: "Team spotlight" },
  { day: 1, platform: "youtube", type: "Video", title: "Product walkthrough" },
  { day: 2, platform: "instagram", type: "Carousel", title: "5 tips" },
  { day: 2, platform: "facebook", type: "Post", title: "Event reminder" },
  { day: 3, platform: "youtube", type: "Short", title: "60-second demo" },
  { day: 4, platform: "instagram", type: "Story", title: "Q&A" },
  { day: 4, platform: "facebook", type: "Video", title: "Customer story" },
  { day: 5, platform: "instagram", type: "Reel", title: "Trend remix" },
  { day: 7, platform: "linkedin", type: "Article", title: "Industry insight" },
  { day: 8, platform: "youtube", type: "Video", title: "How it's made" },
  { day: 9, platform: "instagram", type: "Carousel", title: "Before / after" },
  { day: 10, platform: "facebook", type: "Post", title: "Offer launch" },
  { day: 11, platform: "instagram", type: "Reel", title: "Day in the studio" },
  { day: 11, platform: "youtube", type: "Short", title: "Quick fix" },
  { day: 12, platform: "linkedin", type: "Post", title: "Milestone" },
];

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Two-week content calendar with platform filters. Sample plan only. */
export function ContentCalendar() {
  const [visible, setVisible] = useState<Set<Platform>>(new Set(Object.keys(platforms) as Platform[]));

  const toggle = (p: Platform) =>
    setVisible((prev) => {
      const next = new Set(prev);
      if (next.has(p)) {
        if (next.size > 1) next.delete(p);
      } else next.add(p);
      return next;
    });

  return (
    <div className="rounded-sm bg-white p-4 ring-1 ring-navy-900/10 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by platform">
          {(Object.keys(platforms) as Platform[]).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={visible.has(p)}
              onClick={() => toggle(p)}
              className={`tap-min flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                visible.has(p) ? "border-navy-900 bg-navy-900 text-cream-50" : "border-navy-900/20 text-navy-900/60"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: platforms[p].color }} aria-hidden />
              {platforms[p].label}
            </button>
          ))}
        </div>
        <span className="rounded-full bg-[#b07a3c]/15 px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-[#8a5a24]">
          Sample plan
        </span>
      </div>

      {/* The grid is wider than a phone, so this wrapper scrolls sideways: it is focusable and named so keyboard users can scroll it. */}
      <div role="region" tabIndex={0} aria-label="Sample content calendar, scrolls sideways on small screens" className="mt-5 overflow-x-auto">
        <div className="grid min-w-160 grid-cols-7 gap-1.5">
          {days.map((d) => (
            <p key={d} className="pb-1 text-center font-mono text-[0.65rem] uppercase text-navy-900/65">
              {d}
            </p>
          ))}
          {Array.from({ length: 14 }, (_, day) => (
            <div key={day} className="min-h-24 rounded-md bg-cream-100 p-1.5">
              <p className="mb-1 font-mono text-[0.6rem] text-navy-900/65">{day + 1}</p>
              <ul className="space-y-1">
                <AnimatePresence initial={false}>
                  {posts
                    .filter((p) => p.day === day && visible.has(p.platform))
                    .map((p) => (
                      <motion.li
                        key={p.title}
                        layout
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="rounded border-l-2 bg-white px-1.5 py-1 text-[0.62rem] leading-tight text-navy-900 shadow-sm"
                        style={{ borderColor: platforms[p.platform].color }}
                      >
                        <span className="block font-semibold">{p.type}</span>
                        <span className="text-navy-900/60">{p.title}</span>
                      </motion.li>
                    ))}
                </AnimatePresence>
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
