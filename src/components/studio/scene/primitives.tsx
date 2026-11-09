"use client";

import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { DepartmentId } from "@/content/departments";
import { getMaterials } from "./materials";
import { rig } from "./rig-state";
import { useSceneSettings } from "./scene-context";
import { createScreen, STATIC_KINDS, type ScreenKind, type ScreenSurface } from "./screen-textures";
import { SwappableModel } from "./assets/SwappableModel";
import type { AssetSlot } from "./assets/studio-assets";

type GroupProps = ThreeElements["group"];

/* ------------------------------------------------------------------
   Rounded boxes with SHARED geometry. three's RoundedBoxGeometry with two
   segments costs ~300 triangles, and every box with the same dimensions
   reuses one BufferGeometry (drei's RoundedBox extrudes a new, much denser
   geometry per instance).
   ------------------------------------------------------------------ */
const roundedCache = new Map<string, RoundedBoxGeometry>();
function roundedGeometry(w: number, h: number, d: number, r: number) {
  const key = `${w}|${h}|${d}|${r}`;
  let g = roundedCache.get(key);
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2));
    roundedCache.set(key, g);
  }
  return g;
}
type MeshProps = ThreeElements["mesh"];
export function RBox({ args, radius = 0.01, ...props }: Omit<MeshProps, "args"> & { args: [number, number, number]; radius?: number }) {
  return <mesh geometry={roundedGeometry(args[0], args[1], args[2], radius)} {...props} />;
}

/* ------------------------------------------------------------------
   Shared, ref-counted screen surfaces. Monitors that show the same
   content share one canvas + texture and redraw at most `fps` times/sec.
   ------------------------------------------------------------------ */
type Entry = { surface: ScreenSurface; refs: number; last: number };
const surfaces = new Map<string, Entry>();

const surfaceKey = (kind: ScreenKind, w: number, h: number) => `${kind}:${w}x${h}`;

function getOrCreate(key: string, kind: ScreenKind, w: number, h: number): THREE.Texture {
  let e = surfaces.get(key);
  if (!e) {
    e = { surface: createScreen(kind, w, h), refs: 0, last: -1 };
    surfaces.set(key, e);
  }
  return e.surface.texture;
}
function retain(key: string) {
  const e = surfaces.get(key);
  if (e) e.refs++;
}
function release(key: string) {
  const e = surfaces.get(key);
  if (!e) return;
  e.refs--;
  // Defer disposal so an immediate remount (Strict Mode, fast navigation) reuses the surface.
  setTimeout(() => {
    const cur = surfaces.get(key);
    if (cur && cur.refs <= 0) {
      cur.surface.dispose();
      surfaces.delete(key);
    }
  }, 0);
}
/** Redraw a shared surface if its frame budget has elapsed. */
function tick(key: string, t: number, fps: number) {
  const e = surfaces.get(key);
  if (!e || t - e.last < 1 / fps) return;
  e.last = t;
  e.surface.draw(t);
}

type ScreenProps = GroupProps & {
  kind: ScreenKind;
  size: [number, number];
  dept: DepartmentId;
  res?: [number, number];
  fps?: number;
};

