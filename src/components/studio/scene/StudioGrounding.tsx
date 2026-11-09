"use client";

import { ContactShadows } from "@react-three/drei";
import { ROOM } from "./studio-config";

/**
 * Grounding pass: soft contact shadows under every desk, stand and table.
 * Rendered ONCE (frames={1}) because the furniture never moves, so it costs
 * nothing per frame. Applies on both quality tiers, which matters most on
 * "balanced", where real-time spotlight shadows are switched off.
 *
 * Post-processing was evaluated (a restrained bloom) and removed: it added
 * only a faint halo on the cyclorama, not worth a full-screen pass per frame.
 */
export function StudioGrounding() {
  return (
    <ContactShadows
      position={[0, 0.006, (ROOM.front + ROOM.back) / 2]}
      scale={[ROOM.halfWidth * 2, ROOM.front - ROOM.back]}
      resolution={1024}
      far={3}
      blur={2.2}
      opacity={0.6}
      color="#000000"
      frames={1}
    />
  );
}
