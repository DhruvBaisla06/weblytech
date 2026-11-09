"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { departmentById, type DepartmentId } from "@/content/departments";
import { usePreferences } from "@/lib/preferences";

function Timecode({ running }: { running: boolean }) {
  const [frames, setFrames] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setFrames((f) => f + 6), 250);
    return () => clearInterval(id);
  }, [running]);
  const fps = 24;
  const s = Math.floor(frames / fps);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <span className="tabular-nums">
      {pad(Math.floor(s / 3600))}:{pad(Math.floor(s / 60) % 60)}:{pad(s % 60)}:{pad(frames % fps)}
    </span>
  );
}

function Corner({ className }: { className: string }) {
  return <span aria-hidden className={`absolute h-6 w-6 border-white/55 sm:h-9 sm:w-9 ${className}`} />;
}

/**
 * Camera viewfinder overlay (Framer Motion owns all of it).
 *   focus starts  → AF box appears and "hunts" (searching state)
 *   focus LOCKS   → box snaps and turns electric blue, "AF LOCK", a brief
 *                   partial shutter blink and a soft flash (lockSeq from the
 *                   camera timeline, so it lands when the camera arrives)
 * Sounds are not played here (see useStudioSoundscape). Decorative only:
 * aria-hidden, never intercepts pointer input. Reduced motion: no hunting,
 * no shutter; the box simply changes state.
 */
export function Viewfinder({
  focused,
  locked,
  focusSeq,
  lockSeq,
  visible,
}: {
  focused: DepartmentId | null;
  locked: boolean;
  focusSeq: number;
  lockSeq: number;
  visible: boolean;
}) {
  const { reducedMotion } = usePreferences();
  const dept = focused ? departmentById(focused) : null;

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${visible ? "opacity-100" : "opacity-0"}`}
    >
      {/* frame corners */}
      <div className="absolute inset-x-4 top-[calc(var(--header-h)+0.75rem)] bottom-28 sm:inset-x-8 sm:bottom-32">
        <Corner className="left-0 top-0 border-l-2 border-t-2" />
        <Corner className="right-0 top-0 border-r-2 border-t-2" />
        <Corner className="bottom-0 left-0 border-b-2 border-l-2" />
        <Corner className="bottom-0 right-0 border-b-2 border-r-2" />

        {/* top status row */}
        <div className="absolute left-10 right-10 top-1 hidden items-center justify-between font-mono text-[0.68rem] tracking-[0.12em] text-white/70 sm:flex sm:left-14 sm:right-14">
          <span className="flex items-center gap-2">
            <span className="animate-rec inline-block h-2 w-2 rounded-full bg-signal-red" />
            REC
            <span className="ml-3 text-white/50">CAM A</span>
          </span>
          <Timecode running={visible && !reducedMotion} />
          <span>4K · 24 FPS · 180°</span>
        </div>

        {/* centre crosshair (overview) */}
        <AnimatePresence>
          {!dept && (
            <motion.span
              key="cross"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="absolute left-1/2 top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2"
            >
              <span className="absolute left-1/2 top-0 h-full w-px bg-white/60" />
              <span className="absolute left-0 top-1/2 h-px w-full bg-white/60" />
            </motion.span>
          )}
        </AnimatePresence>

        {/* autofocus box: one element per focus event, two states */}
        <AnimatePresence mode="wait">
          {dept && (
            <motion.div
              key={`af-${focusSeq}`}
              className="absolute left-1/2 top-1/2 h-28 w-40 -translate-x-1/2 -translate-y-1/2 sm:h-36 sm:w-56"
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, scale: 1.35 }}
              animate={
                reducedMotion
                  ? { opacity: 1 }
                  : locked
                    ? {
                        opacity: 1,
                        scale: 1,
                        // per-property transitions: only scale springs; opacity must never repeat or overshoot
                        transition: { scale: { type: "spring", stiffness: 520, damping: 24 }, opacity: { duration: 0.15 } },
                      }
                    : {
                        opacity: 1,
                        scale: [1.12, 0.97, 1.05, 0.99],
                        transition: {
                          scale: { duration: 1.1, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" },
                          opacity: { duration: 0.2 },
                        },
                      }
              }
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
            >
              <div
                className={`absolute inset-0 rounded-sm border-2 shadow-[0_0_0_1px_rgba(0,0,0,0.35),inset_0_0_0_1px_rgba(0,0,0,0.35)] transition-colors duration-200 ${locked ? "border-electric-400" : "border-white/80"}`}
              />
              <span
                className={`absolute -top-7 left-0 rounded-control bg-navy-950/90 px-1.5 py-0.5 font-mono text-[0.68rem] tracking-[0.14em] backdrop-blur-sm text-white`}
              >
                {locked ? (
                  <>
                    <span className="text-electric-400">●</span> AF LOCK
                  </>
                ) : (
                  "AF ···"
                )}
              </span>
              <span className="absolute -bottom-7 right-0 rounded-control bg-navy-950/90 px-1.5 py-0.5 font-mono text-[0.68rem] tracking-[0.14em] text-white/80 backdrop-blur-sm">
                {dept.index} · {dept.shortName.toUpperCase()}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* shutter: a brief partial blade blink plus a soft flash, on lock only */}
      {!reducedMotion && (
        <AnimatePresence>
          {dept && locked && lockSeq > 0 && (
            <motion.div key={`shutter-${lockSeq}`} className="absolute inset-0" exit={{ opacity: 0 }}>
              {(["top-0", "bottom-0"] as const).map((edge) => (
                <motion.div
                  key={edge}
                  className={`absolute inset-x-0 ${edge} bg-black/85`}
                  initial={{ height: "0%" }}
                  animate={{ height: ["0%", "22%", "0%"] }}
                  transition={{ duration: 0.2, times: [0, 0.45, 1], ease: [0.7, 0, 0.3, 1] }}
                />
              ))}
              <motion.div
                className="absolute inset-0 bg-white"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 0.12, 0] }}
                transition={{ delay: 0.1, duration: 0.3 }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
