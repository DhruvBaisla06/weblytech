"use client";

import { Environment, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { departments, type DepartmentId } from "@/content/departments";
import { SwappableModel } from "./assets/SwappableModel";
import { getMaterials } from "./materials";
import { Practical } from "./primitives";
import { rig } from "./rig-state";
import { useSceneSettings } from "./scene-context";
import { DEPARTMENT_SCENES, PARTITIONS_X, ROOM } from "./studio-config";

/**
 * The architectural shell shared by all departments: polished concrete
 * floor, acoustic back wall, steel ceiling beams with practical light
 * strips, glass partitions, department signage, plus background, fog
 * and a download-free reflection environment.
 *
 * GLB replacement: the whole shell can be swapped for a modelled room via
 * the "room.shell" asset slot (see docs/STUDIO-ASSETS.md); keep the
 * Practical strips and Signs, which carry the lighting behaviour.
 */

function Floor() {
  const m = getMaterials();
  const { quality } = useSceneSettings();
  const w = ROOM.halfWidth * 2;
  const d = ROOM.front - ROOM.back;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (ROOM.front + ROOM.back) / 2]} receiveShadow>
      <planeGeometry args={[w, d]} />
      {quality === "high" ? (
        // Blurred, low-resolution planar reflection: reads as polished concrete, not a mirror.
        <MeshReflectorMaterial
          resolution={512}
          blur={[400, 120]}
          mixBlur={1}
          mixStrength={1.1}
          mirror={0}
          depthScale={0.6}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.2}
          color="#5a6170"
          roughness={0.7}
          metalness={0.05}
          map={m.floor.map ?? undefined}
          roughnessMap={m.floor.roughnessMap ?? undefined}
          normalMap={m.floor.normalMap ?? undefined}
          normalScale={m.floor.normalScale}
        />
      ) : (
        <primitive object={m.floor} attach="material" />
      )}
    </mesh>
  );
}

/** Back-wall signage drawn into a canvas texture; brightness follows the department level. */
function Sign({ dept, label, index, x }: { dept: DepartmentId; label: string; index: string; x: number }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 128;
    const c = canvas.getContext("2d");
    if (c) {
      c.font = "600 34px Inter, ui-sans-serif, system-ui, sans-serif";
      c.fillStyle = "rgba(147,180,251,0.95)";
      c.fillText(index, 8, 80);
      c.fillStyle = "#ffffff";
      c.font = "600 44px Inter, ui-sans-serif, system-ui, sans-serif";
      c.fillText(label.toUpperCase().split("").join(String.fromCharCode(8202)), 92, 82);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [label, index]);

  useFrame(() => {
    mat.current?.color.setScalar(0.15 + rig.level[dept] * 0.85);
  });

  return (
    // y = 4.75 keeps the sign's lower edge above the top of the Content Studio cyclorama (4.3 m, 1.1 m in front of the
    // back wall) as seen from the overview camera. At 3.95 the cyclorama hid the right-hand part of the Content label.
    <mesh position={[x - 1.6, 4.75, ROOM.back + 0.06]}>
      <planeGeometry args={[4.8, 0.6]} />
      <meshBasicMaterial ref={mat} map={texture} transparent toneMapped={false} />
    </mesh>
  );
}

function RoomShell() {
  const m = getMaterials();
  const W = ROOM.halfWidth * 2;
  const H = ROOM.height;
  const D = ROOM.front - ROOM.back;
  const midZ = (ROOM.front + ROOM.back) / 2;
  return (
    <group>
      <Floor />
      <mesh material={m.wall} position={[0, H / 2, ROOM.back]} receiveShadow>
        <planeGeometry args={[W, H]} />
      </mesh>
      {/* acoustic panel rhythm; every third panel is a lighter fabric */}
      {Array.from({ length: 27 }, (_, i) => -13 + i).map((x) => (
        <mesh key={x} material={x % 3 === 0 ? m.wallPanel : m.acoustic} position={[x, 1.9, ROOM.back + 0.04]} receiveShadow>
          <boxGeometry args={[0.94, 3.4, 0.06]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} material={m.wall} position={[s * ROOM.halfWidth, H / 2, midZ]} rotation={[0, -s * (Math.PI / 2), 0]} receiveShadow>
          <planeGeometry args={[D, H]} />
        </mesh>
      ))}
      <mesh material={m.ceiling} position={[0, H, midZ]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
      </mesh>
      {[-4.5, -1, 2.5, 6].map((z) => (
        <mesh key={z} material={m.beam} position={[0, H - 0.18, z]} castShadow>
          <boxGeometry args={[W, 0.32, 0.18]} />
        </mesh>
      ))}
    </group>
  );
}

function Partitions() {
  const m = getMaterials();
  return (
    <>
      {PARTITIONS_X.map((x) => (
        <group key={x} position={[x, 0, -4.2]}>
          <mesh material={m.glass} position={[0, 1.4, 0]}>
            <boxGeometry args={[0.03, 2.8, 5.4]} />
          </mesh>
          {[-2.7, 0, 2.7].map((z) => (
            <mesh key={z} material={m.darkMetal} position={[0, 1.4, z]} castShadow>
              <boxGeometry args={[0.06, 2.8, 0.06]} />
            </mesh>
          ))}
          <mesh material={m.darkMetal} position={[0, 2.8, 0]}>
            <boxGeometry args={[0.06, 0.06, 5.4]} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/** Local reflection probe (no HDR download). Rendered once. */
function Reflections() {
  return (
    <Environment resolution={128} frames={1}>
      <color attach="background" args={["#05070d"]} />
      {departments.map((d) => (
        <Lightformer
          key={d.id}
          form="rect"
          intensity={1.6}
          color="#f2f5ff"
          position={[DEPARTMENT_SCENES[d.id].x, 5, -1]}
          rotation-x={Math.PI / 2}
          scale={[4, 0.4, 1]}
        />
      ))}
      <Lightformer form="rect" intensity={0.6} color="#5b8cf6" position={[0, 2, -8]} scale={[28, 1, 1]} />
      <Lightformer form="rect" intensity={0.4} color="#ffe2b8" position={[0, 2, 12]} scale={[20, 4, 1]} />
    </Environment>
  );
}

export function StudioEnvironment() {
  const H = ROOM.height;
  return (
    <group>
      <color attach="background" args={["#070b16"]} />
      <fog attach="fog" args={["#070b16", 24, 48]} />
      <Reflections />
      <SwappableModel slot="room.shell">
        <RoomShell />
      </SwappableModel>
      <Partitions />

      {/* per-department ceiling practicals, tinted from config */}
      {departments.map((d) =>
        [-3.2, 0.4].map((z) => (
          <Practical
            key={`${d.id}${z}`}
            dept={d.id}
            size={[3.4, 0.04, 0.12]}
            position={[DEPARTMENT_SCENES[d.id].x, H - 0.4, z]}
            color={DEPARTMENT_SCENES[d.id].lighting.practical}
            gain={0.75}
          />
        )),
      )}
      {/* electric-blue skirting line along the back wall */}
      <Practical dept="house" size={[ROOM.halfWidth * 2, 0.02, 0.02]} position={[0, 0.06, ROOM.back + 0.1]} color="#5b8cf6" base={0} />

      {departments.map((d) => (
        <Sign key={d.id} dept={d.id} label={d.name} index={d.index} x={DEPARTMENT_SCENES[d.id].x} />
      ))}
    </group>
  );
}
