"use client";

import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { usePreferences } from "@/lib/preferences";

const GLB_URL = "/models/photography-studio-equipment.glb";

function EquipmentMesh({ onLoaded, onError }: { onLoaded: () => void; onError: () => void }) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const loadedRef = useRef(onLoaded);
  const errorRef = useRef(onError);

  useEffect(() => {
    loadedRef.current = onLoaded;
    errorRef.current = onError;
  }, [onLoaded, onError]);

  useEffect(() => {
    let active = true;
    let loadedScene: THREE.Group | null = null;
    const loader = new GLTFLoader();

    loader.load(
      GLB_URL,
      (gltf) => {
        if (!active) return;

        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 4.2 / maxDim;
        root.scale.setScalar(scale);
        // Place bottom of equipment near y = -1.1 so it rests on the studio floor shadow.
        const scaledMinY = box.min.y * scale;
        root.position.set(-center.x * scale, -scaledMinY - 1.1, -center.z * scale);

        loadedScene = root;
        setScene(root);
        loadedRef.current();
      },
      undefined,
      () => {
        if (active) errorRef.current();
      },
    );

    return () => {
      active = false;
      if (loadedScene) {
        loadedScene.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          child.geometry?.dispose();
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => m?.dispose());
        });
      }
    };
  }, []);

  if (!scene) return null;
  return <primitive object={scene} />;
}

export default function PhotographyEquipmentModel({
  onLoaded,
  onError,
}: {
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
        camera={{ position: [3.2, 1.6, 4.4], fov: 40, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            onError();
          });
        }}
        aria-label="Interactive 3D photography studio equipment"
      >
        <ambientLight intensity={1.2} color="#fff6eb" />
        <hemisphereLight args={["#fff2e2", "#1c1612", 0.9]} />
        <directionalLight position={[5, 7, 5]} intensity={2.0} color="#f4c98a" />
        <directionalLight position={[-5, 4, -4]} intensity={1.1} color="#fb923c" />
        <EquipmentMesh onLoaded={onLoaded} onError={onError} />
        <ContactShadows position={[0, -1.1, 0]} scale={8} resolution={512} far={4} blur={2.2} opacity={0.55} frames={1} />
        <OrbitControls
          enableZoom
          enablePan={false}
          minDistance={2.2}
          maxDistance={8.5}
          minPolarAngle={Math.PI * 0.18}
          maxPolarAngle={Math.PI * 0.54}
          autoRotate={!reducedMotion}
          autoRotateSpeed={0.8}
          enableDamping
          dampingFactor={0.06}
        />
      </Canvas>
    </div>
  );
}
