"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { studio } from "../../studio-store";
import { Prop, SwappableModel } from "../assets/SwappableModel";
import { getMaterials } from "../materials";
import { Chair, Desk, IndicatorLight, Monitor, Peripherals, Practical, RBox, Screen } from "../primitives";
import { useSceneSettings } from "../scene-context";
import { DEPARTMENT_SCENES, DEPARTMENT_ORDER, SUBJECT as SUBJECT_POS } from "../studio-config";

/**
 * DEPARTMENT 02: CONTENT STUDIO
 * A cyclorama filming set with a product on a pedestal, key and fill
 * softboxes, an overhead truss, a cinema camera on a fluid-head tripod
 * (which pans to follow the focused department), a camera slider and
 * editing / design workstations. Lighting lives in LightingController.
 *
 * Asset slots: content.cinemaCamera, content.tripod, content.softbox,
 * content.slider, content.pedestal, engineering.desk/chair (shared furniture).
 */
const X = DEPARTMENT_SCENES.content.x;
const SUBJECT = new THREE.Vector3(...SUBJECT_POS);
const damp = THREE.MathUtils.damp;

/* ------------------------------------------------------------------ */

/** Twin-tube carbon tripod legs with a mid-level spreader and a 100 mm bowl. */
function TripodLegs({ height }: { height: number }) {
  const m = getMaterials();
  const spread = 0.48;
  const length = Math.hypot(spread, height);
  const tilt = Math.atan2(spread, height);
  return (
    <group position={[0, height, 0]}>
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, (i / 3) * Math.PI * 2, 0]}>
          <group rotation={[-tilt, 0, 0]}>
            {/* twin tubes */}
            {[-0.018, 0.018].map((x) => (
              <mesh key={x} material={m.anodised} position={[x, -length * 0.45, 0]} castShadow>
                <cylinderGeometry args={[0.011, 0.011, length * 0.9, 10]} />
              </mesh>
            ))}
            {/* lower single section + leg lock + foot */}
            <mesh material={m.brushedAluminium} position={[0, -length * 0.9, 0]}>
              <cylinderGeometry args={[0.009, 0.009, length * 0.2, 8]} />
            </mesh>
            <RBox args={[0.06, 0.035, 0.03]} radius={0.006} material={m.rubberGrip} position={[0, -length * 0.62, 0]} />
            <mesh material={m.rubberGrip} position={[0, -length + 0.012, 0]}>
              <cylinderGeometry args={[0.018, 0.022, 0.024, 12]} />
            </mesh>
          </group>
          {/* mid-level spreader arm toward the centre column */}
          <mesh material={m.anodised} position={[0, -height * 0.55, 0.11]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.22, 6]} />
          </mesh>
        </group>
      ))}
      <mesh material={m.anodised} position={[0, -height * 0.55, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.03, 12]} />
      </mesh>
      {/* bowl */}
      <mesh material={m.anodised} position={[0, -0.035, 0]}>
        <cylinderGeometry args={[0.075, 0.06, 0.07, 24]} />
      </mesh>
    </group>
  );
}