/** An emissive display surface whose brightness follows its department's light level. */
export function Screen({ kind, size, dept, res = [512, 320], fps = 5, ...props }: ScreenProps) {
  const [rw, rh] = res;
  const key = surfaceKey(kind, rw, rh);
  const texture = useMemo(() => getOrCreate(key, kind, rw, rh), [key, kind, rw, rh]);
  useEffect(() => {
    retain(key);
    return () => release(key);
  }, [key]);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const { reducedMotion } = useSceneSettings();

  useFrame((state) => {
    const level = rig.level[dept];
    mat.current?.color.setScalar(0.06 + Math.min(level, 1.2) * 0.85);
    // Dimmed departments stop redrawing their screens to save work.
    if (reducedMotion || STATIC_KINDS.has(kind) || level < 0.8) return;
    tick(key, state.clock.elapsedTime, fps);
  });

  return (
    <group {...props}>
      <mesh>
        <planeGeometry args={size} />
        <meshBasicMaterial ref={mat} map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Desktop monitor: thin-bezel panel, tapered rear housing and an aluminium stand. `w`/`h` is the visible panel size in metres. */
export function Monitor({
  kind,
  dept,
  w = 0.6,
  h = 0.34,
  res,
  ...props
}: GroupProps & { kind: ScreenKind; dept: DepartmentId; w?: number; h?: number; res?: [number, number] }) {
  const m = getMaterials();
  const panelY = 0.22 + h / 2;
  return (
    <group {...props}>
      <SwappableModel slot="engineering.monitorStand">
        {/* weighted base plate */}
        <RBox args={[0.24, 0.012, 0.17]} radius={0.005} material={m.brushedAluminium} position={[0, 0.006, -0.05]} castShadow receiveShadow />
        {/* stand neck, leaning back like a real monitor arm */}
        <RBox args={[0.055, 0.27, 0.018]} radius={0.008} material={m.brushedAluminium} position={[0, 0.14, -0.085]} rotation={[-0.12, 0, 0]} castShadow />
        {/* hinge */}
        <mesh material={m.anodised} position={[0, panelY - 0.02, -0.068]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 0.07, 16]} />
        </mesh>
        {/* rear housing */}
        <RBox args={[w * 0.82, h * 0.78, 0.026]} radius={0.01} material={m.anodised} position={[0, panelY, -0.05]} castShadow />
        {/* bezel */}
        <RBox args={[w + 0.014, h + 0.014, 0.014]} radius={0.004} material={m.plastic} position={[0, panelY, -0.032]} castShadow />
      </SwappableModel>
      {/* the screen stays procedural: it carries live content and the lighting level */}
      <Screen kind={kind} dept={dept} size={[w, h]} res={res} position={[0, panelY, -0.0245]} />
    </group>
  );
}

/* ------------------------------------------------------------------
   Merged furniture: identical pieces (chairs, desks of one size) are built
   once as one geometry per material and shared by every placement. A chair
   is ~4 draw calls instead of ~30, and each merged part is a single shadow
   caster.
   ------------------------------------------------------------------ */
type Part = { g: THREE.BufferGeometry; mat: THREE.Material; p?: [number, number, number]; r?: [number, number, number] };
type MergedPiece = { geometry: THREE.BufferGeometry; material: THREE.Material }[];
const mergedCache = new Map<string, MergedPiece>();
const tmpMatrix = new THREE.Matrix4();
const tmpQuat = new THREE.Quaternion();
const tmpEuler = new THREE.Euler();
const ONE = new THREE.Vector3(1, 1, 1);

function buildMerged(key: string, parts: () => Part[]): MergedPiece {
  const hit = mergedCache.get(key);
  if (hit) return hit;
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  for (const { g, mat, p = [0, 0, 0], r = [0, 0, 0] } of parts()) {
    const geo = g.index ? g.toNonIndexed() : g.clone();
    tmpMatrix.compose(new THREE.Vector3(p[0], p[1], p[2]), tmpQuat.setFromEuler(tmpEuler.set(r[0], r[1], r[2])), ONE);
    geo.applyMatrix4(tmpMatrix);
    for (const name of Object.keys(geo.attributes)) if (!["position", "normal", "uv"].includes(name)) geo.deleteAttribute(name);
    const list = byMat.get(mat) ?? [];
    list.push(geo);
    byMat.set(mat, list);
  }
  const piece = [...byMat].map(([material, geos]) => ({ geometry: mergeGeometries(geos)!, material }));
  mergedCache.set(key, piece);
  return piece;
}

/** Only the large surfaces (desk tops, seats, backs) cast: thin frames add shadow-map cost and little else, and contact shadows ground them. */
function MergedMeshes({ piece }: { piece: MergedPiece }) {
  const m = getMaterials();
  return (
    <>
      {piece.map(({ geometry, material }, i) => (
        <mesh key={i} geometry={geometry} material={material} castShadow={material === m.wood || material === m.laminate || material === m.fabric || material === m.mesh} receiveShadow />
      ))}
    </>
  );
}

const rb = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2));
const cyl = (rt: number, rb2: number, h: number, seg = 12, open = false, start = 0, len = Math.PI * 2) => new THREE.CylinderGeometry(rt, rb2, h, seg, 1, open, start, len);

/** Work desk: oak veneer top on a steel T-leg frame with a cable tray and modesty panel. */
export function Desk({
  w = 1.6,
  d = 0.75,
  top = "wood",
  slot = "engineering.desk",
  ...props
}: GroupProps & { w?: number; d?: number; top?: "wood" | "laminate"; slot?: AssetSlot }) {
  const m = getMaterials();
  const piece = buildMerged(`desk|${w}|${d}|${top}`, () => {
    const legX = w / 2 - 0.09;
    const parts: Part[] = [{ g: rb(w, 0.028, d, 0.01), mat: top === "wood" ? m.wood : m.laminate, p: [0, 0.741, 0] }];
    for (const x of [-legX, legX]) {
      parts.push({ g: rb(0.06, 0.7, 0.04, 0.006), mat: m.anodised, p: [x, 0.37, 0] });
      parts.push({ g: rb(0.07, 0.03, d - 0.08, 0.008), mat: m.anodised, p: [x, 0.02, 0] });
      parts.push({ g: rb(0.05, 0.025, d - 0.14, 0.005), mat: m.anodised, p: [x, 0.715, 0] });
      for (const z of [-(d / 2 - 0.07), d / 2 - 0.07]) parts.push({ g: cyl(0.012, 0.012, 0.008), mat: m.rubberGrip, p: [x, 0.004, z] });
    }
    parts.push({ g: new THREE.BoxGeometry(w - 0.2, 0.04, 0.025), mat: m.anodised, p: [0, 0.69, -0.05] });
    parts.push({ g: new THREE.BoxGeometry(w - 0.3, 0.06, 0.12), mat: m.mesh, p: [0, 0.66, -d / 2 + 0.12] });
    parts.push({ g: new THREE.BoxGeometry(w - 0.22, 0.28, 0.008), mat: m.anodised, p: [0, 0.55, -d / 2 + 0.03] });
    return parts;
  });
  return (
    <group {...props}>
      <SwappableModel slot={slot}>
        <MergedMeshes piece={piece} />
      </SwappableModel>
    </group>
  );
}

