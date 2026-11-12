"use client";

import { motion } from "framer-motion";
import { useId, useState } from "react";
import { usePreferences } from "@/lib/preferences";

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  suffix?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="flex justify-between text-xs text-cream-100/65">
        {label}
        <span className="font-mono text-white">
          {value.toLocaleString("en-US")}
          {suffix}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-sky-300"
      />
    </div>
  );
}

/**
 * Funnel arithmetic with the visitor's own assumptions. It multiplies
 * the inputs; it is not a forecast or a promise of results.
 */
export function FunnelCalculator() {
  const { reducedMotion } = usePreferences();
  const [visitors, setVisitors] = useState(10000);
  const [lpRate, setLpRate] = useState(3);
  const [qualRate, setQualRate] = useState(40);
  const [closeRate, setCloseRate] = useState(20);

  const leads = visitors * (lpRate / 100);
  const qualified = leads * (qualRate / 100);
  const customers = qualified * (closeRate / 100);
  const stages = [
    { label: "Visitors", value: visitors },
    { label: "Leads", value: leads },
    { label: "Qualified", value: qualified },
    { label: "Customers", value: customers },
  ];

  return (
    <div className="grid gap-6 rounded-card border border-white/10 bg-navy-950 p-5 sm:p-6 md:grid-cols-[1fr_1.3fr]">
      <div className="space-y-5">
        <NumberField label="Monthly visitors" value={visitors} onChange={setVisitors} min={1000} max={100000} step={1000} />
        <NumberField label="Landing page conversion" value={lpRate} onChange={setLpRate} min={0.5} max={15} step={0.5} suffix="%" />
        <NumberField label="Leads that qualify" value={qualRate} onChange={setQualRate} min={5} max={100} step={5} suffix="%" />
        <NumberField label="Qualified leads that close" value={closeRate} onChange={setCloseRate} min={5} max={100} step={5} suffix="%" />
        <p className="text-xs leading-relaxed text-cream-100/55">
          Your assumptions, multiplied. This is arithmetic, not a forecast. Real rates depend on your market, offer and sales process.
        </p>
      </div>
      <div className="flex flex-col justify-center gap-2" aria-live="polite">
        {stages.map((s, i) => {
          const width = Math.max(8, Math.sqrt(s.value / visitors) * 100);
          return (
            <div key={s.label} className="flex flex-col items-center">
              <motion.div
                className={`flex h-12 items-center justify-center rounded-md text-sm font-semibold ${i < 2 ? "text-navy-950" : "text-white"}`}
                animate={{ width: `${width}%` }}
                transition={{ duration: reducedMotion ? 0 : 0.5 }}
                style={{ background: `rgba(56,189,248,${0.85 - i * 0.18})`, minWidth: 120 }}
              >
                <span className="whitespace-nowrap px-3">
                  {s.label}: <span className="font-mono">{Math.round(s.value).toLocaleString("en-US")}</span>
                </span>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
