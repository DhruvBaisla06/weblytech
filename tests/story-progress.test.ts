import { describe, expect, it } from "vitest";
import {
  clamp01,
  nativeProgress,
  normalizeSceneCount,
  sceneIndexAt,
  sceneProgress,
  scrollProgress,
  scrollTargetForScene,
  trackTranslateX,
} from "@/lib/story/progress";

/**
 * Pure maths behind the horizontal storytelling engine (src/lib/story/progress.ts).
 * A section of 4000px with an 800px sticky viewport has a pinned range of 3200px.
 */
const SECTION = { sectionHeight: 4000, stickyHeight: 800 };

const every = (fn: (v: number) => unknown, values: number[]) => values.map((v) => fn(v));
const bad = [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];

describe("clamp01", () => {
  it("passes through values in range", () => {
    expect(clamp01(0)).toBe(0);
    expect(clamp01(0.25)).toBe(0.25);
    expect(clamp01(1)).toBe(1);
  });
  it("clamps below and above the range", () => {
    expect(clamp01(-0.0001)).toBe(0);
    expect(clamp01(-50)).toBe(0);
    expect(clamp01(1.0001)).toBe(1);
    expect(clamp01(99)).toBe(1);
  });
  it("handles NaN and infinities without producing NaN", () => {
    expect(clamp01(Number.NaN)).toBe(0);
    expect(clamp01(Number.POSITIVE_INFINITY)).toBe(1);
    expect(clamp01(Number.NEGATIVE_INFINITY)).toBe(0);
  });
  it("never returns negative zero", () => {
    expect(Object.is(clamp01(-0), 0)).toBe(true);
  });
});

describe("normalizeSceneCount", () => {
  it("keeps whole counts and floors fractions", () => {
    expect(normalizeSceneCount(5)).toBe(5);
    expect(normalizeSceneCount(3.9)).toBe(3);
  });
  it("treats zero, negative and invalid counts as one scene", () => {
    for (const v of [0, -4, 0.5, ...bad]) expect(normalizeSceneCount(v)).toBe(1);
  });
});

describe("scrollProgress", () => {
  it("is 0 at the start of the pinned range", () => {
    expect(scrollProgress({ ...SECTION, sectionTop: 0 })).toBe(0);
  });
  it("is 0.5 at the midpoint", () => {
    expect(scrollProgress({ ...SECTION, sectionTop: -1600 })).toBe(0.5);
  });
  it("is 1 at the end of the range", () => {
    expect(scrollProgress({ ...SECTION, sectionTop: -3200 })).toBe(1);
  });
  it("clamps before the section reaches the pin line and after it is released", () => {
    expect(scrollProgress({ ...SECTION, sectionTop: 600 })).toBe(0);
    expect(scrollProgress({ ...SECTION, sectionTop: -5000 })).toBe(1);
  });
  it("starts when the section reaches the sticky offset (fixed header)", () => {
    const input = { ...SECTION, stickyOffset: 72 };
    expect(scrollProgress({ ...input, sectionTop: 72 })).toBe(0);
    expect(scrollProgress({ ...input, sectionTop: 73 })).toBe(0);
    expect(scrollProgress({ ...input, sectionTop: 72 - 1600 })).toBe(0.5);
    expect(scrollProgress({ ...input, sectionTop: 72 - 3200 })).toBe(1);
  });
  it("moves linearly between the ends", () => {
    expect(scrollProgress({ ...SECTION, sectionTop: -800 })).toBeCloseTo(0.25, 12);
    expect(scrollProgress({ ...SECTION, sectionTop: -2400 })).toBeCloseTo(0.75, 12);
  });
  it("never leaves [0, 1] for any scroll position", () => {
    for (let top = 1000; top >= -6000; top -= 137) {
      const p = scrollProgress({ ...SECTION, sectionTop: top });
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(1);
    }
  });
  it("behaves as a step when the section has no scroll range", () => {
    expect(scrollProgress({ sectionHeight: 800, stickyHeight: 800, sectionTop: 10 })).toBe(0);
    expect(scrollProgress({ sectionHeight: 800, stickyHeight: 800, sectionTop: 0 })).toBe(1);
    expect(scrollProgress({ sectionHeight: 800, stickyHeight: 800, sectionTop: -10 })).toBe(1);
    // A section shorter than its viewport: negative range.
    expect(scrollProgress({ sectionHeight: 300, stickyHeight: 800, sectionTop: -10 })).toBe(1);
  });
  it("returns 0 for zero heights and for invalid measurements", () => {
    expect(scrollProgress({ sectionHeight: 0, stickyHeight: 0, sectionTop: 5 })).toBe(0);
    for (const v of bad) {
      expect(scrollProgress({ ...SECTION, sectionTop: v })).toBe(0);
      expect(scrollProgress({ sectionTop: 0, sectionHeight: v, stickyHeight: 800 })).toBe(0);
      expect(scrollProgress({ sectionTop: 0, sectionHeight: 4000, stickyHeight: v })).toBe(0);
      expect(scrollProgress({ ...SECTION, sectionTop: 0, stickyOffset: v })).toBe(0);
    }
  });
  it("is deterministic", () => {
    const a = scrollProgress({ ...SECTION, sectionTop: -1234.5 });
    expect(scrollProgress({ ...SECTION, sectionTop: -1234.5 })).toBe(a);
  });
});

