"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import { hasWebGL } from "@/lib/webgl";

const PhotographyEquipmentModel = dynamic(() => import("./PhotographyEquipmentModel"), { ssr: false });

class EquipmentBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function PhotographyEquipmentStage() {
  const [webgl, setWebgl] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client WebGL capability check */
    setWebgl(hasWebGL());
  }, []);

  const onLoaded = useCallback(() => setReady(true), []);
  const onError = useCallback(() => setFailed(true), []);

  const show3d = webgl && !failed;

  return (
    <div className="relative h-[320px] w-full overflow-hidden rounded-panel border border-navy-900/15 bg-[#14110d] shadow-panel sm:h-[520px]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(55% 60% at 50% 42%, rgba(251,146,60,0.22), transparent 70%), linear-gradient(165deg, #1c1612 0%, #0c0908 100%)",
        }}
      />

      {show3d && (
        <EquipmentBoundary onError={onError}>
          <div className={`relative z-10 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
            <PhotographyEquipmentModel onLoaded={onLoaded} onError={onError} />
          </div>
        </EquipmentBoundary>
      )}

      <div className="pointer-events-none absolute inset-x-5 bottom-4 z-20 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-cream-100/70">
        <span>
          {!show3d
            ? "Studio lighting, softboxes, backdrops & camera rig"
            : ready
              ? "Drag to orbit · Scroll to zoom"
              : "Loading 3D studio equipment…"}
        </span>
        <span className="size-1.5 rounded-full bg-electric-400" />
      </div>
    </div>
  );
}
