"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import { hasWebGL } from "@/lib/webgl";
import type { StudioViewPreset } from "./TiltBrushHeroModel";

const TiltBrushHeroModel = dynamic(() => import("./TiltBrushHeroModel"), { ssr: false });

class ModelBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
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

export function TiltBrushHeroStage() {
  const [webgl, setWebgl] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [viewPreset, setViewPreset] = useState<StudioViewPreset>("inside");
  const [presetSeq, setPresetSeq] = useState(0);

  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client WebGL capability check */
    setWebgl(hasWebGL());
  }, []);

  const onLoaded = useCallback(() => setReady(true), []);
  const onError = useCallback(() => setFailed(true), []);

  const switchView = (next: StudioViewPreset) => {
    setViewPreset(next);
    setPresetSeq((s) => s + 1);
  };

  const show3d = webgl && !failed;

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#14110d]">
      {/* Warm ambient studio gradient while the 3D FBX streams in */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(50% 60% at 72% 35%, rgba(251,146,60,0.24), transparent 70%), radial-gradient(35% 45% at 18% 80%, rgba(249,115,22,0.12), transparent 70%)",
        }}
      />

      {show3d && (
        <ModelBoundary onError={onError}>
          <div className={`relative z-10 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
            <TiltBrushHeroModel
              viewPreset={viewPreset}
              presetSeq={presetSeq}
              onLoaded={onLoaded}
              onError={onError}
            />
          </div>
        </ModelBoundary>
      )}

      {/* Left/bottom scrim so hero typography stays readable without blocking 3D interaction */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-20 bg-navy-950/45 sm:bg-transparent"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(12,9,8,0.86) 0%, rgba(12,9,8,0.52) 42%, rgba(12,9,8,0.08) 78%, transparent 100%), linear-gradient(to top, rgba(12,9,8,0.75) 0%, transparent 32%)",
        }}
      />

      {/* Interactive 3D navigation controls */}
      {show3d && (
        <div className="pointer-events-auto absolute inset-x-4 bottom-8 z-30 flex flex-wrap items-center justify-between gap-2 rounded-full border border-white/15 bg-navy-950/80 px-3 py-1.5 backdrop-blur-md sm:inset-x-auto sm:right-6 sm:justify-start lg:right-10">
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-cream-100/65 sm:inline">
            {ready ? "Drag to orbit · Scroll to zoom inside" : "Loading 3D studio…"}
          </span>
          {ready && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => switchView("inside")}
                aria-pressed={viewPreset === "inside"}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                  viewPreset === "inside"
                    ? "bg-electric-500 text-white"
                    : "bg-white/10 text-cream-50 hover:bg-white/20"
                }`}
              >
                Enter studio
              </button>
              <button
                type="button"
                onClick={() => switchView("overview")}
                aria-pressed={viewPreset === "overview"}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors ${
                  viewPreset === "overview"
                    ? "bg-white text-navy-950"
                    : "bg-white/10 text-cream-50 hover:bg-white/20"
                }`}
              >
                Overview
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