describe("trackTranslateX", () => {
  it("is 0 at the start, the full overflow at the end, half at the midpoint", () => {
    // 5 scenes of 1000px in a 1000px viewport: overflow 4000.
    expect(trackTranslateX(0, 5000, 1000)).toBe(0);
    expect(trackTranslateX(0.5, 5000, 1000)).toBe(-2000);
    expect(trackTranslateX(1, 5000, 1000)).toBe(-4000);
  });
  it("clamps progress outside [0, 1]", () => {
    expect(trackTranslateX(-1, 5000, 1000)).toBe(0);
    expect(trackTranslateX(3, 5000, 1000)).toBe(-4000);
  });
  it("never moves a track that fits its viewport", () => {
    expect(trackTranslateX(1, 1000, 1000)).toBe(0);
    expect(trackTranslateX(1, 600, 1000)).toBe(0);
  });
  it("returns zero for zero-width and invalid sizes", () => {
    expect(trackTranslateX(1, 0, 0)).toBe(0);
    expect(trackTranslateX(1, 0, 1000)).toBe(0);
    for (const v of bad) {
      expect(trackTranslateX(1, v, 1000)).toBe(0);
      expect(trackTranslateX(1, 5000, v)).toBe(0);
    }
    expect(trackTranslateX(Number.NaN, 5000, 1000)).toBe(0);
  });
  it("never returns negative zero or NaN", () => {
    for (const out of every((p) => trackTranslateX(p, 5000, 1000), [0, -0, Number.NaN, -1])) {
      expect(Object.is(out, 0)).toBe(true);
    }
    expect(Number.isNaN(trackTranslateX(0.3, 5000, 1000))).toBe(false);
  });
  it("is linear in progress", () => {
    expect(trackTranslateX(0.25, 5000, 1000)).toBe(-1000);
    expect(trackTranslateX(0.75, 5000, 1000)).toBe(-3000);
  });
});

describe("sceneIndexAt", () => {
  it("returns 0 for a single scene at every progress", () => {
    for (const p of [0, 0.3, 1, -2, 5, Number.NaN]) expect(sceneIndexAt(p, 1)).toBe(0);
  });
  it("returns 0 for invalid counts (treated as one scene)", () => {
    for (const c of [0, -3, ...bad]) expect(sceneIndexAt(0.9, c)).toBe(0);
  });
  it("maps the ends to the first and last scene", () => {
    expect(sceneIndexAt(0, 5)).toBe(0);
    expect(sceneIndexAt(1, 5)).toBe(4);
    expect(sceneIndexAt(-1, 5)).toBe(0);
    expect(sceneIndexAt(2, 5)).toBe(4);
  });
  it("centres each scene at index / (count - 1)", () => {
    for (let count = 2; count <= 9; count++) {
      for (let i = 0; i < count; i++) expect(sceneIndexAt(i / (count - 1), count)).toBe(i);
    }
  });
  it("switches exactly at the midpoint between two scenes (rounding up)", () => {
    // Two scenes: boundary at 0.5.
    expect(sceneIndexAt(0.4999, 2)).toBe(0);
    expect(sceneIndexAt(0.5, 2)).toBe(1);
    // Three scenes: boundaries at 0.25 and 0.75.
    expect(sceneIndexAt(0.2499, 3)).toBe(0);
    expect(sceneIndexAt(0.25, 3)).toBe(1);
    expect(sceneIndexAt(0.7499, 3)).toBe(1);
    expect(sceneIndexAt(0.75, 3)).toBe(2);
    // Five scenes: boundaries at 0.125, 0.375, 0.625, 0.875.
    expect(sceneIndexAt(0.125, 5)).toBe(1);
    expect(sceneIndexAt(0.375, 5)).toBe(2);
    expect(sceneIndexAt(0.625, 5)).toBe(3);
    expect(sceneIndexAt(0.875, 5)).toBe(4);
    expect(sceneIndexAt(0.874, 5)).toBe(3);
  });
  it("survives floating-point error at a boundary", () => {
    // 0.1 + 0.2 is 0.30000000000000004; 0.35 * 2 style products land just below .5 in binary.
    expect(sceneIndexAt(0.1 + 0.2, 2)).toBe(0);
    expect(sceneIndexAt(0.5 - 1e-12, 2)).toBe(1); // within tolerance of the exact boundary
    expect(sceneIndexAt(0.5 - 1e-6, 2)).toBe(0); // clearly below it
    expect(sceneIndexAt(1 / 3, 4)).toBe(1);
    expect(sceneIndexAt(2 / 3, 4)).toBe(2);
    expect(sceneIndexAt(0.1 * 3, 4)).toBe(1);
  });
  it("floors fractional counts and returns an integer inside range", () => {
    expect(sceneIndexAt(1, 3.9)).toBe(2);
    for (let count = 1; count <= 12; count++) {
      for (let p = -0.5; p <= 1.5; p += 0.013) {
        const i = sceneIndexAt(p, count);
        expect(Number.isInteger(i)).toBe(true);
        expect(i).toBeGreaterThanOrEqual(0);
        expect(i).toBeLessThanOrEqual(count - 1);
      }
    }
  });
  it("is monotonic in progress", () => {
    let previous = 0;
    for (let p = 0; p <= 1; p += 0.001) {
      const i = sceneIndexAt(p, 6);
      expect(i).toBeGreaterThanOrEqual(previous);
      previous = i;
    }
  });
});

