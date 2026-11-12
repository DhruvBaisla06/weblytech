"use client";

import { useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { usePreferences } from "@/lib/preferences";

const DURATION = 30; // seconds of programme

/** Clip labels need 4.5:1 on their translucent colour: bright clips (green, amber) take dark text, the rest light text. */
const clipText = (color: string) => ([1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0) > 150 ? "text-navy-950" : "text-white/90");

type Clip = { start: number; end: number; label: string; color: string; look?: string };
type Track = { name: string; clips: Clip[] };

const tracks: Track[] = [
  {
    name: "V2 · Titles",
    clips: [
      { start: 1, end: 5, label: "Title", color: "#8b5cf6" },
      { start: 25, end: 30, label: "End card", color: "#8b5cf6" },
    ],
  },
  {
    name: "V1 · Video",
    clips: [
      { start: 0, end: 7, label: "Product hero", color: "#5b8cf6", look: "linear-gradient(135deg,#1d4fd0,#7dd3fc)" },
      { start: 7, end: 14, label: "Interview", color: "#5b8cf6", look: "linear-gradient(135deg,#3a2c1c,#c08a4a)" },
      { start: 14, end: 20, label: "Lifestyle", color: "#5b8cf6", look: "linear-gradient(135deg,#2f4a34,#d8cbb0)" },
      { start: 20, end: 30, label: "Product detail", color: "#5b8cf6", look: "linear-gradient(135deg,#0a0f1e,#5b8cf6)" },
    ],
  },
  { name: "A1 · Voice", clips: [{ start: 6.5, end: 20, label: "Interview VO", color: "#34d399" }] },
  { name: "A2 · Music", clips: [{ start: 0, end: 30, label: "Score", color: "#f5b544" }] },
];

const tc = (s: number) => {
  const frames = Math.floor((s % 1) * 24);
  const sec = Math.floor(s);
  return `00:00:${String(sec).padStart(2, "0")}:${String(frames).padStart(2, "0")}`;
};

/** Editing timeline with a working playhead: play, pause and scrub. */
export function EditingTimeline() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const { reducedMotion } = usePreferences();
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const shouldPlay = playing || (inView && !userPaused && !reducedMotion);

  useEffect(() => {
    if (!shouldPlay) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTime((t) => (t + dt) % DURATION);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [shouldPlay]);

  const current = tracks[1].clips.find((c) => time >= c.start && time < c.end) ?? tracks[1].clips[0];
  const title = tracks[0].clips.find((c) => time >= c.start && time < c.end);

  const scrub = (clientX: number, el: HTMLElement) => {
    const rect = el.getBoundingClientRect();
    const x = Math.min(Math.max(clientX - rect.left, 0), rect.width);
    setTime((x / rect.width) * DURATION);
  };

  return (
    <div ref={ref} className="overflow-hidden rounded-sm bg-[#121212] text-white">
      <div className="grid gap-px bg-white/5 md:grid-cols-[1fr_1.6fr_1fr]">
        <div className="hidden bg-[#161616] p-3 md:block">
          <p className="font-mono text-[0.65rem] uppercase text-white/55">Bins</p>
          <ul className="mt-2 space-y-1.5 text-xs text-white/70">
            {["A-cam selects", "B-cam selects", "Interview", "Music", "Graphics"].map((b) => (
              <li key={b} className="rounded bg-white/5 px-2 py-1">
                ▸ {b}
              </li>
            ))}
          </ul>
        </div>
        <div className="bg-[#161616] p-3">
          <div className="relative aspect-video overflow-hidden rounded-sm" style={{ background: current.look }}>
            <span className="absolute bottom-2 left-2 font-mono text-[0.65rem] text-white/80">{current.label}</span>
            {title && (
              <span className="absolute inset-0 grid place-items-center font-display text-2xl text-white drop-shadow">
                {title.label === "Title" ? "Made to be seen." : "Webly Tech"}
              </span>
            )}
          </div>
          <div className="mt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (shouldPlay) {
                  setPlaying(false);
                  setUserPaused(true);
                } else {
                  setPlaying(true);
                }
              }}
              className="tap-min rounded bg-white/10 px-3 py-1 font-mono text-xs hover:bg-white/20"
              aria-label={shouldPlay ? "Pause timeline" : "Play timeline"}
            >
              {shouldPlay ? "❚❚ Pause" : "▶ Play"}
            </button>
            <span className="font-mono text-xs tabular-nums text-signal-amber" aria-live="off">
              {tc(time)}
            </span>
          </div>
        </div>
        <div className="hidden bg-[#161616] p-3 md:block">
          <p className="font-mono text-[0.65rem] uppercase text-white/55">Colour</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {["Lift", "Gamma", "Gain"].map((w) => (
              <div key={w} className="text-center">
                <div className="mx-auto h-12 w-12 rounded-full border border-white/20 bg-[radial-gradient(circle,#444,#111)]" />
                <p className="mt-1 text-[0.6rem] text-white/50">{w}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* tracks */}
      <div className="relative border-t border-white/10 p-3">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Timeline position"
          aria-valuemin={0}
          aria-valuemax={DURATION}
          aria-valuenow={Math.round(time)}
          aria-valuetext={tc(time)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") setTime((t) => Math.min(t + 1, DURATION - 0.01));
            if (e.key === "ArrowLeft") setTime((t) => Math.max(t - 1, 0));
          }}
          onPointerDown={(e) => {
            const el = e.currentTarget;
            el.setPointerCapture(e.pointerId);
            setPlaying(false);
            setUserPaused(true);
            scrub(e.clientX, el);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e.clientX, e.currentTarget);
          }}
          className="relative ml-20 cursor-ew-resize space-y-1.5 sm:ml-24"
        >
          {tracks.map((tr) => (
            <div key={tr.name} className="relative h-7 rounded-sm bg-white/4">
              <span className="absolute -left-20 top-1/2 w-18 -translate-y-1/2 truncate font-mono text-[0.6rem] text-white/55 sm:-left-24 sm:w-22">
                {tr.name}
              </span>
              {tr.clips.map((c) => (
                <span
                  key={c.label + c.start}
                  className={`absolute top-0.5 bottom-0.5 overflow-hidden rounded-sm px-1.5 text-[0.6rem] leading-6 ${clipText(c.color)}`}
                  style={{ left: `${(c.start / DURATION) * 100}%`, width: `${((c.end - c.start) / DURATION) * 100}%`, background: `${c.color}b3` }}
                >
                  {c.label}
                </span>
              ))}
            </div>
          ))}
          <span aria-hidden className="pointer-events-none absolute -top-2 bottom-0 w-px bg-signal-red" style={{ left: `${(time / DURATION) * 100}%` }}>
            <span className="absolute -left-1.5 -top-0.5 h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent border-t-signal-red" />
          </span>
        </div>
        <p className="mt-3 text-[0.68rem] text-white/55">Drag across the tracks to scrub, or use the arrow keys.</p>
      </div>
    </div>
  );
}
