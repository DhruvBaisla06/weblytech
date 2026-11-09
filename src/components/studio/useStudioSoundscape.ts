"use client";

import { useEffect } from "react";
import type { DepartmentId } from "@/content/departments";
import { sound } from "@/lib/sound/controller";
import { studio } from "./studio-store";

/**
 * Connects studio events to the sound controller. Sounds play only if the
 * visitor has enabled them; every call is otherwise a no-op.
 *
 * - Ambience while the studio is mounted.
 * - On focus LOCK (camera arrived): AF blip, then shutter. Interrupted
 *   focus moves never lock, so rapid switching cannot stack sounds.
 * - While a department is locked, a restrained activity loop:
 *     engineering → short typing bursts with long pauses
 *     content     → an occasional timeline scrub
 *     growth      → a rare "new lead" chime
 * All timers are cleared on change and on unmount.
 */
export function useStudioSoundscape() {
  useEffect(() => {
    sound.setAmbience(true);
    let lastLockSeq = studio.get().lockSeq;
    let loopDept: DepartmentId | null = null;
    // Two timer pools: one-shot effects (shutter after the AF blip) must not be
    // cancelled when the department activity loop restarts on the same lock.
    const loopTimers = new Set<ReturnType<typeof setTimeout>>();
    const sfxTimers = new Set<ReturnType<typeof setTimeout>>();
    const schedule = (pool: Set<ReturnType<typeof setTimeout>>, ms: number, fn: () => void) => {
      const id = setTimeout(() => {
        pool.delete(id);
        fn();
      }, ms);
      pool.add(id);
    };
    const later = (ms: number, fn: () => void) => schedule(loopTimers, ms, fn);
    const clearPool = (pool: Set<ReturnType<typeof setTimeout>>) => {
      pool.forEach(clearTimeout);
      pool.clear();
    };
    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    const loops: Record<DepartmentId, () => void> = {
      engineering: () => {
        const keys = Math.round(rand(3, 8));
        let at = 0;
        for (let i = 0; i < keys; i++) {
          at += rand(70, 150);
          later(at, () => sound.play("key", { volume: rand(0.6, 1) }));
        }
        later(at + rand(1800, 4200), loops.engineering);
      },
      content: () => {
        sound.play("edit");
        later(rand(3500, 6500), loops.content);
      },
      growth: () => {
        sound.play("notify");
        later(rand(9000, 14000), loops.growth);
      },
    };

    const unsubscribe = studio.subscribe(() => {
      const s = studio.get();
      if (s.lockSeq !== lastLockSeq) {
        lastLockSeq = s.lockSeq;
        sound.play("focus");
        clearPool(sfxTimers);
        schedule(sfxTimers, 110, () => sound.play("shutter"));
      }
      if (s.locked !== loopDept) {
        clearPool(loopTimers);
        loopDept = s.locked;
        if (loopDept) later(900, loops[loopDept]);
      }
    });

    return () => {
      unsubscribe();
      clearPool(loopTimers);
      clearPool(sfxTimers);
      sound.setAmbience(false);
    };
  }, []);
}