/** Cinema camera package: body, cine lens, follow focus, rods, matte box, handle, EVF, side monitor and V-mount battery. Lens points toward −z. */
function CinemaCameraBody() {
  const m = getMaterials();
  return (
    <group>
      {/* baseplate + dovetail */}
      <RBox args={[0.12, 0.018, 0.3]} radius={0.004} material={m.anodised} position={[0, 0.009, -0.03]} />
      {/* 15 mm rods running forward under the lens */}
      {[-0.03, 0.03].map((x) => (
        <mesh key={x} material={m.brushedAluminium} position={[x, 0.03, -0.17]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.0075, 0.0075, 0.38, 10]} />
        </mesh>
      ))}
      {/* body */}
      <RBox args={[0.14, 0.15, 0.22]} radius={0.014} material={m.anodised} position={[0, 0.11, 0]} castShadow />
      {/* side fan vents + control buttons (operator side, +x) */}
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} material={m.plastic} position={[0.0705, 0.13, -0.06 + i * 0.022]}>
          <boxGeometry args={[0.002, 0.06, 0.009]} />
        </mesh>
      ))}
      {[0, 1, 2].map((i) => (
        <mesh key={i} material={m.keycapLight} position={[0.0705, 0.06, 0.03 + i * 0.022]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.006, 0.006, 0.004, 12]} />
        </mesh>
      ))}
      {/* lens mount */}
      <mesh material={m.brushedAluminium} position={[0, 0.11, -0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.02, 32]} />
      </mesh>
      {/* cine lens: barrel, focus ring (geared), iris ring, front element */}
      <group position={[0, 0.11, -0.13]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh material={m.plastic} position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.044, 0.046, 0.12, 32]} />
        </mesh>
        <mesh material={m.rubberGrip} position={[0, 0.045, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.03, 32]} />
        </mesh>
        {[0.035, 0.045, 0.055].map((y) => (
          <mesh key={y} material={m.anodised} position={[0, y, 0]}>
            <torusGeometry args={[0.05, 0.0025, 4, 32]} />
          </mesh>
        ))}
        <mesh material={m.keycapLight} position={[0, 0.09, 0]}>
          <cylinderGeometry args={[0.047, 0.047, 0.012, 32]} />
        </mesh>
        <mesh material={m.plastic} position={[0, 0.13, 0]}>
          <cylinderGeometry args={[0.054, 0.048, 0.04, 32]} />
        </mesh>
        <mesh material={m.glassLens} position={[0, 0.151, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.002, 32]} />
        </mesh>
      </group>
      {/* follow-focus unit on the rods, gear meshing with the focus ring */}
      <group position={[0.068, 0.07, -0.175]}>
        <RBox args={[0.035, 0.07, 0.04]} radius={0.006} material={m.anodised} />
        <mesh material={m.brushedAluminium} position={[-0.02, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.013, 0.013, 0.012, 16]} />
        </mesh>
        <mesh material={m.keycapLight} position={[0.022, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.008, 20]} />
        </mesh>
      </group>
      {/* matte box: four-sided hood with top and side flags */}
      <group position={[0, 0.11, -0.335]}>
        <mesh material={m.plastic} rotation={[Math.PI / 2, Math.PI / 4, 0]}>
          <cylinderGeometry args={[0.135, 0.085, 0.07, 4, 1, true]} />
        </mesh>
        <mesh material={m.plastic} position={[0, 0.098, -0.06]} rotation={[-0.15, 0, 0]}>
          <boxGeometry args={[0.2, 0.003, 0.11]} />
        </mesh>
        {[-0.1, 0.1].map((x) => (
          <mesh key={x} material={m.plastic} position={[x, 0, -0.05]} rotation={[0, x > 0 ? 0.15 : -0.15, 0]}>
            <boxGeometry args={[0.003, 0.15, 0.09]} />
          </mesh>
        ))}
      </group>
      {/* top handle on two posts */}
      <RBox args={[0.028, 0.026, 0.2]} radius={0.01} material={m.rubberGrip} position={[0, 0.235, -0.01]} />
      {[-0.07, 0.06].map((z) => (
        <mesh key={z} material={m.anodised} position={[0, 0.2, z]}>
          <boxGeometry args={[0.02, 0.05, 0.02]} />
        </mesh>
      ))}
      {/* V-mount battery on the back */}
      <RBox args={[0.1, 0.12, 0.045]} radius={0.008} material={m.plastic} position={[0, 0.1, 0.135]} />
      <mesh material={m.keycapLight} position={[0, 0.13, 0.158]}>
        <boxGeometry args={[0.05, 0.012, 0.002]} />
      </mesh>
      {/* EVF with eyecup (operator side, rear) */}
      <group position={[-0.085, 0.2, 0.06]}>
        <RBox args={[0.04, 0.045, 0.1]} radius={0.01} material={m.anodised} />
        <mesh material={m.rubberGrip} position={[0, 0, 0.065]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.024, 0.02, 0.035, 16]} />
        </mesh>
      </group>
      {/* side monitor on an articulating arm */}
      <mesh material={m.brushedAluminium} position={[0.095, 0.22, 0.03]} rotation={[0, 0, -0.6]}>
        <cylinderGeometry args={[0.006, 0.006, 0.07, 8]} />
      </mesh>
      <group position={[0.14, 0.26, 0.05]} rotation={[0, -0.6, 0]}>
        <RBox args={[0.17, 0.11, 0.022]} radius={0.006} material={m.anodised} />
        <Screen kind="monitor-grade" dept="content" size={[0.15, 0.085]} res={[256, 150]} position={[0, 0, 0.0115]} />
      </group>
      {/* tally light */}
      <IndicatorLight dept="content" position={[0.06, 0.19, -0.11]} color="#ef4444" pattern="blink" period={1.6} size={0.009} />
    </group>
  );
}

