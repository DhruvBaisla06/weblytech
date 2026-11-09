"use client";

import { useEffect, useState } from "react";

/**
 * Shown over the poster while the 3D chunk downloads and the first frame
 * renders. Deliberately dependency-free (no drei/three) so it ships in the
 * initial bundle. If the studio is unusually slow, the visitor can switch
 * to the lightweight studio instead of waiting.
 */
export function LoadingScreen({ visible, onUseLite }: { visible: boolean; onUseLite: () => void }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(t);
  }, [visible]);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!visible}
      className={`pointer-events-none absolute inset-0 z-10 grid place-items-center transition-opacity ${visible ? "opacity-100 duration-700" : "opacity-0 duration-200"}`}
    >
      <div className="w-60 text-center">
        <div className="relative h-px overflow-hidden bg-white/10">
          <span className="absolute inset-y-0 left-0 w-1/3 animate-[standby_1.4s_var(--ease-cinematic)_infinite] bg-electric-400 shadow-[0_0_12px_rgba(91,140,246,0.9)]" />
        </div>
        <p className="mt-4 font-mono text-[0.68rem] uppercase tracking-[0.2em] text-cream-100/55">
          {/* constant label: swapping text mid-fade showed through the intro wordmark */}
          Preparing the studio
        </p>
        {visible && slow && (
          <div className="pointer-events-auto mt-5">
            <p className="text-xs text-cream-100/55">This is taking longer than usual.</p>
            <button type="button" onClick={onUseLite} className="mt-2 text-xs font-semibold text-electric-300 underline-offset-4 hover:underline">
              Use the lightweight studio
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
