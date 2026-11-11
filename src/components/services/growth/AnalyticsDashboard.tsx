"use client";

import { motion } from "framer-motion";
import { useId, useMemo, useState } from "react";
import { usePreferences } from "@/lib/preferences";
import { Illustrative, seeded } from "./Illustrative";

const ranges = { "7d": 7, "30d": 30, "90d": 90 } as const;
type Range = keyof typeof ranges;

function series(days: number, seed: number, base: number, trend: number) {
  const r = seeded(seed + days);
  return Array.from({ length: days }, (_, i) => base + trend * (i / days) + (r() - 0.5) * base * 0.35 + Math.sin(i / 3) * base * 0.08);
}

/** Campaign analytics dashboard driven by generated sample data. */
export function AnalyticsDashboard() {
  const { reducedMotion } = usePreferences();
  const [range, setRange] = useState<Range>("30d");
  const gradId = useId().replace(/:/g, "");
  const days = ranges[range];

  const { sessions, leads, path, area, leadPath } = useMemo(() => {
    const sessions = series(days, 11, 420, 160);
    const leads = series(days, 23, 14, 6);
    const max = Math.max(...sessions) * 1.1;
    const W = 600;
    const H = 200;
    const pts = sessions.map((v, i) => [(i / (days - 1)) * W, H - (v / max) * H] as const);
    const path = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    const area = `${path} L${W} ${H} L0 ${H} Z`;
    const leadPath = leads.map((v, i) => `${i ? "L" : "M"}${((i / (days - 1)) * W).toFixed(1)} ${(H - (v / max) * H).toFixed(1)}`).join(" ");
    return { sessions, leads, path, area, leadPath };
  }, [days]);

  const sum = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0));
  const kpis = [
    { label: "Sessions", value: sum(sessions).toLocaleString("en-US") },
    { label: "Leads", value: sum(leads).toLocaleString("en-US") },
    { label: "Lead rate", value: `${((sum(leads) / sum(sessions)) * 100).toFixed(1)}%` },
    { label: "Avg. per day", value: Math.round(sum(leads) / days).toString() },
  ];

  return (
    <div className="rounded-card border border-white/10 bg-navy-950 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Illustrative>Sample data, not client results</Illustrative>
        <div role="tablist" aria-label="Date range" className="flex rounded-full border border-white/10 p-0.5 font-mono text-xs">
          {(Object.keys(ranges) as Range[]).map((r) => (
            <button
              key={r}
              role="tab"
              aria-selected={range === r}
              onClick={() => setRange(r)}
              className={`tap-min rounded-full px-3 py-1 ${range === r ? "bg-sky-300 text-navy-950" : "text-cream-100/60 hover:text-white"}`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-lg bg-white/4 p-4">
            <dt className="text-xs text-cream-100/55">{k.label}</dt>
            <dd className="mt-1 font-mono text-2xl tabular-nums text-white">{k.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 rounded-lg bg-white/3 p-4">
        <svg viewBox="0 0 600 200" className="h-48 w-full" preserveAspectRatio="none" role="img" aria-label={`Sample chart of sessions and leads over ${days} days`}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#5b8cf6" stopOpacity="0.4" />
              <stop offset="1" stopColor="#5b8cf6" stopOpacity="0" />
            </linearGradient>
            {/* Left-to-right wipe reveals the series; robust with non-scaling strokes. */}
            <clipPath id={`${gradId}-clip`}>
              <motion.rect
                key={`c${range}`}
                x="0"
                y="0"
                height="200"
                initial={{ width: reducedMotion ? 600 : 0 }}
                animate={{ width: 600 }}
                transition={{ duration: reducedMotion ? 0 : 1.1, ease: "easeInOut" }}
              />
            </clipPath>
          </defs>
          {[50, 100, 150].map((y) => (
            <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="rgba(255,255,255,0.06)" />
          ))}
          <g clipPath={`url(#${gradId}-clip)`}>
            <path d={area} fill={`url(#${gradId})`} />
            <path d={path} fill="none" stroke="#5b8cf6" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <path d={leadPath} fill="none" stroke="#34d399" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
        <div className="mt-2 flex gap-4 text-xs text-cream-100/60">
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-electric-400" aria-hidden /> Sessions
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-signal-green" aria-hidden /> Leads
          </span>
        </div>
      </div>
    </div>
  );
}
