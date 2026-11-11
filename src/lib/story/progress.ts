/**
 * Horizontal storytelling: pure progress maths.
 *
 * No DOM, no browser globals, no state: every function is deterministic and takes plain numbers, so the behaviour of
 * the scroll-driven layout can be unit-tested without a browser (tests/story-progress.test.ts).
 *
 * Model (desktop "pinned" layout)
 *   A tall section contains a sticky viewport. While the section scrolls past, the viewport stays pinned and the
 *   track inside it is translated sideways. Progress is 0 when the viewport has just pinned and 1 when it is about to
 *   be released, so the page returns to ordinary vertical scrolling by itself.
 *
 * Conventions
 *   - Progress is always a finite number in [0, 1].
 *   - Scenes are 0-based. Scene i is "centred" at progress i / (count - 1); the active scene is the nearest one.
 *   - Invalid input (NaN, Infinity, negative sizes) never throws and never produces NaN.
 */

/** Tolerance so a mathematically exact boundary (for example 0.5 of three scenes) is not lost to floating point. */
const EPSILON = 1e-9;

const isFiniteNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Clamps to [0, 1]. NaN becomes 0; +Infinity becomes 1; -Infinity becomes 0. Never returns -0. */
export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Number of scenes as a whole number of at least 1. Anything invalid counts as a single scene. */
export function normalizeSceneCount(count: number): number {
  if (!isFiniteNumber(count) || count < 1) return 1;
  return Math.floor(count);
}

export type ScrollProgressInput = {
  /** Distance from the viewport's top edge to the section's top edge (element.getBoundingClientRect().top). */
  sectionTop: number;
  /** Total height of the tall section. */
  sectionHeight: number;
  /** Height of the pinned (sticky) viewport inside it. */
  stickyHeight: number;
  /** The sticky element's `top` offset, for example the fixed header height. Default 0. */
  stickyOffset?: number;
};

/**
 * Vertical scroll progress through the pinned range, 0 to 1.
 *
 * The pinned range starts when the section's top reaches the sticky offset and lasts for
 * (sectionHeight - stickyHeight) pixels of scrolling. If there is no range (section no taller than its viewport),
 * the result is a step: 1 once the section has reached the pin line, otherwise 0.
 */
export function scrollProgress({ sectionTop, sectionHeight, stickyHeight, stickyOffset = 0 }: ScrollProgressInput): number {
  if (![sectionTop, sectionHeight, stickyHeight, stickyOffset].every(isFiniteNumber)) return 0;
  const range = sectionHeight - stickyHeight;
  const scrolled = stickyOffset - sectionTop;
  if (!(range > 0)) return scrolled >= 0 ? 1 : 0;
  return clamp01(scrolled / range);
}

/**
 * Horizontal translation (CSS px, zero or negative) of a track at the given progress.
 * The track can only move by its overflow: trackWidth - viewportWidth. A track no wider than its viewport never moves.
 */
export function trackTranslateX(progress: number, trackWidth: number, viewportWidth: number): number {
  if (!isFiniteNumber(trackWidth) || !isFiniteNumber(viewportWidth)) return 0;
  const overflow = Math.max(0, trackWidth - viewportWidth);
  // `0 - x` rather than `-x` so a zero result is +0, never -0.
  return 0 - clamp01(progress) * overflow;
}

/** The scene nearest to the given progress. Always an integer in [0, count - 1]; 0 for a single scene. */
export function sceneIndexAt(progress: number, sceneCount: number): number {
  const count = normalizeSceneCount(sceneCount);
  if (count === 1) return 0;
  const raw = Math.round(clamp01(progress) * (count - 1) + EPSILON);
  return Math.min(count - 1, Math.max(0, raw));
}

/** Progress at which a scene is centred: index / (count - 1). The index is clamped; a single scene is always 0. */
export function sceneProgress(index: number, sceneCount: number): number {
  const count = normalizeSceneCount(sceneCount);
  if (count === 1) return 0;
  const i = isFiniteNumber(index) ? Math.min(count - 1, Math.max(0, Math.round(index))) : 0;
  return i / (count - 1);
}

/** Progress of a natively scrolling (overflow-x) track: scrollLeft over its scrollable range. 0 when it cannot scroll. */
export function nativeProgress(scrollLeft: number, scrollWidth: number, clientWidth: number): number {
  if (![scrollLeft, scrollWidth, clientWidth].every(isFiniteNumber)) return 0;
  const range = scrollWidth - clientWidth;
  if (!(range > 0)) return 0;
  return clamp01(scrollLeft / range);
}

export type SceneTargetInput = {
  /** The section's top edge as a document coordinate (rect.top + window.scrollY). */
  sectionPageTop: number;
  sectionHeight: number;
  stickyHeight: number;
  stickyOffset?: number;
  index: number;
  sceneCount: number;
};

/**
 * The window scroll position (document coordinate) at which a given scene is centred in the pinned layout, for
 * previous/next controls. Returns null when the measurements are invalid, so the caller can simply do nothing.
 */
export function scrollTargetForScene({ sectionPageTop, sectionHeight, stickyHeight, stickyOffset = 0, index, sceneCount }: SceneTargetInput): number | null {
  if (![sectionPageTop, sectionHeight, stickyHeight, stickyOffset].every(isFiniteNumber)) return null;
  const range = Math.max(0, sectionHeight - stickyHeight);
  const pinStart = sectionPageTop - stickyOffset;
  return pinStart + sceneProgress(index, sceneCount) * range;
}