/** Scratch vector for the single camera rig's idle framing. */
const IDLE_TARGET = new THREE.Vector3();

const RIG_TARGETS = Object.fromEntries(
  DEPARTMENT_ORDER.map((id) => [id, new THREE.Vector3(...DEPARTMENT_SCENES[id].rigTarget)]),
) as Record<(typeof DEPARTMENT_ORDER)[number], THREE.Vector3>;

/**
 * The physical camera rig. Its fluid head pans and tilts toward the
 * focused department, echoing the visitor's virtual camera.
 */
function CameraRig({ position }: { position: [number, number, number] }) {
  const head = useRef<THREE.Group>(null);
  const world = useMemo(() => new THREE.Vector3(...position), [position]);
  const { reducedMotion } = useSceneSettings();
  const height = 1.3;

  useFrame((state, dt) => {
    if (!head.current) return;
    const { focused } = studio.get();
    // Idle: the operator slowly reframes the set. Focused: it swings to the department.
    const t = state.clock.elapsedTime;
    const drift = reducedMotion ? 0 : Math.sin(t * 0.11) * 0.7;
    const target = focused ? RIG_TARGETS[focused] : IDLE_TARGET.set(SUBJECT.x + drift, SUBJECT.y + Math.sin(t * 0.07) * 0.15, SUBJECT.z);
    const dx = target.x - world.x;
    const dz = target.z - world.z;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(target.y - (world.y + height + 0.1), Math.hypot(dx, dz));
    const lambda = reducedMotion ? 20 : 2.6;
    head.current.rotation.y = damp(head.current.rotation.y, yaw, lambda, dt);
    head.current.rotation.x = damp(head.current.rotation.x, pitch, lambda, dt);
  });

  const m = getMaterials();
  return (
    <group position={position}>
      <SwappableModel slot="content.tripod">
        <TripodLegs height={height} />
      </SwappableModel>
      <group ref={head} position={[0, height + 0.02, 0]} rotation={[0, 0, 0]}>
        <mesh material={m.darkMetal} position={[0, 0.03, 0]}>
          <boxGeometry args={[0.12, 0.06, 0.14]} />
        </mesh>
        {/* pan handle */}
        <mesh material={m.darkMetal} position={[0.05, 0.02, 0.32]} rotation={[0.35, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.42, 8]} />
        </mesh>
        {/* the camera body sits on the animated head, so a GLB swap keeps the pan/tilt */}
        <group position={[0, 0.06, 0]}>
          <SwappableModel slot="content.cinemaCamera">
            <CinemaCameraBody />
          </SwappableModel>
        </group>
      </group>
    </group>
  );
}

/** Camera slider with a carriage that tracks while the department is focused. */
function CameraSlider({ position }: { position: [number, number, number] }) {
  const m = getMaterials();
  const carriage = useRef<THREE.Group>(null);
  const t = useRef(0);
  const { reducedMotion } = useSceneSettings();
  const half = 0.85;

  useFrame((_, dt) => {
    if (!carriage.current) return;
    const focused = studio.get().focused === "content";
    // Slow creep while idle; a proper tracking move while the department is focused.
    if (!reducedMotion) t.current += dt * (focused ? 0.6 : 0.12);
    const goal = Math.sin(t.current) * (half - 0.1);
    carriage.current.position.x = damp(carriage.current.position.x, goal, 2, dt);
  });

  return (
    <group position={position} rotation={[0, 0.25, 0]}>
      <SwappableModel slot="content.slider">
      {[-half, half].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh material={m.darkMetal} position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.84, 8]} />
          </mesh>
          <mesh material={m.darkMetal} position={[0, 0.01, 0]}>
            <boxGeometry args={[0.3, 0.02, 0.06]} />
          </mesh>
        </group>
      ))}
      {[-0.035, 0.035].map((z) => (
        <mesh key={z} material={m.metal} position={[0, 0.86, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, half * 2 + 0.1, 10]} />
        </mesh>
      ))}
      </SwappableModel>
      <group ref={carriage} position={[-half + 0.12, 0.88, 0]}>
        <mesh material={m.darkMetal}>
          <boxGeometry args={[0.16, 0.03, 0.12]} />
        </mesh>
        <group position={[0, 0.02, 0]} rotation={[0, 0.15, 0]} scale={0.85}>
          <CinemaCameraBody />
        </group>
      </group>
    </group>
  );
}

