import type { DepartmentId } from "@/content/departments";
import { CAMERA } from "./studio-config";

/**
 * Per-frame mutable values shared by scene components. Kept outside React
 * state so animation never triggers re-renders.
 *
 * OWNERSHIP (one writer per property, so nothing fights):
 *   GSAP timelines (animation/studio-timelines.ts):
 *     camera.position, camera.look, camera.arc, level, rim, house, intro flags
 *   useFrame code:
 *     parallax (StudioCamera), highlight (DepartmentInteraction)
 *   Readers only: lights, screens, signage, practicals, scheduler.
 */
type V3 = { x: number; y: number; z: number };
const v3 = (p: readonly number[]): V3 => ({ x: p[0], y: p[1], z: p[2] });

export const rig = {
  /** Virtual camera proxy, tweened by GSAP and applied by StudioCamera. */
  camera: {
    position: v3(CAMERA.overview.position),
    look: v3(CAMERA.overview.lookAt),
    /** Extra pull-back (metres, +z) while travelling between departments. */
    arc: 0,
  },
  /** Damped pointer parallax offset (overview only). */
  parallax: { x: 0, y: 0 },
  /** True while the intro timeline runs. */
  introRunning: false,
  /** Department light level (key + fill + practicals + screens). 1 = normal. */
  level: { engineering: 0, content: 0, growth: 0 } as Record<DepartmentId, number>,
  /** Rim light, 0..1, raised only on the focused department. */
  rim: { engineering: 0, content: 0, growth: 0 } as Record<DepartmentId, number>,
  /** Damped 0..1 hover highlight for each department's floor footprint. */
  highlight: { engineering: 0, content: 0, growth: 0 } as Record<DepartmentId, number>,
  highlightSettled: { engineering: false, content: false, growth: false } as Record<DepartmentId, boolean>,
  parallaxSettled: false,
  /** Ambient house lights 0..1, lowered when a department is focused. */
  house: 0,
  /** performance.now() of the last user input or state change. */
  lastWake: 0,
};

/** Put the rig in its pre-intro (dark) or finished (lit, overview) state. */
export function resetRig(lit: boolean) {
  const v = lit ? 1 : 0;
  const pose = lit ? CAMERA.overview : CAMERA.introStart;
  Object.assign(rig.camera.position, v3(pose.position));
  Object.assign(rig.camera.look, v3(pose.lookAt));
  rig.camera.arc = 0;
  rig.parallax.x = rig.parallax.y = 0;
  rig.introRunning = false;
  rig.house = v;
  rig.level.engineering = rig.level.content = rig.level.growth = v;
  rig.rim.engineering = rig.rim.content = rig.rim.growth = 0;
  rig.highlight.engineering = rig.highlight.content = rig.highlight.growth = 0;
  rig.highlightSettled.engineering = rig.highlightSettled.content = rig.highlightSettled.growth = false;
  rig.parallaxSettled = false;
  rig.lastWake = typeof performance !== "undefined" ? performance.now() : 0;
}
