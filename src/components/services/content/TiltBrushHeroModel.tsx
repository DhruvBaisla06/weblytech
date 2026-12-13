"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { usePreferences } from "@/lib/preferences";

const FBX_URL = "/models/tilt-brush-studio-space/source/Untitled_6.fbx";
const TEXTURES_PATH = "/models/tilt-brush-studio-space/textures/";

export type StudioViewPreset = "overview" | "inside";

const PRESETS: Record<StudioViewPreset, { position: [number, number, number]; target: [number, number, number] }> = {
  overview: { position: [2.8, 1.4, 5.2], target: [0, 0.1, 0] },
  inside: { position: [-0.35, 0.25, 1.45], target: [0.35, 0.1, -0.6] },
};

function normalizeMaterial(mat: THREE.Material, hasVertexColors: boolean) {
  if (
    !(
      mat instanceof THREE.MeshStandardMaterial ||
      mat instanceof THREE.MeshPhongMaterial ||
      mat instanceof THREE.MeshLambertMaterial ||
      mat instanceof THREE.MeshBasicMaterial
    )
  ) {
    return;
  }
  mat.side = THREE.DoubleSide;
  if (hasVertexColors) mat.vertexColors = true;
  if (mat instanceof THREE.MeshPhongMaterial) {
    mat.shininess = 4;
  }
  if (mat.map) {
    mat.map.colorSpace = THREE.SRGBColorSpace;
    mat.transparent = true;
    mat.alphaTest = 0.05;
  }
  mat.needsUpdate = true;
}

function TiltBrushMesh({ onLoaded, onError }: { onLoaded: () => void; onError: () => void }) {
  const [group, setGroup] = useState<THREE.Group | null>(null);
  const loadedRef = useRef(onLoaded);
  const errorRef = useRef(onError);

  useEffect(() => {
    loadedRef.current = onLoaded;
    errorRef.current = onError;
  }, [onLoaded, onError]);

  useEffect(() => {
    let active = true;
    let loadedGroup: THREE.Group | null = null;
    const loader = new FBXLoader();
    loader.setResourcePath(TEXTURES_PATH);

    loader.load(
      FBX_URL,
      (fbx) => {
        if (!active) return;

        fbx.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          const hasColors = !!child.geometry?.attributes?.color;
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => normalizeMaterial(m, hasColors));
          } else if (child.material) {
            normalizeMaterial(child.material, hasColors);
          }
        });

        // Scale to a ~10-unit walkable studio space centered at origin.
        const box = new THREE.Box3().setFromObject(fbx);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 10 / maxDim;
        fbx.scale.setScalar(scale);
        fbx.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

        loadedGroup = fbx;
        setGroup(fbx);
        loadedRef.current();
      },
      undefined,
      () => {
        if (active) errorRef.current();
      },
    );

    return () => {
      active = false;
      if (loadedGroup) {
        loadedGroup.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          child.geometry?.dispose();
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => m?.dispose());
        });
      }
    };
  }, []);

  if (!group) return null;
  return <primitive object={group} />;
}

const desiredPos = new THREE.Vector3(...PRESETS.inside.position);
const desiredTarget = new THREE.Vector3(...PRESETS.inside.target);

function CameraRig({
  viewPreset,
  presetSeq,
  reducedMotion,
}: {
  viewPreset: StudioViewPreset;
  presetSeq: number;
  reducedMotion: boolean;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const flyingRef = useRef(false);

  useEffect(() => {
    if (presetSeq === 0) return;
    const p = PRESETS[viewPreset];
    desiredPos.set(...p.position);
    desiredTarget.set(...p.target);
    if (reducedMotion && controlsRef.current) {
      camera.position.copy(desiredPos);
      controlsRef.current.target.copy(desiredTarget);
      controlsRef.current.update();
      flyingRef.current = false;
    } else {
      flyingRef.current = true;
    }
  }, [viewPreset, presetSeq, camera, reducedMotion]);

  useFrame((_, dt) => {
    if (!flyingRef.current || !controlsRef.current) return;
    const alpha = 1 - Math.exp(-dt * 4.5);
    camera.position.lerp(desiredPos, alpha);
    controlsRef.current.target.lerp(desiredTarget, alpha);
    controlsRef.current.update();
    if (camera.position.distanceTo(desiredPos) < 0.02 && controlsRef.current.target.distanceTo(desiredTarget) < 0.02) {
      camera.position.copy(desiredPos);
      controlsRef.current.target.copy(desiredTarget);
      controlsRef.current.update();
      flyingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={PRESETS.inside.target}
      enableZoom
      enablePan
      zoomSpeed={0.9}
      panSpeed={0.75}
      minDistance={0.05}
      maxDistance={14}
      autoRotate={!reducedMotion && viewPreset === "overview"}
      autoRotateSpeed={0.45}
      enableDamping
      dampingFactor={0.06}
      onStart={() => {
        flyingRef.current = false;
      }}
    />
  );
}

export default function TiltBrushHeroModel({
  viewPreset,
  presetSeq,
  onLoaded,
  onError,
}: {
  viewPreset: StudioViewPreset;
  presetSeq: number;
  onLoaded: () => void;
  onError: () => void;
}) {
  const { reducedMotion } = usePreferences();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    let inView = true;
    const update = () => setVisible(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <div ref={wrapperRef} className="relative h-full w-full cursor-grab active:cursor-grabbing">
      <Canvas
        frameloop={visible ? "always" : "never"}
        dpr={[1, 1.25]}
        camera={{ position: PRESETS.inside.position, fov: 48, near: 0.05, far: 120 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            onError();
          });
        }}
        aria-label="Interactive 3D Tilt Brush studio space"
      >
        <ambientLight intensity={1.55} color="#fff6eb" />
        <hemisphereLight args={["#fff2e2", "#1c1612", 0.95]} />
        <directionalLight position={[5, 8, 6]} intensity={1.7} color="#f4c98a" />
        <directionalLight position={[-6, 4, -5]} intensity={1.0} color="#fb923c" />
        <pointLight position={[0, 1.2, 0]} intensity={1.4} distance={10} color="#ffe7cc" />
        <TiltBrushMesh onLoaded={onLoaded} onError={onError} />
        <CameraRig viewPreset={viewPreset} presetSeq={presetSeq} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
