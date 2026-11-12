"use client";

import { motion } from "framer-motion";
import { useId, useState } from "react";
import { usePreferences } from "@/lib/preferences";

type Shot = "Wide" | "Medium" | "Close-up";
type Subject = "creator" | "product";

const shotScale: Record<Shot, number> = { Wide: 1, Medium: 1.55, "Close-up": 2.3 };
const shotOrigin: Record<Subject, Record<Shot, string>> = {
  creator: { Wide: "50% 60%", Medium: "50% 48%", "Close-up": "50% 36%" },
  product: { Wide: "50% 62%", Medium: "50% 62%", "Close-up": "50% 58%" },
};
/** Camera dolly position on the set plan (x in the 0..320 plan) for each shot. */
const cameraX: Record<Shot, number> = { Wide: 292, Medium: 260, "Close-up": 228 };

/** Approximate colour of a light source at a given colour temperature. */
function kelvinToRgb(k: number): string {
  const t = (k - 3000) / (6500 - 3000); // 0 warm .. 1 cool
  return `255,${Math.round(180 + t * 60)},${Math.round(110 + t * 140)}`;
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="tap-min flex w-full items-center justify-between rounded-control border border-navy-900/15 bg-white px-3 py-2.5 text-sm text-navy-900"
    >
      {label}
      <span className={`relative h-5 w-9 rounded-full transition-colors ${on ? "bg-[#b07a3c]" : "bg-navy-900/20"}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] ${on ? "left-4.5" : "left-0.5"}`} />
      </span>
    </button>
  );
}

/** Side-view plan of the set: cyc, softboxes with light beams, subject, camera on a dolly track. */
function SetPlan({ keyOn, fillOn, backOn, rgb, shot, subject }: { keyOn: boolean; fillOn: boolean; backOn: boolean; rgb: string; shot: Shot; subject: Subject }) {
  const { reducedMotion } = usePreferences();
  return (
    <svg viewBox="0 0 320 200" className="h-full w-full" role="img" aria-label={`Set plan: ${subject} shoot, ${shot.toLowerCase()} shot, key ${keyOn ? "on" : "off"}, fill ${fillOn ? "on" : "off"}, back ${backOn ? "on" : "off"}`}>
      <rect width="320" height="200" fill="#16120e" />
      {/* cyclorama: floor sweeping up into the wall */}
      <path d="M0 40 H120 Q150 40 150 70 V170 H0 Z" fill="#d9d3c7" opacity="0.14" />
      <line x1="0" y1="170" x2="320" y2="170" stroke="#3a3128" />
      {/* light beams */}
      {keyOn && <polygon points="62,62 128,112 128,168 40,168" fill={`rgba(${rgb},0.22)`} />}
      {fillOn && <polygon points="178,74 140,118 140,168 196,168" fill={`rgba(${rgb},0.1)`} />}
      {backOn && <polygon points="112,22 126,104 138,104 120,22" fill="rgba(200,220,255,0.25)" />}
      {/* key softbox (left) */}
      <g>
        <line x1="52" y1="70" x2="52" y2="168" stroke="#4a4038" strokeWidth="2" />
        <polygon points="40,52 70,60 70,84 40,92" fill={keyOn ? `rgb(${rgb})` : "#3a3128"} />
      </g>
      {/* fill softbox (right) */}
      <g>
        <line x1="184" y1="82" x2="184" y2="168" stroke="#4a4038" strokeWidth="2" />
        <polygon points="194,66 172,72 172,92 194,98" fill={fillOn ? `rgba(${rgb},0.75)` : "#3a3128"} />
      </g>
      {/* back light on the overhead truss */}
      <line x1="80" y1="18" x2="200" y2="18" stroke="#4a4038" strokeWidth="2" />
      <rect x="112" y="18" width="14" height="10" rx="2" fill={backOn ? "#dfe8ff" : "#3a3128"} />
      {/* subject */}
      {subject === "creator" ? (
        <g fill="#2a231d">
          <ellipse cx="130" cy="110" rx="9" ry="11" />
          <path d="M114 168 Q114 126 130 124 Q146 126 146 168 Z" />
          <rect x="120" y="148" width="20" height="20" fill="#1d1a17" />
        </g>
      ) : (
        <g>
          <rect x="114" y="140" width="32" height="28" fill="#cfc6b6" />
          <path d="M124 140 v-16 q6 -6 12 0 v16 z" fill="#05070c" />
        </g>
      )}
      {/* camera on a dolly track */}
      <line x1="200" y1="168" x2="310" y2="168" stroke="#5b8cf6" strokeWidth="2" strokeDasharray="4 4" opacity="0.6" />
      <motion.g animate={{ x: cameraX[shot] - 238 }} transition={{ duration: reducedMotion ? 0 : 1.4, ease: [0.45, 0, 0.2, 1] }}>
        <line x1="238" y1="120" x2="228" y2="166" stroke="#1f232b" strokeWidth="2" />
        <line x1="238" y1="120" x2="248" y2="166" stroke="#1f232b" strokeWidth="2" />
        <rect x="226" y="104" width="26" height="16" rx="2" fill="#16181d" stroke="#5b8cf6" strokeOpacity="0.5" />
        <rect x="214" y="108" width="13" height="8" rx="1" fill="#1f232b" />
        <circle cx="249" cy="107" r="1.8" fill="#ef4444" />
      </motion.g>
      <text x="8" y="192" fill="#8b7a63" fontSize="8" fontFamily="ui-monospace, monospace">
        SET PLAN · SIDE VIEW
      </text>
    </svg>
  );
}

