"use client";

import { Prop, SwappableModel } from "../assets/SwappableModel";
import { getMaterials } from "../materials";
import { Chair, Desk, IndicatorLight, Monitor, Peripherals, Plant, RBox, Screen } from "../primitives";
import type { ScreenKind } from "../screen-textures";
import { DEPARTMENT_SCENES, ROOM } from "../studio-config";

/**
 * DEPARTMENT 01: DIGITAL ENGINEERING
 * Two rows of developer workstations (dual monitors with live code,
 * website and app previews), a wall-mounted architecture display and
 * app-preview totems. Lighting lives in LightingController (config-driven).
 *
 * Asset slots: engineering.desk, engineering.chair, engineering.monitorStand,
 * engineering.appTotem, shared.plant.
 */
const X = DEPARTMENT_SCENES.engineering.x;

type Station = { x: number; z: number; screens: [ScreenKind, ScreenKind] };

const stations: Station[] = [
  { x: X - 2.6, z: -4.5, screens: ["code", "website"] },
  { x: X, z: -4.5, screens: ["architecture", "code"] },
  { x: X + 2.6, z: -4.5, screens: ["code", "app"] },
  { x: X - 2.6, z: -1.6, screens: ["website", "code"] },
  { x: X, z: -1.6, screens: ["code", "architecture"] },
];

function AppTotem({ position, rotation }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  const m = getMaterials();
  return (
    <group position={position} rotation={rotation}>
      <SwappableModel slot="engineering.appTotem">
        <mesh material={m.darkMetal} position={[0, 0.02, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.28, 0.32, 0.04, 28]} />
        </mesh>
        <mesh material={m.darkMetal} position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.95, 10]} />
        </mesh>
        <RBox args={[0.5, 0.98, 0.04]} radius={0.05} position={[0, 1.45, 0]} material={m.plastic} castShadow />
      </SwappableModel>
      <Screen kind="app" dept="engineering" size={[0.44, 0.9]} res={[256, 512]} position={[0, 1.45, 0.0215]} />
    </group>
  );
}

/** Small network/server cabinet; its activity LEDs are part of the ambient life of the room. */
function NetworkRack({ position }: { position: [number, number, number] }) {
  const m = getMaterials();
  return (
    <group position={position} rotation={[0, 0.5, 0]}>
      <SwappableModel slot="engineering.networkRack">
        <mesh material={m.plastic} position={[0, 0.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.6, 1.1, 0.55]} />
        </mesh>
      </SwappableModel>
      {[0.25, 0.45, 0.65, 0.85].map((y, row) =>
        [-0.18, -0.12, -0.06, 0, 0.06].map((x, col) => (
          <IndicatorLight
            key={`${row}-${col}`}
            dept="engineering"
            position={[x, y, 0.28]}
            size={0.008}
            color={col === 0 ? "#5b8cf6" : "#34d399"}
            pattern={col === 0 ? "steady" : "flicker"}
            period={3 + row * 0.7 + col * 0.31}
            phase={row * 0.37 + col * 0.11}
          />
        )),
      )}
    </group>
  );
}

export function EngineeringSet() {
  const m = getMaterials();
  return (
    <group name="engineering-set">
      {/* rug defines the zone on the shared concrete floor */}
      <mesh material={m.fabricBlue} rotation={[-Math.PI / 2, 0, 0]} position={[X - 0.3, 0.004, -3]} receiveShadow>
        <planeGeometry args={[7.6, 5.4]} />
      </mesh>

      {stations.map((s, i) => (
        <group key={`${s.x}${s.z}`} position={[s.x, 0, s.z]}>
          <Desk />
          <Monitor kind={s.screens[0]} dept="engineering" position={[-0.36, 0.755, -0.18]} rotation={[0, 0.12, 0]} res={[480, 300]} />
          <Monitor kind={s.screens[1]} dept="engineering" position={[0.36, 0.755, -0.18]} rotation={[0, -0.12, 0]} res={[480, 300]} />
          <Peripherals />
          {/* chair faces the monitors; its backrest points toward the visitor's camera */}
          <Chair position={[0, 0, 0.72]} rotation={[0, 0.12, 0]} />
          {/* CC0 desk dressing, varied per station so the rows do not look cloned */}
          {i === 0 && <Prop slot="engineering.deskLamp" position={[-0.68, 0.755, -0.2]} rotation={[0, 2.2, 0]} />}
          {i % 2 === 1 && <Prop slot="shared.deskPlant" position={[-0.68, 0.755, 0.2]} rotation={[0, i, 0]} />}
          {i === 1 && <Prop slot="engineering.stationery" position={[0.6, 0.755, 0.24]} rotation={[0, 0.3, 0]} />}
          {i === 3 && <Prop slot="engineering.notepads" position={[-0.5, 0.755, 0.2]} rotation={[0, 0.2, 0]} />}
        </group>
      ))}

      {/* back-wall storage either side of the architecture display, and open shelving */}
      <Prop slot="engineering.storageCabinet" position={[X - 2.65, 0, ROOM.back + 0.27]} />
      <Prop slot="engineering.storageCabinet" position={[X + 2.65, 0, ROOM.back + 0.27]} />
      <Prop slot="engineering.shelving" position={[X + 4.0, 0, ROOM.back + 0.3]} />
      {/* industrial pendants over the back row */}
      {[-2.6, 0, 2.6].map((dx) => (
        <Prop key={dx} slot="shared.pendant" position={[X + dx, ROOM.height, -4.5]} />
      ))}

      {/* wall-mounted architecture display */}
      <group position={[X, 2.35, ROOM.back + 0.12]}>
        <mesh material={m.plastic}>
          <boxGeometry args={[3.3, 1.9, 0.06]} />
        </mesh>
        <Screen kind="architecture" dept="engineering" size={[3.2, 1.8]} res={[1024, 576]} fps={6} position={[0, 0, 0.031]} />
      </group>

      <AppTotem position={[X + 2.4, 0, -1.2]} rotation={[0, -0.35, 0]} />
      <AppTotem position={[X + 3.3, 0, -1.6]} rotation={[0, -0.5, 0]} />

      <NetworkRack position={[X - 3.7, 0, -4.9]} />
      <Plant position={[X - 3.9, 0, -6.2]} scale={1.2} />
      <Plant position={[X + 4.0, 0, -5.5]} scale={0.9} />
    </group>
  );
}
