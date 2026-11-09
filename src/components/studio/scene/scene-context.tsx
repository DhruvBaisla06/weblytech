"use client";

import { createContext, useContext } from "react";

/** high: full effects. balanced: no shadows/reflections/decor. lite: also lower pixel ratio and no fill point lights (integrated GPUs). */
export type SceneQuality = "high" | "balanced" | "lite";

export type SceneSettings = {
  reducedMotion: boolean;
  quality: SceneQuality;
};

export const SceneSettingsContext = createContext<SceneSettings>({ reducedMotion: false, quality: "high" });

export const useSceneSettings = () => useContext(SceneSettingsContext);
