"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { track } from "@/lib/analytics";
import { studio, type IntroStage } from "../studio-store";

/**
 * HTML layer of the intro. It follows the beats emitted by the GSAP intro
 * timeline (studio-store `introStage`) instead of keeping its own clock:
 *   dark → wordmark → lights → camera (wordmark fades) → reveal → done
 * It never blocks navigation: the header stays interactive, the wordmark
 * ignores pointer input, and Skip (or Escape) ends the intro at once.
 */
export function IntroOverlay({ playing, stage }: { playing: boolean; stage: IntroStage }) {
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") studio.skipIntro();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing]);

  const showMark = playing && (stage === "wordmark" || stage === "lights");

  return (
    <>
      <AnimatePresence>
        {showMark && (
          <motion.div
            key="mark"
            aria-hidden
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.9 } }}
          >
            <div className="text-center">
              <motion.p
                className="font-display text-5xl text-white sm:text-7xl"
                // transform + blur only: animating letter-spacing would re-layout every frame
                initial={{ opacity: 0, scale: 1.12, filter: "blur(8px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                style={{ letterSpacing: "0.04em" }}
                transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              >
                Webly Tech
              </motion.p>
              <motion.span
                className="mx-auto mt-5 block h-px w-40 origin-center bg-electric-400 shadow-[0_0_12px_rgba(91,140,246,0.9)]"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.5, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {playing && (
          <motion.button
            key="skip"
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.2 } }}
            exit={{ opacity: 0 }}
            onClick={() => {
              studio.skipIntro();
              track("studio_intro_skipped");
            }}
            className="pointer-events-auto absolute bottom-6 right-4 z-20 rounded-control border border-white/20 bg-navy-950/60 px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-white/80 backdrop-blur hover:text-white sm:right-8"
          >
            Skip intro
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
