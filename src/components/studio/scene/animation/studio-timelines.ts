import gsap from "gsap";
import { departments, type DepartmentId } from "@/content/departments";
import { rig } from "../rig-state";
import {
  CAMERA,
  DEPARTMENT_SCENES,
  DEPARTMENT_ORDER,
  FOCUS_LEVEL,
  HOUSE_WHEN_FOCUSED,
  MOTION,
  type CameraPose,
} from "../studio-config";
import type { IntroStage } from "../../studio-store";

/**
 * STUDIO TIMELINES
 * ----------------
 * Named, reusable GSAP sequences for the camera and lighting. These are the
 * ONLY writers of rig.camera, rig.level, rig.rim and rig.house, and only
 * one camera/lighting timeline is alive at a time: starting a new one kills
 * the previous one, and GSAP tweens begin from whatever the current values
 * are. Switching departments mid-move therefore continues smoothly from
 * where the camera and lights actually are: no resets, no fights.
 *
 * Every function honours reduced motion by collapsing durations to zero
 * (a cut instead of a move) while keeping the same end state and callbacks.
 */

let activeTimeline: gsap.core.Timeline | null = null;
let introTimeline: gsap.core.Timeline | null = null;

const tweenTargets = () => [rig.camera.position, rig.camera.look, rig.camera, rig.level, rig.rim, rig];

function replaceActive(tl: gsap.core.Timeline) {
  activeTimeline?.kill();
  activeTimeline = tl;
  return tl;
}

/** Arc: pull the camera back while it travels sideways, then settle. */
function addCameraMove(tl: gsap.core.Timeline, pose: CameraPose, duration: number) {
  const [x, y, z] = pose.position;
  const [lx, ly, lz] = pose.lookAt;
  const travel = Math.abs(rig.camera.position.x - x);
  const peak = Math.min(travel * CAMERA.arc.perMetre, CAMERA.arc.max);
  tl.to(rig.camera.position, { x, y, z, duration, ease: "power3.inOut" }, 0);
  tl.to(rig.camera.look, { x: lx, y: ly, z: lz, duration: duration * 0.92, ease: "power3.inOut" }, 0);
  if (duration > 0 && (peak > 0.05 || rig.camera.arc > 0.05)) {
    tl.to(rig.camera, { arc: peak, duration: duration * 0.45, ease: "sine.out" }, 0);
    tl.to(rig.camera, { arc: 0, duration: duration * 0.55, ease: "sine.inOut" }, duration * 0.45);
  } else {
    tl.set(rig.camera, { arc: 0 }, 0);
  }
}

function levelTargets(focused: DepartmentId | null) {
  return Object.fromEntries(
    DEPARTMENT_ORDER.map((id) => [id, focused === null ? FOCUS_LEVEL.neutral : focused === id ? FOCUS_LEVEL.focused : FOCUS_LEVEL.dimmed]),
  ) as Record<DepartmentId, number>;
}

/* ------------------------------------------------------------------ */

export type FocusOptions = { reducedMotion: boolean; onLock?: () => void };

/**
 * focusDepartment: camera travels to the department's pose; its key level
 * rises while the others and the house lights dim; its rim light comes up
 * as the camera arrives. onLock fires on arrival (AF lock, shutter, sound).
 */
export function focusDepartment(id: DepartmentId, { reducedMotion, onLock }: FocusOptions) {
  const t = MOTION.focus;
  const k = reducedMotion ? 0 : 1;
  const tl = gsap.timeline({ onComplete: onLock });
  addCameraMove(tl, DEPARTMENT_SCENES[id].camera, t.camera * k);
  tl.to(rig.level, { ...levelTargets(id), duration: t.lights * k, ease: "power2.inOut" }, 0);
  tl.to(rig, { house: HOUSE_WHEN_FOCUSED, duration: t.lights * k, ease: "power2.inOut" }, 0);
  const rims = Object.fromEntries(DEPARTMENT_ORDER.map((d) => [d, d === id ? 1 : 0]));
  tl.to(rig.rim, { ...rims, duration: t.rim * k, ease: "sine.inOut" }, t.rimDelay * k);
  return replaceActive(tl);
}

