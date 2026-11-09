"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { studio } from "../studio-store";
import { isStudioAnimating } from "./animation/studio-timelines";
import { rig } from "./rig-state";
import { useSceneSettings } from "./scene-context";
import { IDLE_REST_MS } from "./studio-config";

/**
 * RENDER SCHEDULER (canvas runs with frameloop="demand")
 *
 * Renders continuously only while something is actually changing:
 *   - a GSAP camera/lighting timeline is running (intro, focus, overview),
 *   - the pointer parallax or zone highlights are still easing,
 *   - the visitor interacted within the last IDLE_REST_MS (ambient screen
 *     content and funnel particles stay alive while someone is engaged).
 * Otherwise the scene rests on its last frame and uses no GPU time.
 * Any pointer move, key, scroll or studio-state change wakes it again.
 *
 * Also a lightweight performance monitor: it samples only continuous
 * frames (gaps from resting are ignored) and asks the canvas to drop to
 * the balanced quality tier after two consecutive slow windows.
 */
export function RenderScheduler({ onSlow }: { onSlow: () => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const { reducedMotion } = useSceneSettings();
  const perf = useRef({ frames: 0, time: 0, slowWindows: 0, reported: false });

  useEffect(() => {
    const wake = () => {
      rig.lastWake = performance.now();
      invalidate();
    };
    wake();
    const unsubscribe = studio.subscribe(wake);
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);
    window.addEventListener("scroll", wake, { passive: true });
    return () => {
      unsubscribe();
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("scroll", wake);
    };
  }, [invalidate]);

  useFrame((_, dt) => {
    if (process.env.NODE_ENV !== "production") {
      // Dev-only instrumentation used by browser QA to verify the scene rests.
      // Stored on the DOM (not window) so isolated-world test drivers can read it.
      const root = document.documentElement;
      root.dataset.studioFrames = String(Number(root.dataset.studioFrames ?? 0) + 1);
    }
    const animating =
      isStudioAnimating() ||
      !rig.parallaxSettled ||
      !rig.highlightSettled.engineering ||
      !rig.highlightSettled.content ||
      !rig.highlightSettled.growth;
    const engaged = !reducedMotion && performance.now() - rig.lastWake < IDLE_REST_MS;
    if (animating || engaged) invalidate();

    // Performance sampling on continuous frames only.
    const p = perf.current;
    if (p.reported || dt > 0.25) return;
    p.frames += 1;
    p.time += dt;
    if (p.time >= 2) {
      const fps = p.frames / p.time;
      p.slowWindows = fps < 40 ? p.slowWindows + 1 : 0;
      p.frames = 0;
      p.time = 0;
      if (p.slowWindows >= 2) {
        p.reported = true;
        onSlow();
      }
    }
  });

  return null;
}
