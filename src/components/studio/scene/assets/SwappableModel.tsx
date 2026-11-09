"use client";

import { useGLTF } from "@react-three/drei";
import { Component, Suspense, useMemo, type ReactNode } from "react";
import * as THREE from "three";
import type { Vec3 } from "../studio-config";
import { useSceneSettings } from "../scene-context";
import { PROP_FALLBACKS } from "./prop-fallbacks";
import { studioAssets, type AssetEntry, type AssetSlot } from "./studio-assets";

/**
 * Renders the GLB configured for `slot`, or the procedural `children`
 * when no model is configured, while it streams in, or if it fails.
 *
 * Decoding: Meshopt-compressed GLBs are decoded locally (decoder ships
 * with three-stdlib). Draco is disabled so no decoder is fetched from a
 * CDN; compress models with gltfpack/gltf-transform using Meshopt.
 */
/** URLs that failed once: every other placement uses the stand-in without refetching. */
const failedUrls = new Set<string>();

export function SwappableModel({ slot, children, onFail }: { slot: AssetSlot; children: ReactNode; onFail?: ReactNode }) {
  const entry = studioAssets[slot];
  const { quality } = useSceneSettings();
  // `onFail` (set dressing) renders only when the model actually failed; `children` covers "no model", streaming and tier skips.
  if (entry.url && failedUrls.has(entry.url)) return <>{onFail ?? children}</>;
  if (!entry.url) return <>{children}</>;
  // Decorative models are skipped on the balanced tier (low-end GPUs, software renderers).
  if (entry.tier === "high" && quality !== "high") return <>{children}</>;
  return (
    <ModelBoundary fallback={onFail ?? children} slot={slot} url={entry.url}>
      <Suspense fallback={children}>
        <GltfModel entry={entry as AssetEntry & { url: string }} />
      </Suspense>
    </ModelBoundary>
  );
}

function GltfModel({ entry }: { entry: AssetEntry & { url: string } }) {
  const { scene } = useGLTF(entry.url, false, true);
  // Each placement gets its own clone so one GLB can be instanced many times.
  const object = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        // Only large silhouettes cast (opt-in per slot): every caster is redrawn into each shadow map.
        o.castShadow = entry.castShadow ?? false;
        o.receiveShadow = entry.receiveShadow ?? true;
        if (entry.tint) {
          const mesh = o as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
          mesh.material = mesh.material.clone();
          mesh.material.color.set(entry.tint);
        }
      }
    });
    return clone;
  }, [scene, entry.castShadow, entry.receiveShadow, entry.tint]);
  const scale = typeof entry.scale === "number" ? ([entry.scale, entry.scale, entry.scale] as const) : entry.scale;
  return <primitive object={object} position={entry.position} rotation={entry.rotation} scale={scale} />;
}

class ModelBoundary extends Component<{ fallback: ReactNode; slot: string; url: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    if (failedUrls.has(this.props.url)) return;
    failedUrls.add(this.props.url);
    console.warn(`[studio] model for slot "${this.props.slot}" failed to load; using procedural stand-in.`, error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Set dressing: places a model slot. While the model streams in or when the quality
 * tier skips it, nothing renders. If it FAILS to load, a minimal procedural stand-in
 * (`fallback`, else PROP_FALLBACKS[slot]) renders so the set never has holes.
 */
export function Prop({ slot, position, rotation, scale, fallback }: { slot: AssetSlot; position?: Vec3; rotation?: Vec3; scale?: number; fallback?: ReactNode }) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <SwappableModel slot={slot} onFail={fallback ?? PROP_FALLBACKS[slot]}>
        {null}
      </SwappableModel>
    </group>
  );
}

/** Preload every configured model as soon as the studio module loads. */
export function preloadStudioAssets() {
  Object.values(studioAssets).forEach((e) => {
    // Core models load with the scene; decorative ("high" tier) ones stream in only where they render.
    if (e.url && !e.tier) useGLTF.preload(e.url, false, true);
  });
}