/** returnToOverview: back to the establishing shot with even house lighting. */
export function returnToOverview({ reducedMotion }: { reducedMotion: boolean }) {
  const t = MOTION.overview;
  const k = reducedMotion ? 0 : 1;
  const tl = gsap.timeline();
  addCameraMove(tl, CAMERA.overview, t.camera * k);
  tl.to(rig.level, { ...levelTargets(null), duration: t.lights * k, ease: "power2.inOut" }, 0);
  tl.to(rig, { house: 1, duration: t.lights * k, ease: "power2.inOut" }, 0);
  tl.to(rig.rim, { engineering: 0, content: 0, growth: 0, duration: t.lights * 0.6 * k, ease: "sine.inOut" }, 0);
  return replaceActive(tl);
}

/* ------------------------------------------------------------------ */

export type IntroOptions = {
  reducedMotion: boolean;
  /** Visitor already saw the intro this session: short lights-up only. */
  returning: boolean;
  onStage: (stage: IntroStage) => void;
  onComplete: () => void;
};

/**
 * playIntro: dark, responsive screen → wordmark → practicals strike one
 * department at a time (a brief fluorescent flicker) → camera glides from
 * the high wide into the overview → headline and CTAs. Skippable via
 * skipIntro() (jumps to the end state, firing the remaining stage callbacks).
 */
export function playIntro({ reducedMotion, returning, onStage, onComplete }: IntroOptions) {
  introTimeline?.kill();
  const finish = () => {
    rig.introRunning = false;
    introTimeline = null;
    onStage("done");
    onComplete();
  };

  if (reducedMotion) {
    gsap.set(rig.camera.position, { x: CAMERA.overview.position[0], y: CAMERA.overview.position[1], z: CAMERA.overview.position[2] });
    gsap.set(rig.camera.look, { x: CAMERA.overview.lookAt[0], y: CAMERA.overview.lookAt[1], z: CAMERA.overview.lookAt[2] });
    gsap.set(rig, { house: 1 });
    gsap.set(rig.level, levelTargets(null));
    finish();
    return null;
  }

  rig.introRunning = true;
  const tl = gsap.timeline({ onComplete: finish });

  if (returning) {
    // Camera already at the overview; just bring the lights up.
    gsap.set(rig.camera.position, { x: CAMERA.overview.position[0], y: CAMERA.overview.position[1], z: CAMERA.overview.position[2] });
    gsap.set(rig.camera.look, { x: CAMERA.overview.lookAt[0], y: CAMERA.overview.lookAt[1], z: CAMERA.overview.lookAt[2] });
    const d = MOTION.intro.returning.lights;
    // No wordmark for returning visitors: lights come up and the copy follows.
    tl.to(rig, { house: 1, duration: d, ease: "power2.out" }, 0);
    tl.to(rig.level, { ...levelTargets(null), duration: d, ease: "power2.out" }, 0);
    tl.call(() => onStage("reveal"), [], d * 0.4);
  } else {
    const t = MOTION.intro.full;
    tl.call(() => onStage("wordmark"), [], t.wordmark);
    tl.call(() => onStage("lights"), [], t.lightsAt);
    tl.to(rig, { house: 1, duration: 2.2, ease: "power2.inOut" }, t.lightsAt - 0.2);
    departments.forEach((d, i) => {
      // Practicals strike like fluorescent tubes: a short flicker, then full.
      tl.to(rig.level, { keyframes: { [d.id]: [0.55, 0.12, 0.8, 0.35, 1] }, duration: 0.7, ease: "none" }, t.lightsAt + i * t.lightStagger);
    });
    tl.call(() => onStage("camera"), [], t.cameraAt);
    const [x, y, z] = CAMERA.overview.position;
    const [lx, ly, lz] = CAMERA.overview.lookAt;
    tl.to(rig.camera.position, { x, y, z, duration: t.camera, ease: "power3.inOut" }, t.cameraAt);
    tl.to(rig.camera.look, { x: lx, y: ly, z: lz, duration: t.camera, ease: "power3.inOut" }, t.cameraAt);
    tl.call(() => onStage("reveal"), [], t.revealAt);
  }

  introTimeline = tl;
  return tl;
}

/** Jump the intro to its end state (all remaining stage callbacks fire). */
export function skipIntro() {
  introTimeline?.progress(1);
}

/** True while any camera/lighting tween is running (render scheduler keeps drawing). */
export function isStudioAnimating() {
  return rig.introRunning || tweenTargets().some((t) => gsap.isTweening(t));
}

/** Kill every studio timeline (component unmount / navigation away). */
export function killStudioTimelines() {
  activeTimeline?.kill();
  activeTimeline = null;
  introTimeline?.kill();
  introTimeline = null;
  rig.introRunning = false;
  gsap.killTweensOf(tweenTargets());
}