describe("sceneProgress", () => {
  it("is 0 for a single scene", () => {
    expect(sceneProgress(0, 1)).toBe(0);
    expect(sceneProgress(3, 1)).toBe(0);
  });
  it("places scenes evenly from 0 to 1", () => {
    expect(sceneProgress(0, 5)).toBe(0);
    expect(sceneProgress(1, 5)).toBe(0.25);
    expect(sceneProgress(2, 5)).toBe(0.5);
    expect(sceneProgress(4, 5)).toBe(1);
  });
  it("clamps the index and tolerates invalid input", () => {
    expect(sceneProgress(-3, 5)).toBe(0);
    expect(sceneProgress(99, 5)).toBe(1);
    expect(sceneProgress(Number.NaN, 5)).toBe(0);
    expect(sceneProgress(2, Number.NaN)).toBe(0);
    expect(sceneProgress(1.6, 5)).toBe(0.5);
  });
  it("round-trips with sceneIndexAt", () => {
    for (let count = 1; count <= 10; count++) {
      for (let i = 0; i < count; i++) expect(sceneIndexAt(sceneProgress(i, count), count)).toBe(i);
    }
  });
});

describe("nativeProgress", () => {
  it("is scrollLeft over the scrollable range", () => {
    expect(nativeProgress(0, 2000, 1000)).toBe(0);
    expect(nativeProgress(500, 2000, 1000)).toBe(0.5);
    expect(nativeProgress(1000, 2000, 1000)).toBe(1);
  });
  it("clamps overscroll and negative values", () => {
    expect(nativeProgress(-40, 2000, 1000)).toBe(0);
    expect(nativeProgress(1500, 2000, 1000)).toBe(1);
  });
  it("is 0 when nothing can scroll, and for invalid input", () => {
    expect(nativeProgress(0, 1000, 1000)).toBe(0);
    expect(nativeProgress(10, 800, 1000)).toBe(0);
    expect(nativeProgress(0, 0, 0)).toBe(0);
    for (const v of bad) {
      expect(nativeProgress(v, 2000, 1000)).toBe(0);
      expect(nativeProgress(0, v, 1000)).toBe(0);
      expect(nativeProgress(0, 2000, v)).toBe(0);
    }
  });
});

describe("scrollTargetForScene", () => {
  const base = { sectionPageTop: 1000, sectionHeight: 4000, stickyHeight: 800, stickyOffset: 72, sceneCount: 5 };
  it("targets the pin start for the first scene and the end of the range for the last", () => {
    expect(scrollTargetForScene({ ...base, index: 0 })).toBe(1000 - 72);
    expect(scrollTargetForScene({ ...base, index: 4 })).toBe(1000 - 72 + 3200);
    expect(scrollTargetForScene({ ...base, index: 2 })).toBe(1000 - 72 + 1600);
  });
  it("agrees with scrollProgress and sceneIndexAt (scroll there, land on that scene)", () => {
    for (let i = 0; i < 5; i++) {
      const target = scrollTargetForScene({ ...base, index: i });
      expect(target).not.toBeNull();
      const sectionTop = base.sectionPageTop - (target as number); // rect.top at that scroll position
      const p = scrollProgress({ sectionTop, sectionHeight: base.sectionHeight, stickyHeight: base.stickyHeight, stickyOffset: base.stickyOffset });
      expect(sceneIndexAt(p, base.sceneCount)).toBe(i);
    }
  });
  it("handles a single scene", () => {
    expect(scrollTargetForScene({ ...base, index: 0, sceneCount: 1 })).toBe(1000 - 72);
    expect(scrollTargetForScene({ ...base, index: 5, sceneCount: 1 })).toBe(1000 - 72);
  });
  it("has no range to travel when the section is not taller than its viewport", () => {
    expect(scrollTargetForScene({ ...base, sectionHeight: 800, index: 3 })).toBe(1000 - 72);
  });
  it("returns null for invalid measurements", () => {
    for (const v of bad) {
      expect(scrollTargetForScene({ ...base, sectionPageTop: v, index: 1 })).toBeNull();
      expect(scrollTargetForScene({ ...base, sectionHeight: v, index: 1 })).toBeNull();
      expect(scrollTargetForScene({ ...base, stickyHeight: v, index: 1 })).toBeNull();
      expect(scrollTargetForScene({ ...base, stickyOffset: v, index: 1 })).toBeNull();
    }
  });
});