/** Ergonomic task chair: curved mesh back, cushioned seat, armrests, gas lift and a five-star base on castors. */
export function Chair(props: GroupProps) {
  const m = getMaterials();
  const piece = buildMerged("chair", () => {
    const parts: Part[] = [
      { g: rb(0.5, 0.075, 0.48, 0.03), mat: m.fabric, p: [0, 0.48, 0] },
      { g: rb(0.22, 0.05, 0.22, 0.01), mat: m.anodised, p: [0, 0.42, 0] },
      { g: rb(0.06, 0.36, 0.03, 0.01), mat: m.anodised, p: [0, 0.62, 0.27], r: [-0.1, 0, 0] },
      { g: cyl(0.022, 0.022, 0.24, 16), mat: m.chrome, p: [0, 0.3, 0] },
      { g: cyl(0.032, 0.04, 0.1, 16), mat: m.anodised, p: [0, 0.16, 0] },
    ];
    // Backrest: a cylinder segment wrapped around the sitter, on a frame, tilted back 0.14 rad around its pivot.
    const back = new THREE.Group();
    back.position.set(0, 0.88, 0.2);
    back.rotation.set(-0.14, 0, 0);
    back.updateMatrixWorld(true);
    const local = (g: THREE.BufferGeometry, p: [number, number, number], r: [number, number, number]) => {
      const o = new THREE.Object3D();
      o.position.set(...p);
      o.rotation.set(...r);
      back.add(o);
      back.updateMatrixWorld(true);
      g.applyMatrix4(o.matrixWorld);
      back.remove(o);
      return g;
    };
    parts.push({ g: local(cyl(0.66, 0.66, 0.56, 24, true, -0.36, 0.72), [0, 0, -0.42], [0, Math.PI, 0]), mat: m.mesh });
    parts.push({ g: local(new THREE.TorusGeometry(0.66, 0.012, 6, 24, 0.72), [0, 0.29, -0.42], [0, Math.PI, 0]), mat: m.anodised });
    parts.push({ g: local(rb(0.32, 0.08, 0.03, 0.012), [0, -0.15, 0.22], [0, 0, 0]), mat: m.fabric });
    for (const x of [-0.27, 0.27]) {
      parts.push({ g: rb(0.03, 0.22, 0.03, 0.008), mat: m.anodised, p: [x, 0.57, 0.02] });
      parts.push({ g: rb(0.06, 0.025, 0.24, 0.01), mat: m.rubberGrip, p: [x, 0.69, 0] });
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leg = new THREE.BoxGeometry(0.04, 0.03, 0.32);
      leg.rotateX(0.08);
      leg.translate(0, 0.095, 0.16);
      leg.rotateY(a);
      parts.push({ g: leg, mat: m.anodised });
      const wheel = cyl(0.028, 0.028, 0.035, 14);
      wheel.rotateZ(Math.PI / 2);
      wheel.translate(0, 0.03, 0.31);
      wheel.rotateY(a);
      parts.push({ g: wheel, mat: m.rubberGrip });
      const stem = cyl(0.006, 0.006, 0.05, 8);
      stem.translate(0, 0.07, 0.31);
      stem.rotateY(a);
      parts.push({ g: stem, mat: m.anodised });
    }
    return parts;
  });
  return (
    <group {...props}>
      <SwappableModel slot="engineering.chair">
        <MergedMeshes piece={piece} />
      </SwappableModel>
    </group>
  );
}

