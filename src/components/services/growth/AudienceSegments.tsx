"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { usePreferences } from "@/lib/preferences";
import { Illustrative } from "./Illustrative";

type Segment = {
  id: string;
  label: string;
  /** circle in the 0..400 x 0..260 diagram */
  cx: number;
  cy: number;
  r: number;
  color: string;
  exclusion?: boolean;
  who: string;
  use: string;
  message: string;
  frequency: string;
};

const segments: Segment[] = [
  {
    id: "interest",
    label: "Interest audience",
    cx: 140,
    cy: 125,
    r: 92,
    color: "#5b8cf6",
    who: "People whose interests and behaviour match your customer profile.",
    use: "Prospecting: introduce the brand to people who have never heard of it.",
    message: "The problem you solve, in one line, with a clear first step.",
    frequency: "Broad reach, rotating creative to avoid fatigue.",
  },
  {
    id: "lookalike",
    label: "Lookalike of customers",
    cx: 230,
    cy: 115,
    r: 76,
    color: "#7dd3fc",
    who: "New people who resemble your best existing customers.",
    use: "Prospecting with a higher likelihood of fit than interests alone.",
    message: "Proof and specifics: what working with you looks like.",
    frequency: "Moderate, refreshed as the customer list grows.",
  },
  {
    id: "visitors",
    label: "Website visitors",
    cx: 205,
    cy: 165,
    r: 42,
    color: "#f4c98a",
    who: "People who visited key pages in the last 30 days but did not convert.",
    use: "Retargeting: answer the objection that stopped them.",
    message: "FAQ-style creative, reassurance, a lower-commitment next step.",
    frequency: "Capped, short window, sequenced messages.",
  },
  {
    id: "engaged",
    label: "Video & social engagers",
    cx: 168,
    cy: 92,
    r: 34,
    color: "#a78bfa",
    who: "People who watched most of a video or engaged with posts.",
    use: "Warm retargeting between first touch and site visit.",
    message: "Continue the story they started watching.",
    frequency: "Capped; excluded once they visit the site.",
  },
  {
    id: "customers",
    label: "Existing customers (excluded)",
    cx: 320,
    cy: 175,
    r: 46,
    color: "#ef4444",
    exclusion: true,
    who: "Current customers from your CRM, uploaded securely and matched by the platform.",
    use: "Excluded from acquisition ads so budget is not spent on people already won.",
    message: "None in acquisition campaigns; separate retention activity if needed.",
    frequency: "Not targeted.",
  },
];

/** Audience segmentation map with how each segment is used. Example segments, not client data. */
export function AudienceSegments() {
  const { reducedMotion } = usePreferences();
  const [active, setActive] = useState("visitors");
  const seg = segments.find((s) => s.id === active)!;

  return (
    <div className="rounded-card border border-white/10 bg-navy-950 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-cream-100/70">Select a segment to see how it is used.</p>
        <Illustrative>Example segments</Illustrative>
      </div>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="rounded-card bg-navy-950 p-3">
          <svg viewBox="0 0 400 260" className="h-full w-full" role="img" aria-label="Diagram of overlapping audience segments">
            {segments.map((s) => {
              const on = s.id === active;
              return (
                <motion.circle
                  key={s.id}
                  cx={s.cx}
                  cy={s.cy}
                  r={s.r}
                  fill={s.color}
                  stroke={s.color}
                  strokeWidth={on ? 2.5 : 1}
                  strokeDasharray={s.exclusion ? "6 5" : undefined}
                  animate={{ fillOpacity: on ? 0.32 : 0.1, strokeOpacity: on ? 1 : 0.45 }}
                  transition={{ duration: reducedMotion ? 0 : 0.3 }}
                />
              );
            })}
            {/* Only the selected segment is labelled in the diagram (the list names them all), so labels never collide. */}
            <g>
              <rect
                x={Math.min(Math.max(seg.cx - 78, 4), 240)}
                y={Math.max(seg.cy - seg.r - 26, 4)}
                width="156"
                height="20"
                rx="3"
                fill="#060a15"
                stroke={seg.color}
                strokeOpacity="0.6"
              />
              <text
                x={Math.min(Math.max(seg.cx - 78, 4), 240) + 78}
                y={Math.max(seg.cy - seg.r - 26, 4) + 14}
                textAnchor="middle"
                fontSize="10"
                fontFamily="ui-monospace, monospace"
                fill="#ffffff"
              >
                {seg.label.replace(" (excluded)", " · excluded")}
              </text>
            </g>
          </svg>
        </div>
        <div>
          <div role="radiogroup" aria-label="Audience segment" className="grid gap-1.5">
            {segments.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={active === s.id}
                onClick={() => setActive(s.id)}
                className={`tap-min flex items-center gap-2 rounded-control border px-3 py-2 text-left text-sm ${
                  active === s.id ? "border-sky-300 bg-sky-300/10 text-white" : "border-white/10 text-cream-100/70 hover:border-white/30"
                }`}
              >
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${s.exclusion ? "border border-dashed" : ""}`} style={{ background: s.exclusion ? "transparent" : s.color, borderColor: s.color }} aria-hidden />
                {s.label}
              </button>
            ))}
          </div>
          <dl className="mt-5 space-y-3 text-sm" aria-live="polite">
            {(
              [
                ["Who", seg.who],
                ["How we use it", seg.use],
                ["Message", seg.message],
                ["Frequency", seg.frequency],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt className="font-mono text-[0.65rem] uppercase tracking-[0.14em] text-sky-300/80">{k}</dt>
                <dd className="mt-0.5 text-cream-100/80">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
