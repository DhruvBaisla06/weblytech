"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { Prop, SwappableModel } from "../assets/SwappableModel";
import { getMaterials } from "../materials";
import { Desk, IndicatorLight, Monitor, Plant, Practical, Screen } from "../primitives";
import { rig } from "../rig-state";
import { useSceneSettings } from "../scene-context";
import type { ScreenKind } from "../screen-textures";
import { DEPARTMENT_SCENES, ROOM } from "../studio-config";

/**
 * DEPARTMENT 03: GROWTH LAB
 * A 3x2 video wall of campaign dashboards (all stamped "ILLUSTRATIVE DATA"),
 * a holographic conversion funnel streaming traffic particles, and
 * standing stations for pipeline, ad creative and analytics review.
 * Lighting lives in LightingController.
 *
 * Asset slots: growth.standingDesk, growth.holoTable, shared.plant.
 */
const X = DEPARTMENT_SCENES.growth.x;

const wall: ScreenKind[] = ["ads", "dashboard", "audience", "funnel", "pipeline", "dashboard"];

function VideoWall() {
  const m = getMaterials();
  const w = 1.55;
  const h = 0.87;
  const gap = 0.05;
  return (
    <group position={[X, 2.35, ROOM.back + 0.12]}>
      <SwappableModel slot="growth.videoWallFrame">
        <mesh material={m.plastic}>
          <boxGeometry args={[w * 3 + gap * 4, h * 2 + gap * 3, 0.08]} />
        </mesh>
      </SwappableModel>
      {wall.map((kind, i) => {
        const col = i % 3;
        const row = Math.floor(i / 3);
        return (
          <Screen
            key={i}
            kind={kind}
            dept="growth"
            size={[w, h]}
            res={[640, 360]}
            fps={4}
            position={[(col - 1) * (w + gap), (0.5 - row) * (h + gap), 0.041]}
          />
        );
      })}
    </group>
  );
}

/**
 * Holographic conversion funnel: traffic particles spiral in at the top,
 * some drop out at each stage, the rest exit as leads. Illustrative only.
 */
