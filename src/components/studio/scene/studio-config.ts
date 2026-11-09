import type { DepartmentId } from "@/content/departments";

/**
 * SINGLE SOURCE OF TRUTH for the 3D studio's spatial layout, camera
 * targets, pointer zones and per-department lighting. Sets, camera,
 * lighting and interaction all read from here; tune the studio in this file.
 *
 * Units are metres. +x is right, +y up, +z toward the visitor.
 */
export type Vec3 = [number, number, number];

export const ROOM = { halfWidth: 14, back: -7, front: 9, height: 5.4 } as const;

export type CameraPose = { position: Vec3; lookAt: Vec3 };

export const CAMERA = {
  fov: 42,
  /** Wide establishing shot: all three departments in frame. */
  overview: { position: [0, 4.1, 17.5], lookAt: [0, 1.5, -2.4] } as CameraPose,
  /** Where the intro glide starts. */
  introStart: { position: [1.2, 7.6, 30], lookAt: [0, 2.6, -3] } as CameraPose,
  /** Subtle pointer parallax in the overview shot (metres at full deflection). */
  parallax: { x: 0.7, y: 0.3, damping: 2.5 },
  /** Extra pull-back per metre of sideways travel, so long moves arc. */
  arc: { perMetre: 0.22, max: 3 },
} as const;

export type SpotLightConfig = {
  position: Vec3;
  target: Vec3;
  color: string;
  /** Intensity at full department level (candela-like, physically based lights). */
  intensity: number;
  angle?: number;
  penumbra?: number;
  /** Only honoured on the high quality tier. */
  castShadow?: boolean;
};

export type PointLightConfig = { position: Vec3; color: string; intensity: number; distance: number };

export type DepartmentSceneConfig = {
  id: DepartmentId;
  /** Centre of the department along x. */
  x: number;
  /** Camera pose when the department is focused. */
  camera: CameraPose;
  /** Pointer zone: a vertical plane at z = hitPlaneZ spanning minX..maxX. */
  hitZone: { minX: number; maxX: number };
  /** Floor footprint highlighted on hover (centre z, width, depth). */
  footprint: { z: number; width: number; depth: number };
  /** Where the content studio's physical camera rig aims when this department is focused. */
  rigTarget: Vec3;
  lighting: {
    spots: SpotLightConfig[];
    points?: PointLightConfig[];
    /** Back/edge light that rises only while the department is focused. */
    rim: SpotLightConfig;
    /** Tint of ceiling practicals and accent strips. */
    practical: string;
  };
};

export const HIT_PLANE_Z = -3;
/** Glass partitions sit on these x positions and also split the pointer zones. */
export const PARTITIONS_X = [-4.5, 4.5] as const;

/** Light multipliers by focus state. Dimmed departments stay visible. */
export const FOCUS_LEVEL = { focused: 1.25, dimmed: 0.32, neutral: 1 } as const;
/** House (background) illumination while a department is focused. */
export const HOUSE_WHEN_FOCUSED = 0.55;

/**
 * Motion timings (seconds). Light changes are deliberately slower than
 * 0.5 s so focus changes never read as a flash.
 */
export const MOTION = {
  focus: { camera: 1.5, lights: 1.1, rimDelay: 0.45, rim: 0.9 },
  overview: { camera: 1.3, lights: 1.0 },
  intro: {
    full: { wordmark: 0.25, lightsAt: 1.2, lightStagger: 0.45, cameraAt: 2.0, camera: 2.8, revealAt: 3.7 },
    /** Returning visitors in the same session get a short lights-up only. */
    returning: { lights: 0.8 },
  },
} as const;

export const SUBJECT: Vec3 = [0, 1.0, -3.7];

export const DEPARTMENT_SCENES: Record<DepartmentId, DepartmentSceneConfig> = {
  engineering: {
    id: "engineering",
    x: -9,
    camera: { position: [-8.0, 2.25, 4.8], lookAt: [-9.4, 1.4, -2.8] },
    hitZone: { minX: -30, maxX: -4.5 },
    footprint: { z: -2.9, width: 8.4, depth: 7.4 },
    rigTarget: [-9, 1.1, -3],
    lighting: {
      practical: "#e8efff",
      spots: [
        { position: [-10, 5.1, 1.5], target: [-9, 0.7, -3.2], color: "#e3ebff", intensity: 70, angle: 0.68, castShadow: true },
        { position: [-7, 4.8, -0.5], target: [-6.6, 1.2, -1.4], color: "#9fbaff", intensity: 18, angle: 0.4 },
      ],
      rim: { position: [-9, 4.6, -6.6], target: [-9, 0.9, -2.2], color: "#5b8cf6", intensity: 38, angle: 0.75, penumbra: 0.9 },
    },
  },
  content: {
    id: "content",
    x: 0,
    camera: { position: [0.9, 2.2, 5.0], lookAt: [0, 1.35, -3.0] },
    hitZone: { minX: -4.5, maxX: 4.5 },
    footprint: { z: -1.2, width: 8.4, depth: 9.6 },
    rigTarget: SUBJECT,
    lighting: {
      practical: "#fff1dc",
      spots: [
        // key light, from the left softbox
        { position: [-2.3, 1.9, -1.4], target: SUBJECT, color: "#ffe7c7", intensity: 26, angle: 0.7, penumbra: 1, castShadow: true },
        // fill light, from the right softbox
        { position: [2.2, 1.9, -1.9], target: SUBJECT, color: "#fff4e6", intensity: 10, angle: 0.7, penumbra: 1 },
        // overhead work light for the edit and design desks
        { position: [0, 5.1, 2], target: [0, 0.6, 1.4], color: "#fff0dc", intensity: 40, angle: 0.75 },
      ],
      rim: { position: [0.4, 3.2, -6.2], target: SUBJECT, color: "#c9d8ff", intensity: 22, angle: 0.5, penumbra: 0.8 },
      points: [{ position: [0, 2.6, -5.2], color: "#c9d8ff", intensity: 3, distance: 5 }],
    },
  },
  growth: {
    id: "growth",
    x: 9,
    camera: { position: [8.2, 2.3, 4.8], lookAt: [9.3, 1.85, -3.2] },
    hitZone: { minX: 4.5, maxX: 30 },
    footprint: { z: -2.9, width: 8.4, depth: 7.4 },
    rigTarget: [9, 1.6, -3],
    lighting: {
      practical: "#dce8ff",
      spots: [
        { position: [10, 5.1, 1.5], target: [9, 0.8, -3], color: "#dce8ff", intensity: 55, angle: 0.7, castShadow: true },
        { position: [9, 4.9, -1], target: [9, 1, -2.4], color: "#7fa8ff", intensity: 14, angle: 0.35 },
      ],
      rim: { position: [9, 4.6, -6.6], target: [9, 1.2, -2.2], color: "#5b8cf6", intensity: 38, angle: 0.75, penumbra: 0.9 },
    },
  },
};

export const DEPARTMENT_ORDER: DepartmentId[] = ["engineering", "content", "growth"];

/**
 * Render-loop policy: after this long without input or motion, the scene stops
 * rendering (ambient activity pauses on its last frame until the next input).
 */
export const IDLE_REST_MS = 20000;
