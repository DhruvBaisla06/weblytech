"use client";

import { useEffect, useRef } from "react";
import { studio } from "../studio-store";
import { focusDepartment, killStudioTimelines, playIntro, returnToOverview, skipIntro } from "./animation/studio-timelines";
import { resetRig } from "./rig-state";
import { useSceneSettings } from "./scene-context";

const SEEN_KEY = "webly:intro-seen";

function introSeenThisSession() {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}
function markIntroSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* storage unavailable: the full intro may play again next load */
  }
}

/**
 * MOTION DIRECTOR
 * Bridges the studio store to the GSAP timelines:
 *   - mount: full intro (first visit this session), short lights-up
 *     (returning this session), or nothing (already played this page load);
 *   - skipSeq changes → skipIntro();
 *   - focused changes → focusDepartment() / returnToOverview().
 * Unmount kills every timeline and listener, so navigating away and back
 * never leaves a stuck or duplicated animation.
 */
export function MotionDirector() {
  const { reducedMotion } = useSceneSettings();
  // Read in callbacks without re-running the mount effect when the preference flips.
  const reduced = useRef(reducedMotion);
  useEffect(() => {
    reduced.current = reducedMotion;
    // The preference can resolve after mount: cut any running intro to its end state.
    if (reducedMotion) skipIntro();
  }, [reducedMotion]);

  useEffect(() => {
    const initial = studio.get();
    let lastSkip = initial.skipSeq;
    let lastFocused = initial.focused;

    if (initial.phase === "ready") {
      // Intro already played during this page load (e.g. navigated back): restore the lit state.
      resetRig(true);
      if (initial.focused) focusDepartment(initial.focused, { reducedMotion: true, onLock: () => studio.lock(initial.focused!) });
    } else {
      resetRig(false);
      playIntro({
        reducedMotion: reduced.current,
        returning: introSeenThisSession(),
        onStage: (stage) => studio.setIntroStage(stage),
        onComplete: () => {
          markIntroSeen();
          studio.finishIntro();
        },
      });
      // The visitor interacted before the canvas mounted: skip straight away.
      if (initial.skipSeq > 0) skipIntro();
    }

    const unsubscribe = studio.subscribe(() => {
      const s = studio.get();
      if (s.skipSeq !== lastSkip) {
        lastSkip = s.skipSeq;
        skipIntro();
      }
      if (s.focused !== lastFocused) {
        lastFocused = s.focused;
        const id = s.focused;
        if (id) focusDepartment(id, { reducedMotion: reduced.current, onLock: () => studio.lock(id) });
        else returnToOverview({ reducedMotion: reduced.current });
      }
    });

    return () => {
      unsubscribe();
      killStudioTimelines();
    };
  }, []);

  return null;
}
