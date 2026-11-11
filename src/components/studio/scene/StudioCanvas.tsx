"use client";

import { Environment } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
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

const QUALITY_KEY = "webly:studio-quality";
const RANK: Record<SceneQuality, number> = { high: 2, balanced: 1, lite: 0 };

/** Integrated and mobile GPUs on which the full tier never held its frame rate (the monitor always demoted them). */
const WEAK_GPU = /Intel\(R\) (UHD|HD) Graphics|Intel\(R\) Graphics(?! Xe)|\bMali\b|\bAdreno\b|PowerVR/i;

function probeGpuName(): string {
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!ctx) return "";
    const ext = ctx.getExtension("WEBGL_debug_renderer_info");
    const name = String(ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER));
    ctx.getExtension("WEBGL_lose_context")?.loseContext();
    return name;
  } catch {
    return "";
  }
}

/** The tier the monitor settled on earlier in this browser session, if any (sessionStorage only; nothing persistent). */
function storedQuality(): SceneQuality | null {
  try {
    const v = window.sessionStorage.getItem(QUALITY_KEY);
    return v === "balanced" || v === "lite" ? v : null;
  } catch {
    return null;
  }
}

/**
 * Starting at the tier the device will end up at avoids compiling a heavier tier that is thrown away seconds later.
 * Signals: reduced cores or memory, a known weak integrated GPU, and the tier already settled this session.
 * The RenderScheduler's monitor can still step down (never up) if the guess was optimistic.
 */
function initialQuality(): SceneQuality {
  const forced = forcedQuality();
  if (forced) return forced;
  if (typeof navigator === "undefined") return "high";
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  let tier: SceneQuality = cores <= 4 || memory <= 4 || WEAK_GPU.test(probeGpuName()) ? "balanced" : "high";
  const stored = storedQuality();
  if (stored && RANK[stored] < RANK[tier]) tier = stored;
  return tier;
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

/** Upper bound on one warm-up: after this the scene renders anyway (a driver without the extension, a stuck compile). */
const WARMUP_TIMEOUT_MS = 20_000;
/** How long the first warm-up waits for the image-based-lighting environment before compiling without it. */
const ENVIRONMENT_WAIT_MS = 6_000;

/**
 * SHADER WARM-UP
 * three.js verifies each of this scene's roughly 75 shader programs with a synchronous link query the first time it
 * is used. On integrated GPUs that froze the whole page: measured on an Intel UHD laptop, 27 s of main-thread
 * blocking and a 9 s single task for a first-time visitor, and the same again every time the adaptive quality tier
 * changed (a tier change alters the shader variants of every material).
 * `compileAsync` starts every link at once and waits for them with KHR_parallel_shader_compile, off the main
 * thread, so the first frame finds the programs ready (measured cold: 27 s down to 10 s at the high tier, 8.6 s down
 * to 1.6 s at the balanced tier). It runs for the initial tier and again after every tier change; the canvas keeps its
 * last frame and does not render (frameloop "never") until the matching warm-up has finished, and the intro does
 * not start before the first one ends.
 *
 * The first warm-up waits for `scene.environment` (the HDR reflections), because an environment map changes the
 * shader variant of every material and compiling before it arrives would be repeated. Materials that appear later
 * (streamed models) still compile on first use. A sliced variant (reveal meshes in batches) was measured and was
 * not better, so it is not used.
 */
function ShaderWarmup({ quality, onWarm }: { quality: SceneQuality; onWarm: (quality: SceneQuality) => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let live = true;
    let poll: ReturnType<typeof setTimeout> | undefined;
    const done = () => {
      if (live) onWarm(quality);
    };
    const timeout = setTimeout(done, WARMUP_TIMEOUT_MS);
    const started = performance.now();
    performance.mark("studio:warmup-start:" + quality); // User Timing marks: visible in DevTools, read by the end-to-end checks
    const waitForEnvironment = () =>
      new Promise<void>((resolve) => {
        const tick = () => {
          if (!live || scene.environment || performance.now() - started > ENVIRONMENT_WAIT_MS) resolve();
          else poll = setTimeout(tick, 40);
        };
        tick();
      });
    // Any failure (unsupported extension, lost context) must not leave the scene blank: start rendering anyway.
    waitForEnvironment()
      .then(() => (live ? gl.compileAsync(scene, camera) : undefined))
      .then(() => performance.mark("studio:warmup-compiled:" + quality))
      .then(done, done);
    return () => {
      live = false;
      clearTimeout(timeout);
      clearTimeout(poll);
    };
  }, [gl, scene, camera, quality, onWarm]);
  return null;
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
  // The tier whose shaders have finished warming up. Rendering waits until it matches the current tier.
  const [compiledFor, setCompiledFor] = useState<SceneQuality | null>(null);
  const onWarm = useCallback((q: SceneQuality) => setCompiledFor(q), []);
  const warm = compiledFor === quality;
  const everWarm = compiledFor !== null;
  const readyRef = useRef(onReady);
  useEffect(() => {
    readyRef.current = onReady;
  }, [onReady]);

  // Tell the page the scene is visible once the first lit frame has been drawn after the first warm-up.
  useEffect(() => {
    if (!everWarm) return;
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => readyRef.current());
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [everWarm]);

  // Remember a step-down for the rest of this session so a revisit does not compile the heavier tier again.
  useEffect(() => {
    if (quality === "high") return;
    try {
      window.sessionStorage.setItem(QUALITY_KEY, quality);
    } catch {}
  }, [quality]);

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
          frameloop={onScreen && warm ? "demand" : "never"}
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
            // onReady fires after the shader warm-up and the first frame (see ShaderWarmup and the effect above).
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
          {/* The intro starts only after the shaders are ready, so its first seconds are not spent behind the loading screen. */}
          {everWarm && <MotionDirector />}
          <StudioCamera />
          <DepartmentInteraction onEnter={onEnter} />
          <RenderScheduler quality={quality} onSlow={() => !forcedQuality() && setQuality((q) => (q === "high" ? "balanced" : "lite"))} />
          <StudioGrounding />
          <ShaderWarmup quality={quality} onWarm={onWarm} />
        </Canvas>
      </SceneSettingsContext.Provider>
    </div>
  );
}
