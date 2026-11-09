# Studio 3D asset inventory

Every object in the homepage studio is a **procedural placeholder**: primitives and canvas screens built in code.
There are no GLB models in the repository (`public/models/` does not exist yet), and nothing was downloaded.
The scene reads as a studio from the camera's distance, but it is **not photorealistic**.

The swap mechanism is described in `docs/STUDIO-ASSETS.md`. Each slot falls back to its stand-in if a model is missing or
fails, so models can be replaced one at a time without breaking interactions.

**Format for every replacement:** GLB (glTF 2.0) compressed with Meshopt. Use KTX2 textures, or WebP as a fallback,
at 1k (2k only for hero props). Use PBR metal/roughness with baked AO, metres, Y-up and front facing +z.
Draco is disabled, so do not use Draco compression.

**Scene budget:** about 400k triangles in total, under 6 MB of models plus textures transferred, and under 60 draw calls
per department after merging. Today's procedural scene is well under all of these.

## Inventory (in replacement priority order)

Priority reflects how close the camera gets in the focused view and how much the object defines the department.

| # | Object | Count | Current implementation | Slot | Recommended replacement | Tri budget (each) | Optimisation notes |
|---|---|---|---|---|---|---|---|
| 1 | Cinema camera body | 1 | `CinemaCameraBody` in `sets/ContentStudioSet.tsx` | `content.cinemaCamera` ✅ | Generic, unbranded cinema camera with lens, matte box, EVF and top handle | 25k (hero) | 2k textures; remove logos; keep the head pivot in code (it pans) |
| 2 | Tripod | 1 | `TripodLegs` (same file) | `content.tripod` ✅ | Carbon tripod with fluid head | 8k | Head plate at 1.3 m to match the camera mount |
| 3 | Softboxes | 2 | `Softbox` (same file) | `content.softbox` ✅ | Octa or rectangular softbox on a C-stand | 8k | Leave the diffuser face procedural (it is the lit surface) |
| 4 | Lighting truss + fresnels | 1 + 4 | `Truss` (same file) | `content.lightingTruss` ✅, `content.fresnel` ✅ | Box truss section; 4 fresnel heads with yokes | 10k + 4k | Instance one fresnel GLB 4×; lens glow stays procedural |
| 5 | Desks | 4 | `Desk` in `primitives.tsx` | `engineering.desk` ✅ | Minimal oak/laminate desk with metal frame | 4k | Shares one material; also used in Content Studio |
| 6 | Monitors | 6 | `Monitor` in `primitives.tsx` | `engineering.monitorStand` ✅ | Thin-bezel unbranded monitor + arm/stand | 4k | **Screen plane stays procedural** (live code/dashboards); match its size |
| 7 | Chairs | 3 | `Chair` in `primitives.tsx` | `engineering.chair` ✅ | Mesh-back task chair, five-star base | 12k | Biggest silhouette at desk height; worth a good model |
| 8 | Video wall frame | 1 | `VideoWall` in `sets/GrowthLabSet.tsx` | `growth.videoWallFrame` ✅ | 3×2 LED wall housing with mounting frame | 6k | Six screens stay procedural; keep a 5 cm gap grid |
| 9 | Holo table | 1 | `HoloFunnel` base (same file) | `growth.holoTable` ✅ | Round projection table with lit rim | 8k | Particles and funnel stay procedural |
| 10 | Standing desks | 3 | `StandingStation` → `Desk` (same file) | `growth.standingDesk` ✅ | Height-adjustable desk with two-column frame | 5k | Placed at 1.05 m |
| 11 | App totems | 2 | `AppTotem` in `sets/EngineeringSet.tsx` | `engineering.appTotem` ✅ | Plinth display stand for a phone | 3k | Phone screen stays procedural |
| 12 | Camera slider | 1 | `CameraSlider` in `sets/ContentStudioSet.tsx` | `content.slider` ✅ | 1.2 m slider on two stands | 6k | Carriage is animated in code; model rails and stands only |
| 13 | Product pedestal | 1 | `Pedestal` (same file) | `content.pedestal` ✅ | Plinth with neutral, **unbranded** product | 6k | Do not show a real brand's product |
| 14 | Network rack | 1 | `NetworkRack` in `sets/EngineeringSet.tsx` | `engineering.networkRack` ✅ | Small 12U server cabinet with glass door | 6k | Activity LEDs stay procedural; align them to the door face |
| 15 | Plants | 4 | `Plant` in `primitives.tsx` | `shared.plant` ✅ | Potted snake plant or fiddle-leaf fig | 10k | Alpha-tested leaves; one GLB instanced 4× |
| 16 | Room shell | 1 | `RoomShell` in `StudioEnvironment.tsx` | `room.shell` ✅ | Walls, ceiling, beams and acoustic panels as one model | 30k | Bake lighting/AO; **keep the floor procedural** (planar reflection) |
| 17 | Keyboards and mice | 3 | `Peripherals` in `primitives.tsx` | `engineering.peripherals` ✅ | Low-profile keyboard and mouse | 2k | Small on screen; lowest priority |

**Stays procedural by design:** screens and their content, practical light strips, signage, glass partitions,
the cyclorama, the floor and its reflection, the funnel particles, the data stream and indicator LEDs. These carry
live content, lighting and interaction behaviour, so they belong in code.

## Sourcing (decision needed)

No paid or third-party assets have been assumed. The options are:

1. **Commission or model in Blender.** This gives the best art-direction fit and no licence questions. The 17 props above
   are roughly 4–8 days of work for a 3D generalist.
2. **Licensed libraries.** Before use, confirm that the licence permits **redistribution as a web-served GLB**. Some
   "editorial" or "personal" licences do not. Keep the licence file and source URL for each asset in `public/models/LICENSES.md`.
3. **CC0 sources.** Confirm each file is actually CC0 and contains no trademarked product design.

For any source, remove brand logos from cameras and monitors and keep within the triangle budgets above.

## Replacement checklist (per asset)

- [ ] The source and licence are recorded in `public/models/LICENSES.md`
- [ ] The origin, units and orientation match the slot table in `docs/STUDIO-ASSETS.md`
- [ ] It is optimised with `gltfpack -cc -tc` or `gltf-transform optimize --compress meshopt`
- [ ] It is within its triangle budget, and its textures are 1k (or 2k for hero props)
- [ ] The slot's `url` is set in `src/components/studio/scene/assets/studio-assets.ts`
- [ ] It is checked in overview and focused views at 1440×900 with no `[studio] model … failed` warning
- [ ] Department lighting is retuned in `studio-config.ts` if needed
- [ ] `npm run check` passes
