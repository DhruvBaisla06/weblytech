import type { Vec3 } from "../studio-config";

/**
 * STUDIO ASSET MANIFEST
 * ---------------------
 * Every replaceable piece of the studio has a named slot. While a slot's
 * `url` is undefined the procedural stand-in renders. Set dressing slots have
 * no stand-in: if their model is missing or fails, nothing renders there.
 *
 * Transforms are applied relative to where the component places the slot, so a
 * model authored with its origin at floor level, centred, facing +z and in
 * metres needs no correction. Every model below was measured after optimisation
 * (docs/3D_ASSET_MANIFEST.md lists source, licence, size and triangle count).
 */
export type AssetSlot =
  // replaceable stand-ins (procedural fallback)
  | "room.shell"
  | "engineering.desk"
  | "engineering.chair"
  | "engineering.monitorStand"
  | "engineering.appTotem"
  | "engineering.networkRack"
  | "engineering.peripherals"
  | "content.cinemaCamera"
  | "content.tripod"
  | "content.softbox"
  | "content.slider"
  | "content.pedestal"
  | "content.lightingTruss"
  | "content.fresnel"
  | "growth.standingDesk"
  | "growth.holoTable"
  | "growth.videoWallFrame"
  | "shared.plant"
  // set dressing (CC0 models, no stand-in)
  | "engineering.storageCabinet"
  | "engineering.shelving"
  | "engineering.deskLamp"
  | "engineering.stationery"
  | "engineering.notepads"
  | "content.productVaseTall"
  | "content.productVaseShort"
  | "growth.loungeChair"
  | "growth.loungeTable"
  | "shared.deskPlant"
  | "shared.pendant";

export type AssetEntry = {
  /** Path under /public, e.g. "/models/engineering/drawer_cabinet.glb". */
  url?: string;
  scale?: number | Vec3;
  position?: Vec3;
  rotation?: Vec3;
  castShadow?: boolean;
  receiveShadow?: boolean;
  /** Multiplies the model's base colour, to fit a prop into the studio palette. */
  tint?: string;
  /** "high": decorative, skipped on the balanced quality tier to save GPU time. */
  tier?: "high";
};

export const studioAssets: Record<AssetSlot, AssetEntry> = {
  "room.shell": {},
  "engineering.desk": {},
  "engineering.chair": {},
  "engineering.monitorStand": {},
  "engineering.appTotem": {},
  "engineering.networkRack": {},
  "engineering.peripherals": {},
  "content.cinemaCamera": {},
  "content.tripod": {},
  "content.softbox": {},
  "content.slider": {},
  "content.pedestal": {},
  "content.lightingTruss": {},
  "content.fresnel": {},
  "growth.standingDesk": {},
  "growth.holoTable": {},
  "growth.videoWallFrame": {},

  // Poly Haven "Potted Plant 02" (CC0): 0.84 m tall; the Plant component's scale prop still applies.
  "shared.plant": { url: "/models/shared/potted_plant_02.glb", scale: 1.35, castShadow: true },

  // ---- set dressing, all CC0 from Poly Haven ----
  // Drawer Cabinet: 1.14 × 1.88 × 0.49 m, origin at floor centre.
  "engineering.storageCabinet": { url: "/models/engineering/drawer_cabinet.glb", castShadow: true },
  // Steel Frame Shelves 01: authored at 10× scale (21 m tall), corrected to 2.14 m.
  "engineering.shelving": { url: "/models/engineering/steel_frame_shelves_01.glb", scale: 0.1, tier: "high" },
  // Desk Lamp Arm 01: base sits 0.088 m below its origin; its orange paint is tinted to steel for the palette.
  "engineering.deskLamp": { url: "/models/engineering/desk_lamp_arm_01.glb", position: [0, 0.088, 0], tint: "#7d8796", tier: "high" },
  // Stationery Supplies: 0.30 m long, origin 0.074 m above its base.
  "engineering.stationery": { url: "/models/engineering/stationery_supplies.glb", position: [0, 0.074, 0], tier: "high" },
  // Office Notepads: a 1.1 m spread of pads, scaled to a desk-sized stack.
  "engineering.notepads": { url: "/models/engineering/office_notepads.glb", scale: 0.32, tier: "high" },
  // Ceramic Vase 01 / 02: 0.40 m and 0.31 m, the hero products on the shoot plinth.
  "content.productVaseTall": { url: "/models/content-studio/ceramic_vase_01.glb", castShadow: true },
  "content.productVaseShort": { url: "/models/content-studio/ceramic_vase_02.glb", castShadow: true },
  // Mid Century Lounge Chair + Modern Coffee Table 01: client review corner.
  "growth.loungeChair": { url: "/models/growth-lab/mid_century_lounge_chair.glb", castShadow: true, tier: "high" },
  "growth.loungeTable": { url: "/models/growth-lab/modern_coffee_table_01.glb", tier: "high" },
  // Potted Plant 04: 0.27 m desk succulent.
  "shared.deskPlant": { url: "/models/shared/potted_plant_04.glb", tier: "high" },
  // Hanging Industrial Lamp: origin at the ceiling hook, hangs 1.34 m.
  "shared.pendant": { url: "/models/shared/hanging_industrial_lamp.glb", tier: "high" },
};
