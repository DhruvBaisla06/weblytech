"use client";

import { createContext, useContext } from "react";

export type SceneQuality = "high" | "balanced";

export type SceneSettings = {
  reducedMotion: boolean;
  quality: SceneQuality;
};

export const SceneSettingsContext = createContext<SceneSettings>({ reducedMotion: false, quality: "high" });

export const useSceneSettings = () => useContext(SceneSettingsContext);
