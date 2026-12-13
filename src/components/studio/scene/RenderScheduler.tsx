"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { SceneQuality } from "./scene-context";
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
 * While only ambient content is alive (no camera/light move, nobody moving the
 * pointer) frames are capped at AMBIENT_FPS: the screens redraw at about 5 fps, so
 * rendering faster there only burns GPU. Camera moves and pointer input stay uncapped.
 *
 * Also a lightweight performance monitor: it samples only continuous
 * frames (gaps from resting are ignored) and asks the canvas to step down one
 * quality tier (high to balanced below 40 fps, balanced to lite below 30 fps)
 * after two consecutive slow windows.
 */
const AMBIENT_FPS = 12;
const SLOW_BELOW: Record<SceneQuality, number> = { high: 40, balanced: 30, lite: 0 };

export function RenderScheduler({ quality, onSlow }: { quality: SceneQuality; onSlow: () => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const { reducedMotion } = useSceneSettings();
  const perf = useRef({ frames: 0, time: 0, slowWindows: 0, reported: false });
  const ambient = useRef<{ last: number; timer: ReturnType<typeof setTimeout> | null }>({ last: 0, timer: null });

  // A tier change recompiles shaders and resizes the buffer: measure the new tier from scratch.
  useEffect(() => {
    perf.current = { frames: 0, time: 0, slowWindows: 0, reported: false };
  }, [quality]);
  useEffect(() => () => {
    if (ambient.current.timer) clearTimeout(ambient.current.timer);
  }, []);

  useEffect(() => {
    let lastPointerWake = 0;
    const wake = () => {
      rig.lastWake = performance.now();
      invalidate();
    };
    const wakePointer = () => {
      const now = performance.now();
      if (now - lastPointerWake < 32) return;
      lastPointerWake = now;
      rig.lastWake = now;
      invalidate();
    };
    wake();
    const unsubscribe = studio.subscribe(wake);
    window.addEventListener("pointermove", wakePointer, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", wake);
    return () => {
      unsubscribe();
      window.removeEventListener("pointermove", wakePointer);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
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
    if (animating) {
      invalidate();
    } else if (engaged && !ambient.current.timer) {
      // Ambient only: schedule the next frame instead of rendering back to back.
      const wait = Math.max(0, 1000 / AMBIENT_FPS - (performance.now() - ambient.current.last));
      ambient.current.timer = setTimeout(() => {
        ambient.current.timer = null;
        ambient.current.last = performance.now();
        invalidate();
      }, wait);
    }

    // Performance sampling on UNCAPPED continuous frames only: camera/light moves and live pointer input.
    // Ambient frames are deliberately capped at AMBIENT_FPS, so they would read as "slow" and must restart the window.
    const p = perf.current;
    const uncapped = animating || performance.now() - rig.lastWake < 150;
    if (!uncapped) {
      p.frames = 0;
      p.time = 0;
      return;
    }
    if (p.reported || dt > 0.25) return;
    p.frames += 1;
    p.time += dt;
    if (p.time >= 2) {
      const fps = p.frames / p.time;
      p.slowWindows = fps < SLOW_BELOW[quality] ? p.slowWindows + 1 : 0;
      p.frames = 0;
      p.time = 0;
      if (p.slowWindows >= 2 && quality !== "lite") {
        p.reported = true;
        onSlow();
      }
    }
  });

  return null;
}
