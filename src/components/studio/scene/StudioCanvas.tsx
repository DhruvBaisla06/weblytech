"use client";

import { Environment } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { DepartmentId } from "@/content/departments";
import { studio } from "../studio-store";
import { preloadStudioAssets } from "./assets/SwappableModel";
import { DepartmentInteraction } from "./DepartmentInteraction";
import { LightingController } from "./LightingController";
import { onTextureLoaded } from "./materials";
import { MotionDirector } from "./MotionDirector";
import { RenderScheduler } from "./RenderScheduler";
import { SceneSettingsContext, type SceneQuality } from "./scene-context";
import { ContentStudioSet } from "./sets/ContentStudioSet";
import { EngineeringSet } from "./sets/EngineeringSet";
import { GrowthLabSet } from "./sets/GrowthLabSet";
import { StudioCamera } from "./StudioCamera";
import { CAMERA } from "./studio-config";
import { StudioEnvironment } from "./StudioEnvironment";
import { StudioGrounding } from "./StudioGrounding";

preloadStudioAssets();

/** Initial quality tier from cheap device signals; the RenderScheduler can still step down. */
/** Development-only QA override: ?quality=high|balanced pins the tier (compiled out of production). */
function forcedQuality(): SceneQuality | null {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search).get("quality");
  return q === "high" || q === "balanced" || q === "lite" ? q : null;
}

function initialQuality(): SceneQuality {
  const forced = forcedQuality();
  if (forced) return forced;
  if (typeof navigator === "undefined") return "high";
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  return cores <= 4 || memory <= 4 ? "balanced" : "high";
}

/** Software rasterisers (SwiftShader, llvmpipe) cannot afford reflections and shadows. */
function isSoftwareRenderer(gl: THREE.WebGLRenderer) {
  try {
    const ctx = gl.getContext();
    const ext = ctx.getExtension("WEBGL_debug_renderer_info");
    const name = String(ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER));
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch {
    return false;
  }
}

/** Requests a frame whenever a PBR texture finishes loading (the canvas renders on demand). */
function TextureInvalidator() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => onTextureLoaded(() => invalidate()), [invalidate]);
  return null;
}

/**
 * Image-based lighting from a CC0 studio HDRI (Poly Haven "Studio Small 09", 1k).
 * Used for reflections and soft ambient only: it is never shown as the background,
 * and its strength follows the house-light level (LightingController), so focus
 * dimming still reads. Loads in its own Suspense boundary and never blocks the scene.
 */
function StudioIBL() {
  return (
    <Suspense fallback={null}>
      <Environment files="/textures/hdri/studio_small_09_1k.hdr" background={false} />
    </Suspense>
  );
}

export type StudioCanvasProps = {
  reducedMotion: boolean;
  onEnter: (id: DepartmentId) => void;
  onReady: () => void;
  onContextLost: () => void;
};

/**
 * Client-only entry point for the 3D studio (loaded with next/dynamic,
 * ssr: false, from StudioHero). Composition:
 *   StudioEnvironment · EngineeringSet · ContentStudioSet · GrowthLabSet
 *   LightingController · StudioCamera · MotionDirector (GSAP timelines)
 *   DepartmentInteraction · RenderScheduler
 */
export default function StudioCanvas({ reducedMotion, onEnter, onReady, onContextLost }: StudioCanvasProps) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [quality, setQuality] = useState<SceneQuality>(initialQuality);
  const [onScreen, setOnScreen] = useState(true);

  // Stop rendering entirely when the studio is scrolled away or the tab is hidden.
  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    let visible = true;
    const update = () => setOnScreen(visible && document.visibilityState === "visible");
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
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
    <div ref={wrapper} className="absolute inset-0" data-quality={quality}>
      <SceneSettingsContext.Provider value={{ reducedMotion, quality }}>
        <Canvas
          frameloop={onScreen ? "demand" : "never"}
          shadows="percentage"
          dpr={quality === "high" ? [1, 1.75] : quality === "balanced" ? [1, 1.25] : 0.65}
          camera={{ fov: CAMERA.fov, near: 0.1, far: 80, position: CAMERA.overview.position }}
          gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
          onCreated={({ gl, scene, camera }) => {
            // Development-only handle for performance QA (renderer stats); compiled out of production.
            if (process.env.NODE_ENV !== "production") (window as unknown as { __studio?: unknown }).__studio = { gl, scene, camera };
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.05; // fixed: focus changes never shift global exposure
            if (isSoftwareRenderer(gl) && !forcedQuality()) setQuality("lite");
            gl.domElement.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
              onContextLost();
            });
            // Wait a frame so the first visible frame is lit and positioned.
            requestAnimationFrame(() => onReady());
          }}
          onPointerMissed={() => studio.clear()}
          aria-hidden
        >
          <StudioIBL />
          <TextureInvalidator />
          <StudioEnvironment />
          <EngineeringSet />
          <ContentStudioSet />
          <GrowthLabSet />
          <LightingController />
          <MotionDirector />
          <StudioCamera />
          <DepartmentInteraction onEnter={onEnter} />
          <RenderScheduler quality={quality} onSlow={() => !forcedQuality() && setQuality((q) => (q === "high" ? "balanced" : "lite"))} />
          <StudioGrounding />
        </Canvas>
      </SceneSettingsContext.Provider>
    </div>
  );
}
