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
 * Decide which studio to render. Every device with WebGL gets the interactive
 * 3D studio; devices without WebGL fall back to the lightweight layout.
 */
export function detectStudioMode(): { mode: StudioMode; reason: "ok" | "small-screen" | "no-webgl" } {
  if (!hasWebGL()) return { mode: "lite", reason: "no-webgl" };
  return { mode: "full", reason: "ok" };
}
