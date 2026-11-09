# Replacing studio stand-ins with GLB models

The 3D studio currently uses **procedural stand-in geometry** (boxes, cylinders, lathes and canvas-drawn
screens built in code). It is composed to read as a believable studio from the camera's distance, but it is
**not photorealistic**. Every replaceable prop is wrapped in a named asset slot, so real models can be dropped
in one at a time without touching scene code.

## How it works

- `src/components/studio/scene/assets/studio-assets.ts` lists every slot. A slot with no `url` renders the stand-in.
- `SwappableModel` renders the GLB when a `url` is set. It shows the stand-in while the model streams and
  falls back to it (with a console warning) if loading fails, so a bad file never breaks the studio.
- Models are preloaded when the studio chunk loads and cloned per placement, so one GLB can appear many times.
- Screens, practical light strips, signage, the camera head pivot and the funnel particles stay procedural.
  They carry live content and the lighting/interaction behaviour.

## Slots

| Slot | Stand-in today | Placement origin |
|---|---|---|
| `room.shell` | floor, walls, acoustic panels, ceiling, beams | room centre at floor level |
| `engineering.desk` | desk top + frame (also used by content desks) | desk centre, floor level |
| `engineering.chair` | task chair | seat centre, floor level, facing −z |
| `engineering.monitorStand` | monitor bezel + stand (screen stays procedural) | stand base, on the desk top |
| `engineering.appTotem` | phone display totem (screen stays procedural) | base centre |
| `content.cinemaCamera` | camera body, lens, matte box, EVF, side monitor | camera base plate, lens toward −z |
| `content.tripod` | tripod legs | head plate centre at 1.3 m |
| `content.softbox` | stand + legs (diffuser panel stays procedural) | stand base |
| `content.slider` | slider rails + stands (carriage stays animated) | slider centre, floor level |
| `content.pedestal` | product pedestal + bottle | pedestal base |
| `growth.standingDesk` | standing desk (scaled to 1.05 m) | desk centre, floor level |
| `growth.holoTable` | funnel table base (hologram stays procedural) | table base |
| `growth.videoWallFrame` | 3×2 video wall housing (the six screens stay procedural) | frame centre |
| `engineering.networkRack` | server cabinet body (activity LEDs stay procedural) | cabinet base, relative to rack group |
| `engineering.peripherals` | keyboard + mouse | desk centre, relative to the desk group |
| `content.lightingTruss` | twin truss bars, 6.4 m | truss centre (4.3 m high) |
| `content.fresnel` | fresnel fixture head ×4 (lens glow stays procedural) | fixture centre, tilted with its group |
| `shared.plant` | potted plant | pot base |

The prioritised replacement list, budgets and sourcing notes are in `docs/STUDIO-ASSET-INVENTORY.md`.

## Authoring rules

1. **Units:** metres, Y-up, origin as listed above, front facing **+z** (toward the visitor).
2. **Budget per prop:** under about 15k triangles; the whole studio under about 400k. Merge meshes that share a material.
3. **Materials:** glTF PBR metal/roughness. Bake ambient occlusion into the base colour or an AO map. Avoid emissive
   surfaces: department lighting already drives screens and practicals.
4. **Textures:** 1k maps (2k only for hero props), KTX2/Basis where possible, otherwise WebP.
5. **Compression:** Meshopt (decoded locally; Draco is deliberately disabled so no decoder is fetched from a CDN):

   ```bash
   npx gltfpack -i desk.glb -o public/models/engineering-desk.glb -cc -tc
   # or
   npx @gltf-transform/cli optimize desk.glb public/models/engineering-desk.glb --compress meshopt --texture-compress webp
   ```

6. **Register the slot:**

   ```ts
   // studio-assets.ts
   "engineering.desk": { url: "/models/engineering-desk.glb", rotation: [0, Math.PI, 0] },
   ```

   Use `position`, `rotation` and `scale` only to correct an export; fix the source file when possible.

7. **Verify:** run `npm run dev`, open the homepage, check the department in overview and focused views, and confirm
   there are no `[studio] model … failed to load` warnings in the console. Then run `npm run check`.

## Where to get models

- Model them in Blender from reference photos of real equipment (best fit with the art direction).
- Licensed libraries (check the licence allows web redistribution of the GLB).
- Do not use brand-identifiable products (camera or monitor logos) without permission.

## Lighting after swapping

Real models change how light reads. Tune per-department lights in
`src/components/studio/scene/studio-config.ts` (`DEPARTMENT_SCENES[id].lighting`), not inside set components.