function HoloFunnel({ position }: { position: [number, number, number] }) {
  const m = getMaterials();
  const { reducedMotion } = useSceneSettings();
  const count = 70;
  const inst = useRef<THREE.InstancedMesh>(null);
  const particleMat = useRef<THREE.MeshBasicMaterial>(null);
  const shellMat = useRef<THREE.MeshBasicMaterial>(null);
  const ringMaterial = useMemo(() => new THREE.MeshBasicMaterial({ color: "#5b8cf6", toneMapped: false }), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        offset: i / count,
        angle: (i * 2.399) % (Math.PI * 2),
        // fraction of the funnel this particle survives (stage drop-off)
        survive: i % 5 === 0 ? 1.15 : 0.3 + ((i * 37) % 60) / 100,
      })),
    [],
  );
  const top = 1.0;
  const bottom = 0.25;
  const height = 0.8;
  const baseY = 1.05;
  const time = useRef(0);

  useFrame((_, dt) => {
    const level = rig.level.growth;
    particleMat.current?.color.setRGB(0.36 * level, 0.55 * level, 1.0 * level);
    if (shellMat.current) shellMat.current.opacity = 0.1 * Math.min(level, 1.2);
    ringMaterial.color.setRGB(0.36 * level, 0.55 * level, 1.0 * level);
    if (!inst.current) return;
    if (!reducedMotion) time.current += dt;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const p = (time.current * 0.16 + s.offset) % 1.2;
      const visible = p < s.survive && p <= 1.15;
      const q = Math.min(p, 1);
      const r = THREE.MathUtils.lerp(top, bottom, q) * (p > 1 ? 0.2 : 0.92);
      const a = s.angle + q * Math.PI * 3;
      const y = baseY + height - q * height - Math.max(0, p - 1) * 2.5;
      dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      dummy.scale.setScalar(visible ? 1 : 0);
      dummy.updateMatrix();
      inst.current.setMatrixAt(i, dummy.matrix);
    }
    inst.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={position}>
      {/* table */}
      <SwappableModel slot="growth.holoTable">
        <mesh material={m.darkMetal} position={[0, 0.45, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.55, 0.65, 0.9, 40]} />
        </mesh>
      </SwappableModel>
      <Practical dept="growth" size={[1.1, 0.01, 1.1]} position={[0, 0.905, 0]} color="#1d4fd0" base={0.02} />
      {/* funnel shell */}
      <mesh position={[0, baseY + height / 2, 0]}>
        <cylinderGeometry args={[top, bottom, height, 40, 1, true]} />
        <meshBasicMaterial ref={shellMat} color="#5b8cf6" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      {[0, 0.33, 0.66, 1].map((q) => (
        <mesh key={q} material={ringMaterial} position={[0, baseY + height - q * height, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[THREE.MathUtils.lerp(top, bottom, q), 0.006, 6, 64]} />
        </mesh>
      ))}
      <instancedMesh ref={inst} args={[undefined, undefined, count]} frustumCulled={false}>
        <sphereGeometry args={[0.018, 8, 6]} />
        <meshBasicMaterial ref={particleMat} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/**
 * Data flow from the funnel table to the video wall: short light pulses
 * travelling along two floor channels. One instanced mesh, slow speed.
 */
function DataStream() {
  const { reducedMotion } = useSceneSettings();
  const inst = useRef<THREE.InstancedMesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const start = -2.95; // edge of the funnel table
  const end = ROOM.back + 0.25; // foot of the video wall
  const lanes = [-0.32, 0.32];
  const perLane = 5;
  const count = lanes.length * perLane;
  const time = useRef(0);

  useFrame((_, dt) => {
    if (!reducedMotion) time.current += dt;
    const level = rig.level.growth;
    mat.current?.color.setRGB(0.36 * level, 0.6 * level, 1.0 * level);
    if (!inst.current) return;
    const length = start - end;
    for (let i = 0; i < count; i++) {
      const lane = lanes[i % lanes.length];
      const k = Math.floor(i / lanes.length);
      // 0.35 m/s: present but never attention-grabbing
      const d = (time.current * 0.35 + k / perLane + (lane > 0 ? 0.5 / perLane : 0)) % 1;
      dummy.position.set(X + lane, 0.012, start - d * length);
      dummy.scale.set(1, 1, 0.6 + 0.4 * Math.sin(d * Math.PI));
      dummy.updateMatrix();
      inst.current.setMatrixAt(i, dummy.matrix);
    }
    inst.current.instanceMatrix.needsUpdate = true;
  });

  const m = getMaterials();
  return (
    <group>
      {lanes.map((lane) => (
        <mesh key={lane} material={m.darkMetal} position={[X + lane, 0.004, (start + end) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[0.05, start - end]} />
        </mesh>
      ))}
      <instancedMesh ref={inst} args={[undefined, undefined, count]} frustumCulled={false}>
        <boxGeometry args={[0.03, 0.006, 0.28]} />
        <meshBasicMaterial ref={mat} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

function StandingStation({ position, rotation, kind }: { position: [number, number, number]; rotation?: [number, number, number]; kind: ScreenKind }) {
  return (
    <group position={position} rotation={rotation}>
      <group scale={[1, 1.42, 1]}>
        <Desk w={1.3} d={0.7} top="laminate" slot="growth.standingDesk" />
      </group>
      <Monitor kind={kind} dept="growth" w={0.66} h={0.37} position={[0, 1.065, -0.12]} />
    </group>
  );
}

export function GrowthLabSet() {
  return (
    <group name="growth-lab-set">
      <VideoWall />
      <HoloFunnel position={[X, 0, -2.4]} />
      <DataStream />
      {/* LIVE indicator above the video wall, and the funnel table's status LED */}
      <IndicatorLight dept="growth" position={[X - 2.45, 3.33, ROOM.back + 0.17]} color="#ef4444" pattern="pulse" period={2.4} size={0.03} />
      <IndicatorLight dept="growth" position={[X + 0.5, 0.75, -2.4 + 0.5]} color="#34d399" pattern="pulse" period={3.2} size={0.015} />
      <StandingStation position={[X - 2.7, 0, -1.4]} rotation={[0, 0.3, 0]} kind="pipeline" />
      <StandingStation position={[X + 2.7, 0, -1.6]} rotation={[0, -0.3, 0]} kind="ads" />
      <StandingStation position={[X + 2.4, 0, -4.6]} rotation={[0, -0.15, 0]} kind="dashboard" />
      <Plant position={[X - 3.9, 0, -6.2]} scale={1.1} />
      {/* client review corner (CC0 lounge chair + table) under a pendant */}
      <Prop slot="growth.loungeChair" position={[X - 3.4, 0, -4.6]} rotation={[0, 0.75, 0]} />
      <Prop slot="growth.loungeTable" position={[X - 2.55, 0, -4.15]} rotation={[0, 0.75, 0]} />
      <Prop slot="shared.pendant" position={[X - 3.0, ROOM.height, -4.4]} />
      <Plant position={[X + 3.9, 0, -6.2]} scale={1.3} />
      {/* LED edge on the raised data platform */}
      <Practical dept="growth" size={[7.6, 0.015, 0.015]} position={[X, 0.01, 0.6]} color="#5b8cf6" base={0} />
    </group>
  );
}
