"use client";

import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { studio } from "../studio-store";
import { rig } from "./rig-state";
import { useSceneSettings } from "./scene-context";
import { CAMERA } from "./studio-config";

const damp = THREE.MathUtils.damp;
const look = new THREE.Vector3();

/**
 * STUDIO CAMERA
 * Applies the camera proxy that the GSAP timelines own (rig.camera) and adds
 * two things GSAP never touches: the travel arc offset and a damped pointer
 * parallax in the overview shot. It never animates position itself, so there
 * is exactly one animation system per property.
 */
export function StudioCamera() {
  const { reducedMotion } = useSceneSettings();

  useFrame((state, dt) => {
    const { focused, phase } = studio.get();
    const allowParallax = !focused && phase === "ready" && !reducedMotion;
    const gx = allowParallax ? state.pointer.x * CAMERA.parallax.x : 0;
    const gy = allowParallax ? state.pointer.y * CAMERA.parallax.y : 0;
    rig.parallax.x = damp(rig.parallax.x, gx, CAMERA.parallax.damping, dt);
    rig.parallax.y = damp(rig.parallax.y, gy, CAMERA.parallax.damping, dt);
    rig.parallaxSettled = Math.abs(rig.parallax.x - gx) < 0.002 && Math.abs(rig.parallax.y - gy) < 0.002;

    const { position: p, look: l, arc } = rig.camera;
    state.camera.position.set(p.x + rig.parallax.x, p.y + rig.parallax.y, p.z + arc);
    state.camera.lookAt(look.set(l.x, l.y, l.z));

    // On narrow portrait screens (phones), widen vertical FOV in overview so all three departments
    // stay visible together, then tighten FOV when zoomed into a focused department.
    const cam = state.camera as THREE.PerspectiveCamera;
    if ("fov" in cam) {
      const aspect = state.size.width / Math.max(1, state.size.height);
      const overviewFov = aspect < 1.1 ? Math.min(74, Math.max(CAMERA.fov, CAMERA.fov / Math.max(aspect, 0.56))) : CAMERA.fov;
      const focusedFov = aspect < 1.1 ? 52 : CAMERA.fov;
      const targetFov = focused ? focusedFov : overviewFov;
      const nextFov = damp(cam.fov, targetFov, 4, dt);
      if (Math.abs(nextFov - cam.fov) > 0.02) {
        cam.fov = nextFov;
        cam.updateProjectionMatrix();
      }
    }
  });

  return null;
}
