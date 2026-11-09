"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { departments, type DepartmentId } from "@/content/departments";
import { rig } from "./rig-state";
import { useSceneSettings } from "./scene-context";
import { DEPARTMENT_SCENES, type PointLightConfig, type SpotLightConfig } from "./studio-config";

/**
 * LIGHTING CONTROLLER
 * Renders the lights; it does not animate them. Levels come from rig values
 * owned by the GSAP timelines (animation/studio-timelines.ts):
 *   rig.house      → hemisphere + soft key + reflection intensity (background)
 *   rig.level[id]  → the department's key/fill/practicals (config spots/points)
 *   rig.rim[id]    → the department's rim light, raised only while focused
 * Renderer exposure is fixed, so focus changes never shift global exposure.
 */
export function LightingController() {
  return (
    <>
      <HouseLights />
      {departments.map((d) => (
        <DepartmentLights key={d.id} id={d.id} />
      ))}
    </>
  );
}

function HouseLights() {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  useFrame((state) => {
    const h = rig.house;
    if (hemi.current) hemi.current.intensity = 0.32 * h;
    if (key.current) key.current.intensity = 0.55 * h;
    state.scene.environmentIntensity = 0.55 * h;
  });
  return (
    <>
      <hemisphereLight ref={hemi} args={["#b9c8ff", "#1a1410", 0]} />
      <directionalLight ref={key} position={[-6, 9, 10]} color="#cfd9ff" intensity={0} />
    </>
  );
}

function DepartmentLights({ id }: { id: DepartmentId }) {
  const { quality } = useSceneSettings();
  const { spots, points = [], rim } = DEPARTMENT_SCENES[id].lighting;
  return (
    <group name={`${id}-lights`}>
      {spots.map((s, i) => (
        <ConfiguredSpot key={i} dept={id} config={s} shadows={quality === "high" && !!s.castShadow} />
      ))}
      {/* Every light is evaluated per pixel; the fill point lights are the first thing dropped on the lite tier. */}
      {quality !== "lite" &&
        points.map((p, i) => <ConfiguredPoint key={i} dept={id} config={p} />)}
      <ConfiguredSpot dept={id} config={rim} shadows={false} channel="rim" />
    </group>
  );
}

function ConfiguredSpot({
  dept,
  config,
  shadows,
  channel = "level",
}: {
  dept: DepartmentId;
  config: SpotLightConfig;
  shadows: boolean;
  /** Which rig value drives intensity. */
  channel?: "level" | "rim";
}) {
  const light = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    target.position.set(...config.target);
    target.updateMatrixWorld();
  }, [target, config.target]);
  useFrame(() => {
    if (light.current) light.current.intensity = config.intensity * (channel === "rim" ? rig.rim[dept] * rig.level[dept] : rig.level[dept]);
  });
  return (
    <>
      <spotLight
        ref={light}
        position={config.position}
        target={target}
        color={config.color}
        angle={config.angle ?? 0.6}
        penumbra={config.penumbra ?? 0.7}
        decay={1.6}
        distance={16}
        intensity={0}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <primitive object={target} />
    </>
  );
}

function ConfiguredPoint({ dept, config }: { dept: DepartmentId; config: PointLightConfig }) {
  const light = useRef<THREE.PointLight>(null);
  useFrame(() => {
    if (light.current) light.current.intensity = config.intensity * rig.level[dept];
  });
  return <pointLight ref={light} position={config.position} color={config.color} distance={config.distance} decay={2} intensity={0} />;
}