/**
 * A working lighting and camera setup: switch key, fill and back lights,
 * change colour temperature, choose a creator or product shoot and move the
 * camera between shot sizes. The set plan and the camera monitor update together.
 */
export function FilmingSet() {
  const { reducedMotion } = usePreferences();
  const [key, setKey] = useState(true);
  const [fill, setFill] = useState(true);
  const [back, setBack] = useState(false);
  const [kelvin, setKelvin] = useState(4300);
  const [shot, setShot] = useState<Shot>("Medium");
  const [subject, setSubject] = useState<Subject>("creator");
  const tempId = useId();
  const rgb = kelvinToRgb(kelvin);

  const lighting = [
    key && `radial-gradient(55% 60% at 30% 40%, rgba(${rgb},0.95), transparent 70%)`,
    fill && `radial-gradient(50% 60% at 75% 45%, rgba(${rgb},0.4), transparent 70%)`,
    back && `radial-gradient(30% 40% at 50% 18%, rgba(200,220,255,0.7), transparent 70%)`,
    `linear-gradient(#2a241d, #15120e)`,
  ]
    .filter(Boolean)
    .join(",");
  const brightness = 0.35 + (key ? 0.45 : 0) + (fill ? 0.15 : 0);

  return (
    <div className="overflow-hidden rounded-card bg-navy-900">
      <div className="grid gap-px bg-black lg:grid-cols-2">
        {/* set plan */}
        <div className="aspect-16/10 bg-[#16120e]">
          <SetPlan keyOn={key} fillOn={fill} backOn={back} rgb={rgb} shot={shot} subject={subject} />
        </div>
        {/* camera monitor */}
        <div className="relative aspect-16/10 overflow-hidden bg-black">
          <motion.div
            className="absolute inset-0"
            animate={{ scale: shotScale[shot] }}
            style={{ transformOrigin: shotOrigin[subject][shot] }}
            transition={{ duration: reducedMotion ? 0 : 1.4, ease: [0.45, 0, 0.2, 1] }}
          >
            <div className="absolute inset-0 transition-[background] duration-500" style={{ background: lighting }} />
            <svg aria-hidden viewBox="0 0 160 90" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMax meet">
              <g style={{ filter: `brightness(${brightness})` }}>
                {subject === "creator" ? (
                  <>
                    <path d="M54 90 C 56 70, 66 62, 80 62 C 94 62, 104 70, 106 90 Z" fill="#1d1a17" />
                    <ellipse cx="80" cy="46" rx="11" ry="14" fill={`rgb(${rgb})`} opacity={key ? 0.8 : 0.3} />
                    <path d="M69 42 C 69 30, 91 30, 91 42 C 88 36, 72 36, 69 42 Z" fill="#14110e" />
                  </>
                ) : (
                  <>
                    <rect x="62" y="64" width="36" height="26" fill="#cfc6b6" />
                    <path d="M72 64 v-18 q8 -8 16 0 v18 z" fill="#0b0d12" />
                    <path d="M75 50 v10" stroke={`rgba(${rgb},0.9)`} strokeWidth="1.2" opacity={key ? 1 : 0.2} />
                  </>
                )}
              </g>
              {back && <path d={subject === "creator" ? "M68 40 C 70 30, 90 30, 92 40" : "M72 48 Q80 40 88 48"} stroke="rgba(220,235,255,0.85)" strokeWidth="1" fill="none" />}
            </svg>
          </motion.div>
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute inset-[10%] border border-white/25" />
            <div className="absolute left-1/3 top-0 h-full w-px bg-white/10" />
            <div className="absolute left-2/3 top-0 h-full w-px bg-white/10" />
            <div className="absolute left-0 top-1/3 h-px w-full bg-white/10" />
            <div className="absolute left-0 top-2/3 h-px w-full bg-white/10" />
            <p className="absolute left-3 top-2 font-mono text-[0.65rem] text-white/80">
              <span className="animate-rec mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-signal-red" />
              REC · {shot.toUpperCase()}
            </p>
            <p className="absolute bottom-2 right-3 font-mono text-[0.65rem] text-white/70">{kelvin}K · T2.1 · ISO 800</p>
          </div>
        </div>
      </div>

      {/* controls */}
      <div className="grid gap-6 bg-cream-100 p-5 md:grid-cols-4">
        <fieldset>
          <legend className="eyebrow mb-3 text-[#8a5a24]">Subject</legend>
          <div className="grid grid-cols-2 gap-2">
            {(["creator", "product"] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={subject === s}
                onClick={() => setSubject(s)}
                className={`tap-min rounded-control px-2 py-2 text-xs font-semibold capitalize ${subject === s ? "bg-navy-900 text-cream-50" : "border border-navy-900/15 bg-white text-navy-900"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="eyebrow mb-3 text-[#8a5a24]">Lighting</legend>
          <div className="space-y-2">
            <Toggle label="Key light" on={key} onChange={setKey} />
            <Toggle label="Fill light" on={fill} onChange={setFill} />
            <Toggle label="Back light" on={back} onChange={setBack} />
          </div>
        </fieldset>
        <div>
          <label htmlFor={tempId} className="eyebrow flex justify-between text-[#8a5a24]">
            Colour temp <span className="font-mono normal-case tracking-normal text-navy-900">{kelvin}K</span>
          </label>
          <input
            id={tempId}
            type="range"
            min={3200}
            max={6500}
            step={100}
            value={kelvin}
            onChange={(e) => setKelvin(Number(e.target.value))}
            className="mt-3 w-full accent-[#b07a3c]"
          />
          <div className="mt-1 flex justify-between text-[0.65rem] text-navy-900/65">
            <span>Tungsten</span>
            <span>Daylight</span>
          </div>
        </div>
        <fieldset>
          <legend className="eyebrow mb-3 text-[#8a5a24]">Camera move</legend>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(shotScale) as Shot[]).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={shot === s}
                onClick={() => setShot(s)}
                className={`tap-min rounded-control px-1 py-2 text-[0.7rem] font-semibold ${shot === s ? "bg-navy-900 text-cream-50" : "border border-navy-900/15 bg-white text-navy-900"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
