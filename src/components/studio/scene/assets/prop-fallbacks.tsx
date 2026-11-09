"use client";

import type { ReactNode } from "react";
import type { AssetSlot } from "./studio-assets";

/**
 * Minimal procedural stand-ins for set-dressing models. They render ONLY when a model
 * fails to load (network error, decoder blocked, corrupt file); a model that is merely
 * skipped by the quality tier, or still streaming, renders nothing as before.
 * Deliberately low-poly and un-textured: they keep the silhouette and scale, not the detail.
 */
const mat = (color: string, rough = 0.7, metal = 0) => <meshStandardMaterial color={color} roughness={rough} metalness={metal} />;

export const PROP_FALLBACKS: Partial<Record<AssetSlot, ReactNode>> = {
  "engineering.storageCabinet": (
    <mesh position={[0, 0.94, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.14, 1.88, 0.49]} />
      {mat("#2a3140", 0.6, 0.3)}
    </mesh>
  ),
  "engineering.shelving": (
    <group>
      {[0.05, 0.75, 1.45, 2.1].map((y) => (
        <mesh key={y} position={[0, y, 0]} receiveShadow>
          <boxGeometry args={[1.2, 0.03, 0.45]} />
          {mat("#4b5565", 0.5, 0.5)}
        </mesh>
      ))}
      {[-0.58, 0.58].map((x) => (
        <mesh key={x} position={[x, 1.07, 0]}>
          <boxGeometry args={[0.04, 2.14, 0.04]} />
          {mat("#4b5565", 0.5, 0.5)}
        </mesh>
      ))}
    </group>
  ),
  "engineering.deskLamp": (
    <group>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.07, 0.08, 0.04, 16]} />
        {mat("#7d8796", 0.4, 0.6)}
      </mesh>
      <mesh position={[0.05, 0.22, 0]} rotation={[0, 0, -0.25]}>
        <cylinderGeometry args={[0.008, 0.008, 0.45, 8]} />
        {mat("#7d8796", 0.4, 0.6)}
      </mesh>
    </group>
  ),
  "engineering.stationery": (
    <mesh position={[0, 0.03, 0]}>
      <boxGeometry args={[0.3, 0.05, 0.08]} />
      {mat("#3a4252")}
    </mesh>
  ),
  "engineering.notepads": (
    <mesh position={[0, 0.02, 0]}>
      <boxGeometry args={[0.2, 0.04, 0.28]} />
      {mat("#e6dcc8", 0.9)}
    </mesh>
  ),
  "content.productVaseTall": (
    <mesh position={[0, 0.2, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.09, 0.4, 20]} />
      {mat("#d8cdb9", 0.35)}
    </mesh>
  ),
  "content.productVaseShort": (
    <mesh position={[0, 0.155, 0]} castShadow>
      <sphereGeometry args={[0.1, 20, 14]} />
      {mat("#b9a68a", 0.35)}
    </mesh>
  ),
  "growth.loungeChair": (
    <group>
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.7, 0.3, 0.7]} />
        {mat("#3b4a63", 0.85)}
      </mesh>
      <mesh position={[0, 0.55, -0.3]} castShadow>
        <boxGeometry args={[0.7, 0.5, 0.12]} />
        {mat("#3b4a63", 0.85)}
      </mesh>
    </group>
  ),
  "growth.loungeTable": (
    <mesh position={[0, 0.2, 0]}>
      <cylinderGeometry args={[0.35, 0.35, 0.4, 24]} />
      {mat("#5a4a3a", 0.6)}
    </mesh>
  ),
  "shared.deskPlant": (
    <group>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.06, 0.05, 0.12, 12]} />
        {mat("#c9c2b4", 0.8)}
      </mesh>
      <mesh position={[0, 0.17, 0]}>
        <icosahedronGeometry args={[0.07, 1]} />
        {mat("#4f7a52", 0.9)}
      </mesh>
    </group>
  ),
  "shared.pendant": (
    <group>
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 1.2, 6]} />
        {mat("#1c212b")}
      </mesh>
      <mesh position={[0, -1.25, 0]}>
        <coneGeometry args={[0.2, 0.18, 20, 1, true]} />
        {mat("#2a3140", 0.5, 0.5)}
      </mesh>
    </group>
  ),
};
