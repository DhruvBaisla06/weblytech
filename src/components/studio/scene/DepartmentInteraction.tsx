"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { departments, type DepartmentId } from "@/content/departments";
import { studio } from "../studio-store";
import { rig } from "./rig-state";
import { useSceneSettings } from "./scene-context";
import { DEPARTMENT_SCENES, HIT_PLANE_Z } from "./studio-config";

const damp = THREE.MathUtils.damp;

/**
 * DEPARTMENT INTERACTION
 *
 * Detection: one invisible vertical plane per department at z = HIT_PLANE_Z,
 * split exactly at the glass partitions (studio-config hitZone). R3F only
 * raycasts meshes with handlers, so these three planes are the entire
 * raycast cost. Because each department is ONE mesh, moving the pointer
 * between desks, monitors or cameras inside a department never fires
 * leave/enter, so there is no accidental re-selection.
 *
 * Behaviour (all state lives in studio-store):
 * - pointer over  → `hovered` updates immediately (zone highlight), focus
 *                    follows after a short dwell (debounced in the store).
 * - pointer out   → highlight clears; focus returns to overview after a delay.
 * - click (mouse) → enter the department route.
 * - tap (touch)   → first tap focuses, second tap on the same zone enters.
 * Keyboard users use the DOM DepartmentSwitcher, which drives the same store.
 */
function pointerTypeOf(e: ThreeEvent<PointerEvent | MouseEvent>) {
  return (e.nativeEvent as PointerEvent).pointerType || "mouse";
}

export function DepartmentInteraction({ onEnter }: { onEnter: (id: DepartmentId) => void }) {
  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    [],
  );

  return (
    <group name="department-interaction">
      {departments.map((d) => {
        const { minX, maxX } = DEPARTMENT_SCENES[d.id].hitZone;
        return (
          <mesh
            key={d.id}
            name={`hit-${d.id}`}
            visible={false}
            position={[(minX + maxX) / 2, -2, HIT_PLANE_Z]}
            onPointerOver={(e) => {
              e.stopPropagation();
              if (pointerTypeOf(e) === "touch") return;
              document.body.style.cursor = "pointer";
              studio.hoverEnter(d.id);
            }}
            onPointerMove={(e) => {
              if (pointerTypeOf(e) === "touch") return;
              const n = e.nativeEvent as PointerEvent;
              studio.hoverMove(d.id, n.clientX, n.clientY, n.timeStamp);
            }}
            onPointerOut={(e) => {
              if (pointerTypeOf(e) === "touch") return;
              document.body.style.cursor = "";
              studio.hoverLeave();
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (pointerTypeOf(e) === "touch" && studio.get().focused !== d.id) {
                studio.focus(d.id);
                return;
              }
              onEnter(d.id);
            }}
          >
            <planeGeometry args={[maxX - minX, 16]} />
          </mesh>
        );
      })}
      {departments.map((d) => (
        <ZoneHighlight key={d.id} id={d.id} />
      ))}
    </group>
  );
}

/**
 * Floor footprint outline in electric blue: bright while hovered, softer
 * while focused, invisible otherwise. Damped, so it never flickers.
 */
function ZoneHighlight({ id }: { id: DepartmentId }) {
  const { reducedMotion } = useSceneSettings();
  const { x } = DEPARTMENT_SCENES[id];
  const { z, width, depth } = DEPARTMENT_SCENES[id].footprint;
  const edgeMat = useRef<THREE.MeshBasicMaterial>(null);
  const fillMat = useRef<THREE.MeshBasicMaterial>(null);
  // A rectangular frame (outer rect with an inner hole): one draw call for the outline.
  const frame = useMemo(() => {
    // ~7 cm stroke: stays at least a pixel wide from the overview camera ~20 m away.
    const t = 0.07;
    const outer = new THREE.Shape();
    outer.moveTo(-width / 2, -depth / 2);
    outer.lineTo(width / 2, -depth / 2);
    outer.lineTo(width / 2, depth / 2);
    outer.lineTo(-width / 2, depth / 2);
    outer.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-width / 2 + t, -depth / 2 + t);
    hole.lineTo(-width / 2 + t, depth / 2 - t);
    hole.lineTo(width / 2 - t, depth / 2 - t);
    hole.lineTo(width / 2 - t, -depth / 2 + t);
    hole.closePath();
    outer.holes.push(hole);
    return new THREE.ShapeGeometry(outer);
  }, [width, depth]);

  useFrame((_, dt) => {
    const { hovered, focused } = studio.get();
    const goal = hovered === id ? 1 : focused === id ? 0.45 : 0;
    const next = damp(rig.highlight[id], goal, reducedMotion ? 30 : 6, dt);
    rig.highlight[id] = Math.abs(next - goal) < 0.003 ? goal : next;
    rig.highlightSettled[id] = rig.highlight[id] === goal;
    if (edgeMat.current) edgeMat.current.opacity = rig.highlight[id] * 0.85;
    if (fillMat.current) fillMat.current.opacity = rig.highlight[id] * 0.1;
  });

  return (
    <group position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh>
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial ref={fillMat} color="#2563eb" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh geometry={frame} position={[0, 0, 0.001]}>
        <meshBasicMaterial ref={edgeMat} color="#5b8cf6" transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
