export type StudioMode = "full" | "lite";

/** True when the browser can create a WebGL2 (or WebGL1) context. */
export function hasWebGL(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return false;
    // Release the probe context immediately.
    (gl as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Decide which studio to render. Small screens get the lightweight layout
 * by design rather than a shrunken desktop scene.
 */
export function detectStudioMode(): { mode: StudioMode; reason: "ok" | "small-screen" | "no-webgl" } {
  if (!hasWebGL()) return { mode: "lite", reason: "no-webgl" };
  if (window.matchMedia("(max-width: 767px)").matches) return { mode: "lite", reason: "small-screen" };
  // Phones in landscape: wide enough, but far too short for the scene plus the hero copy.
  if (window.matchMedia("(pointer: coarse) and (max-height: 560px)").matches) return { mode: "lite", reason: "small-screen" };
  return { mode: "full", reason: "ok" };
}