/* Keyboard layout: rows of key widths (in key units), staggered like a real board. */
const KEY_ROWS = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
  [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
  [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
  [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
];
const KEY_U = 0.0265;
/** Key matrices are the same for every keyboard; computed once. */
const KEY_MATRICES: THREE.Matrix4[] = (() => {
  const out: THREE.Matrix4[] = [];
  const total = 15 * KEY_U;
  KEY_ROWS.forEach((row, r) => {
    let x = -total / 2;
    for (const width of row) {
      const cx = x + (width * KEY_U) / 2;
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(cx, 0, -0.05 + r * KEY_U),
        new THREE.Quaternion(),
        new THREE.Vector3(width * KEY_U - 0.004, 1, KEY_U - 0.004),
      );
      out.push(m);
      x += width * KEY_U;
    }
  });
  return out;
})();

/** Low-profile keyboard (instanced keycaps), mouse and fabric mousepad. */
export function Peripherals(props: GroupProps) {
  const m = getMaterials();
  const keys = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    const mesh = keys.current;
    if (!mesh) return;
    KEY_MATRICES.forEach((mat, i) => mesh.setMatrixAt(i, mat));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);
  return (
    <group {...props}>
      <SwappableModel slot="engineering.peripherals">
        <group position={[-0.04, 0.755, 0.13]} rotation={[0.04, 0, 0]}>
          <RBox args={[15 * KEY_U + 0.02, 0.012, 5 * KEY_U + 0.02]} radius={0.004} material={m.brushedAluminium} position={[0, 0.006, 0.003]} receiveShadow />
          <instancedMesh ref={keys} args={[undefined, undefined, KEY_MATRICES.length]} material={m.keycap} position={[0, 0.0145, 0]}>
            <boxGeometry args={[1, 0.006, 1]} />
          </instancedMesh>
        </group>
        {/* mousepad + mouse */}
        <RBox args={[0.22, 0.003, 0.19]} radius={0.0015} material={m.fabric} position={[0.33, 0.7565, 0.14]} receiveShadow />
        <mesh material={m.plastic} position={[0.33, 0.768, 0.145]} scale={[0.031, 0.017, 0.056]}>
          <sphereGeometry args={[1, 20, 14]} />
        </mesh>
      </SwappableModel>
    </group>
  );
}

/** Potted plant: soft organic shape to break up the hard-surface room. */
export function Plant({ scale = 1, ...props }: GroupProps & { scale?: number }) {
  const m = getMaterials();
  return (
    <group scale={scale} {...props}>
      <SwappableModel slot="shared.plant">
      <mesh material={m.pot} position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.13, 0.4, 20]} />
      </mesh>
      {[
        [0, 0.65, 0, 0.26],
        [0.1, 0.85, 0.05, 0.2],
        [-0.08, 0.95, -0.04, 0.17],
        [0.02, 1.1, 0.06, 0.13],
      ].map(([x, y, z, r], i) => (
        <mesh key={i} material={m.plant} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[r, 1]} />
        </mesh>
      ))}
      </SwappableModel>
    </group>
  );
}

/** Emissive practical fixture (ceiling strip, LED bar) that follows a light level. */
export function Practical({
  dept,
  size,
  color = "#fff6e8",
  base = 0.05,
  gain = 1.4,
  ...props
}: GroupProps & { dept: DepartmentId | "house"; size: [number, number, number]; color?: string; base?: number; gain?: number }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const tint = useMemo(() => new THREE.Color(color), [color]);
  useFrame(() => {
    const level = dept === "house" ? rig.house : rig.level[dept];
    mat.current?.color.copy(tint).multiplyScalar(base + level * gain);
  });
  return (
    <group {...props}>
      <mesh>
        <boxGeometry args={size} />
        <meshBasicMaterial ref={mat} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * Small status LED. Patterns are slow on purpose (ambient, not attention-
 * grabbing). Under reduced motion every pattern holds steady.
 */
export function IndicatorLight({
  dept,
  color = "#34d399",
  pattern = "steady",
  period = 2,
  phase = 0,
  size = 0.018,
  ...props
}: GroupProps & {
  dept: DepartmentId;
  color?: string;
  pattern?: "steady" | "blink" | "pulse" | "flicker";
  period?: number;
  phase?: number;
  size?: number;
}) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const tint = useMemo(() => new THREE.Color(color), [color]);
  const { reducedMotion } = useSceneSettings();
  useFrame((state) => {
    const t = state.clock.elapsedTime / period + phase;
    let on = 1;
    if (!reducedMotion) {
      if (pattern === "blink") on = t % 1 < 0.5 ? 1 : 0.08;
      else if (pattern === "pulse") on = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * Math.PI * 2));
      // network-activity style: deterministic pseudo-random bursts
      else if (pattern === "flicker") on = Math.sin(t * 37.1) * Math.sin(t * 13.7) > 0.1 ? 1 : 0.15;
    }
    mat.current?.color.copy(tint).multiplyScalar(on * (0.25 + rig.level[dept] * 1.2));
  });
  return (
    <group {...props}>
      <mesh>
        <sphereGeometry args={[size, 8, 6]} />
        <meshBasicMaterial ref={mat} toneMapped={false} />
      </mesh>
    </group>
  );
}
