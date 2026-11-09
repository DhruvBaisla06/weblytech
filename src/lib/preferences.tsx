"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { sound } from "@/lib/sound/controller";

/**
 * Visitor preferences: sound (off by default) and reduced motion.
 * Reduced motion starts from the OS setting; the in-site toggle overrides it.
 * Persisted in localStorage as a per-visitor convenience only.
 */
type MotionPref = "system" | "reduced" | "full";

type Preferences = {
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  motionPref: MotionPref;
  setMotionPref: (v: MotionPref) => void;
  /** Resolved value components should actually use. */
  reducedMotion: boolean;
};

const PreferencesContext = createContext<Preferences | null>(null);

const SOUND_KEY = "webly:sound";
const MOTION_KEY = "webly:motion";

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: preference lasts for this page view only */
  }
}

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [soundEnabled, setSound] = useState(false);
  const [motionPref, setMotion] = useState<MotionPref>("system");
  const [systemReduced, setSystemReduced] = useState(false);

  useEffect(() => {
    // Hydrate stored preferences after mount to keep SSR output stable.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (safeGet(SOUND_KEY) === "on") {
      // A returning visitor's choice is remembered, but audio still waits for a fresh gesture.
      setSound(true);
      sound.setEnabled(true);
    }
    const m = safeGet(MOTION_KEY);
    if (m === "reduced" || m === "full") setMotion(m);
    /* eslint-enable react-hooks/set-state-in-effect */

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const reducedMotion = motionPref === "reduced" || (motionPref === "system" && systemReduced);

  useEffect(() => {
    document.documentElement.dataset.motion = reducedMotion ? "reduced" : "full";
  }, [reducedMotion]);

  const setSoundEnabled = useCallback((v: boolean) => {
    // Called from the mute button's click: the controller can unlock audio inside this gesture.
    sound.setEnabled(v);
    setSound(v);
    safeSet(SOUND_KEY, v ? "on" : "off");
  }, []);

  const setMotionPref = useCallback((v: MotionPref) => {
    setMotion(v);
    safeSet(MOTION_KEY, v);
  }, []);

  const value = useMemo(
    () => ({ soundEnabled, setSoundEnabled, motionPref, setMotionPref, reducedMotion }),
    [soundEnabled, setSoundEnabled, motionPref, setMotionPref, reducedMotion],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): Preferences {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used inside PreferencesProvider");
  return ctx;
}