/** Softbox on a C-stand: turtle base with sandbag, riser column, grip head, speed ring and a fabric shell with a diffusion front. */
function Softbox({ position, aim, size = 0.64 }: { position: [number, number, number]; aim: THREE.Vector3; size?: number }) {
  const m = getMaterials();
  const head = useRef<THREE.Group>(null);
  const poleH = 1.75;
  useEffect(() => {
    if (!head.current) return;
    head.current.lookAt(aim);
  }, [aim]);
  return (
    <group position={position}>
      <SwappableModel slot="content.softbox">
        {/* C-stand turtle base: three staggered legs */}
        {[0, 1, 2].map((i) => (
          <group key={i} rotation={[0, (i / 3) * Math.PI * 2, 0]}>
            <mesh material={m.chrome} position={[0, 0.06 + i * 0.05, 0.22]} rotation={[Math.PI / 2 - 0.12, 0, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 0.46, 8]} />
            </mesh>
            <mesh material={m.rubberGrip} position={[0, 0.012, 0.44]}>
              <cylinderGeometry args={[0.014, 0.014, 0.02, 8]} />
            </mesh>
          </group>
        ))}
        {/* sandbag over the low leg */}
        <RBox args={[0.12, 0.06, 0.26]} radius={0.03} material={m.sandbag} position={[0, 0.05, 0.25]} rotation={[0, 0, 0.1]} castShadow />
        {/* riser column: three telescoping sections */}
        {[
          [0.016, 0, 0.75],
          [0.013, 0.75, 0.6],
          [0.01, 1.35, 0.42],
        ].map(([r, y0, len]) => (
          <mesh key={y0} material={m.chrome} position={[0, y0 + len / 2, 0]} castShadow>
            <cylinderGeometry args={[r, r, len, 10]} />
          </mesh>
        ))}
        {[0.75, 1.35].map((y) => (
          <mesh key={y} material={m.rubberGrip} position={[0, y, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.04, 10]} />
          </mesh>
        ))}
        {/* grip head knuckle */}
        <mesh material={m.anodised} position={[0, poleH + 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.05, 16]} />
        </mesh>
      </SwappableModel>
      <group ref={head} position={[0, poleH, 0]}>
        {/* speed ring */}
        <mesh material={m.anodised} position={[0, 0, -0.04]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.11, 0.012, 8, 32]} />
        </mesh>
        {/* fabric shell: square frustum, flared toward the subject */}
        <group rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.17]}>
          <mesh material={m.nylon} rotation={[0, Math.PI / 4, 0]} castShadow>
            <cylinderGeometry args={[size / Math.SQRT2, 0.12, 0.42, 4, 1, true]} />
          </mesh>
        </group>
        {/* recessed lip around the diffusion panel */}
        <mesh material={m.nylon} position={[0, 0, 0.385]}>
          <boxGeometry args={[size + 0.02, size + 0.02, 0.008]} />
        </mesh>
        <Practical dept="content" size={[size, size, 0.01]} position={[0, 0, 0.392]} color="#fff1dc" base={0.04} />
      </group>
    </group>
  );
}

/** Product plinth with the hero products: two CC0 ceramic vases (a simple bottle shows while they stream in or if they fail). */
function Pedestal() {
  const m = getMaterials();
  const bottle = useMemo(() => {
    const pts = [
      [0, 0],
      [0.09, 0],
      [0.1, 0.02],
      [0.1, 0.22],
      [0.07, 0.28],
      [0.035, 0.31],
      [0.035, 0.38],
      [0, 0.38],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 32);
  }, []);
  return (
    <group position={[SUBJECT.x, 0, SUBJECT.z]}>
      <SwappableModel slot="content.pedestal">
        <mesh material={m.laminate} position={[0, 0.35, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.7, 48]} />
        </mesh>
        <mesh material={m.anodised} position={[0, 0.006, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.012, 48]} />
        </mesh>
      </SwappableModel>
      <Prop slot="content.productVaseTall" position={[-0.07, 0.7, 0.02]} fallback={<mesh geometry={bottle} material={m.lens} castShadow />} />
      <Prop slot="content.productVaseShort" position={[0.15, 0.7, 0.08]} rotation={[0, 0.6, 0]} />
    </group>
  );
}

