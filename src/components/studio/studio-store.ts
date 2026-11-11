"use client";

import { useSyncExternalStore } from "react";
import type { DepartmentId } from "@/content/departments";

/**
 * Single source of truth for the studio interaction.
 * Both the 3D scene (pointer + camera + lights) and the DOM overlay
 * (viewfinder, department panel, keyboard controls) read from here, so
 * there is exactly one interaction state and no competing animations.
 *
 * Pointer intent is debounced here: hover must dwell briefly before focus
 * changes, and leaving the departments waits longer before returning to
 * the overview. This prevents jitter when the camera move shifts which
 * object is under the cursor.
 *
 * Hover INTENT: a pointer that is merely passing through a zone on its way to
 * another one must not change focus. While a focus change is pending, any
 * pointer movement faster than HOVER_FAST_PX_PER_MS restarts the dwell, so focus
 * is only committed once the pointer slows down or stops on the zone. Without
 * this, crossing Content on the way to Growth focused Content mid-path and
 * Content's panel then covered the Growth zone.
 */
export type StudioPhase = "intro" | "ready";
/** Intro beats, emitted by the GSAP intro timeline for the HTML overlay. */
export type IntroStage = "dark" | "wordmark" | "lights" | "camera" | "reveal" | "done";

export type StudioState = {
  phase: StudioPhase;
  focused: DepartmentId | null;
  /** Department currently under the pointer (immediate, not debounced). Drives the zone highlight. */
  hovered: DepartmentId | null;
  /** Increments on every focus change (viewfinder starts its autofocus search). */
  focusSeq: number;
  /** Department the camera has actually arrived at (set by the focus timeline). */
  locked: DepartmentId | null;
  /** Increments when focus locks: AF confirmation, shutter and sounds fire on this. */
  lockSeq: number;
  introStage: IntroStage;
  /** Bumped when the intro should jump to its end state. */
  skipSeq: number;
};

const initial: StudioState = { phase: "intro", focused: null, hovered: null, focusSeq: 0, locked: null, lockSeq: 0, introStage: "dark", skipSeq: 0 };
let state: StudioState = initial;
const listeners = new Set<() => void>();

function set(patch: Partial<StudioState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

const HOVER_DWELL_MS = 160;
const LEAVE_DELAY_MS = 650;
/** Pointer speed (CSS px per ms, i.e. 500 px/s) above which a hover is "passing through", not "pointing at". */
const HOVER_FAST_PX_PER_MS = 0.5;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;
/** Department whose focus is waiting on the dwell timer (null while a leave is pending or nothing is). */
let pendingFocusId: DepartmentId | null = null;
let lastMove: { x: number; y: number; t: number } | null = null;

function clearPending() {
  if (pendingTimer) clearTimeout(pendingTimer);
  pendingTimer = null;
  pendingFocusId = null;
}

function scheduleFocus(id: DepartmentId) {
  if (pendingTimer) clearTimeout(pendingTimer);
  pendingFocusId = id;
  pendingTimer = setTimeout(() => studio.focus(id), HOVER_DWELL_MS);
}

export const studio = {
  get: () => state,
  subscribe,

  /** Immediate focus (keyboard, tap, buttons). */
  focus(id: DepartmentId) {
    clearPending();
    // Interacting during the intro skips it; the intro timeline jumps to its end state.
    if (state.phase === "intro") set({ skipSeq: state.skipSeq + 1 });
    if (state.focused === id) return;
    set({ focused: id, focusSeq: state.focusSeq + 1, locked: null });
  },

  /** Called by the focus timeline when the camera arrives (or immediately in the lite studio). */
  lock(id: DepartmentId) {
    if (state.focused !== id || state.locked === id) return;
    set({ locked: id, lockSeq: state.lockSeq + 1 });
  },

  setIntroStage(stage: IntroStage) {
    if (state.introStage !== stage) set({ introStage: stage });
  },

  /** Return to the overview of all departments. */
  clear() {
    clearPending();
    if (state.focused !== null) set({ focused: null, locked: null });
  },

  /** Debounced pointer hover entering a department. */
  hoverEnter(id: DepartmentId) {
    if (state.hovered !== id) set({ hovered: id });
    if (state.phase === "intro") return;
    clearPending();
    if (state.focused === id) return;
    lastMove = null;
    scheduleFocus(id);
  },

  /**
   * Pointer movement over a department zone (mouse and pen only). While this department's focus is pending,
   * fast movement means the pointer is passing through, so the dwell starts again.
   */
  hoverMove(id: DepartmentId, x: number, y: number, t: number) {
    const prev = lastMove;
    lastMove = { x, y, t };
    if (!prev || pendingFocusId !== id) return;
    const speed = Math.hypot(x - prev.x, y - prev.y) / Math.max(1, t - prev.t);
    if (speed > HOVER_FAST_PX_PER_MS) scheduleFocus(id);
  },

  /** Debounced pointer leaving every department. */
  hoverLeave() {
    if (state.hovered !== null) set({ hovered: null });
    clearPending();
    lastMove = null;
    if (state.focused === null) return;
    pendingTimer = setTimeout(() => studio.clear(), LEAVE_DELAY_MS);
  },

  /** Cancel a pending leave when the pointer re-enters the focused area. */
  cancelPending: clearPending,

  skipIntro() {
    if (state.phase === "ready") return;
    set({ skipSeq: state.skipSeq + 1 });
  },

  finishIntro() {
    if (state.phase !== "ready" || state.introStage !== "done") set({ phase: "ready", introStage: "done" });
    // A pointer already resting on a department (hover was ignored during the intro) now focuses it.
    if (state.hovered && !state.focused) {
      clearPending();
      scheduleFocus(state.hovered);
    }
  },

  reset() {
    clearPending();
    lastMove = null;
    state = initial;
    listeners.forEach((l) => l());
  },
};

const serverSnapshot: StudioState = state;

export function useStudio<T>(selector: (s: StudioState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(serverSnapshot),
  );
}