/** Overhead truss with fresnel fixtures. */
function Truss() {
  const m = getMaterials();
  return (
    <group position={[X, 4.3, -2.8]}>
      <SwappableModel slot="content.lightingTruss">
        {[-0.15, 0.15].map((z) => (
          <mesh key={z} material={m.metal} position={[0, 0, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 6.4, 8]} />
          </mesh>
        ))}
      </SwappableModel>
      {[-2.4, -0.8, 0.8, 2.4].map((x) => (
        <group key={x} position={[x, -0.2, 0]} rotation={[0.6, 0, 0]}>
          <SwappableModel slot="content.fresnel">
            <mesh material={m.plastic}>
              <cylinderGeometry args={[0.1, 0.12, 0.26, 16]} />
            </mesh>
          </SwappableModel>
          <Practical dept="content" size={[0.16, 0.01, 0.16]} position={[0, -0.135, 0]} color="#ffe2b8" base={0.02} />
        </group>
      ))}
    </group>
  );
}

export function ContentStudioSet() {
  return (
    <group name="content-studio-set">
      <Cyclorama position={[X, 0, -2.2]} />
      <Pedestal />
      <Truss />
      <Softbox position={[X - 2.3, 0, -1.6]} aim={SUBJECT} />
      <Softbox position={[X + 2.2, 0, -2.1]} aim={SUBJECT} size={0.5} />
      <CameraRig position={[X + 0.6, 0, 0.7]} />
      <CameraSlider position={[X - 1.7, 0, -0.4]} />

      {/* editing workstation */}
      <group position={[X - 2.9, 0, 2.2]} rotation={[0, 0.25, 0]}>
        <Desk w={1.5} top="laminate" />
        <Monitor kind="timeline" dept="content" w={0.7} h={0.4} position={[-0.3, 0.755, -0.16]} rotation={[0, 0.1, 0]} />
        <Monitor kind="monitor-grade" dept="content" w={0.5} h={0.28} position={[0.45, 0.755, -0.16]} rotation={[0, -0.2, 0]} res={[384, 216]} />
        <Peripherals />
        <Chair position={[0, 0, 0.7]} />
        <Prop slot="shared.deskPlant" position={[0.66, 0.755, 0.22]} />
      </group>

      {/* design workstation */}
      <group position={[X + 3.0, 0, 2.3]} rotation={[0, -0.25, 0]}>
        <Desk w={1.4} />
        <Monitor kind="design" dept="content" w={0.72} h={0.41} position={[0, 0.755, -0.16]} />
        <Peripherals />
        <Chair position={[0, 0, 0.7]} />
      </group>
    </group>
  );
}

/**
 * Cyclorama (infinity wall) for the filming area: one continuous surface
 * that runs along the floor, curves up through a cove and becomes a wall.
 */
function Cyclorama({ width = 6.4, floor = 2.6, radius = 1.1, wall = 3.2, ...props }: {
  width?: number;
  floor?: number;
  radius?: number;
  wall?: number;
  position?: [number, number, number];
}) {
  const m = getMaterials();
  const geometry = useMemo(() => {
    const arc = (Math.PI / 2) * radius;
    const total = floor + arc + wall;
    const g = new THREE.PlaneGeometry(width, total, 1, 48);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      // v runs 0 (front edge of floor) to total (top of wall)
      const v = pos.getY(i) + total / 2;
      let y: number;
      let z: number;
      if (v <= floor) {
        y = 0;
        z = -v;
      } else if (v <= floor + arc) {
        const a = (v - floor) / radius;
        y = radius - Math.cos(a) * radius;
        z = -floor - Math.sin(a) * radius;
      } else {
        y = radius + (v - floor - arc);
        z = -floor - radius;
      }
      pos.setXYZ(i, pos.getX(i), y + 0.005, z);
    }
    g.computeVertexNormals();
    return g;
  }, [width, floor, radius, wall]);

  return (
    <mesh geometry={geometry} material={m.cyc} receiveShadow {...props} />
  );
}
