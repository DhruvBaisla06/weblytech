# 3D asset manifest and licensing record

Created in W1 (file inventory); extended 2026-11-10 with the licensing investigation requested by the owner.

## Status: licensing block PRESERVED (roadmap I11 / WI-8)

The owner's instruction is to keep the licensing block until **all 12 models have documented sources and usage rights**.
What the investigation established, and what it did not:

**Established (evidence):**
1. None of the 12 GLB files carries a licence, author, copyright or source field. Their only metadata is
   `asset.generator = glTF-Transform v4.5.1` (the files were recompressed with meshopt and WebP textures). Verified by reading
   each file's JSON chunk on 2026-11-10.
2. The code comments say the models and textures are "CC0 from Poly Haven" (`studio-assets.ts`, `materials.ts`, `StudioCanvas.tsx`).
3. All 12 model names, and the HDRI and the oak texture, exist in the public Poly Haven catalogue under exactly these
   names (public catalogue API queried 2026-11-10, HTTP 200 for every record). Material and texture names inside the GLBs follow the
   same naming pattern (`<name>_diff`, `<name>_nor_gl`, `<name>_rough`).
4. Poly Haven's licence page states (quoted): "Our assets are all licensed as CC0, which is effectively Public Domain even in
   jurisdictions that do not support the Public Domain." It also states assets may be used for any purpose and that credit is not
   required (although appreciated). The catalogue records themselves carry **no** per-asset licence field.

**NOT established (why the block stays):**
- No download record exists. Matching names show a **probable** origin, not proof that these exact files came from those pages
  (the repository files were processed after download, so a byte comparison is impossible). Only the person who obtained the
  files can confirm the source.
- The concrete floor texture comment says "Smooth Concrete Floor (CC0)". The catalogue has **no asset with that name** among the
  records checked; a record named "Concrete Floor 02" exists (author Rob Tuytel) but nothing links it to the committed
  texture. Treat the texture's source as **unidentified** until the owner confirms it.
- The licence page was read as a snapshot on 2026-11-10; the owner should save a dated copy (PDF or screenshot) with the record.
- No legal review has been performed. This is a factual record, not legal advice.

**To lift the block, the owner confirms in writing (one line each):**
- [ ] "These 12 model files, the HDRI and the oak texture were downloaded from Poly Haven at the pages listed below" (or states the true source for any that differ), with the download date if known
- [ ] The identity and page of the concrete floor texture (three maps)
- [ ] A dated copy of the Poly Haven licence page is saved with the project records
- [ ] Optional: voluntary credit on the privacy or about page (not required by CC0)

Once confirmed, the rows below change from "candidate" to "confirmed" and I11 can be re-audited. Until then, treat all rows
as **candidates**.

Format and replacement rules for any new model are in `docs/STUDIO-ASSETS.md` and `docs/STUDIO-ASSET-INVENTORY.md`.

## Models (12 GLB files, about 1.7 MB in total)

Slots are defined in `src/components/studio/scene/assets/studio-assets.ts`. All are set dressing: if a model fails to load,
a minimal procedural stand-in is drawn instead (`assets/prop-fallbacks.tsx`). Candidate source = the Poly Haven record of the
same name at `https://polyhaven.com/a/<name>` (public catalogue API: `https://api.polyhaven.com/info/<name>`, queried 2026-11-10).
Triangle counts were computed from the committed files (indexed triangle primitives). All paths are under `public/models/`.

| File | Slot | Bytes | Triangles | Candidate catalogue author (per record) | Published (catalogue) | Licence (per Poly Haven licence page) | Status |
|---|---|---|---|---|---|---|---|
| `shared/potted_plant_02.glb` | `shared.plant` | 176,648 | 4,185 | Rico Cilliers | 2021-08-06 | CC0 | candidate, owner confirmation pending |
| `shared/potted_plant_04.glb` | `shared.deskPlant` | 180,492 | 8,929 | James Ray Cock | 2021-06-15 | CC0 | candidate, owner confirmation pending |
| `shared/hanging_industrial_lamp.glb` | `shared.pendant` | 188,236 | 6,004 | Kuutti Siitonen | 2025-05-28 | CC0 | candidate, owner confirmation pending |
| `engineering/drawer_cabinet.glb` | `engineering.storageCabinet` | 104,024 | 5,280 | Ulan Cabanilla | 2020-08-27 | CC0 | candidate, owner confirmation pending |
| `engineering/steel_frame_shelves_01.glb` | `engineering.shelving` | 83,988 | 4,348 | James Ray Cock | 2021-06-15 | CC0 | candidate, owner confirmation pending |
| `engineering/desk_lamp_arm_01.glb` | `engineering.deskLamp` | 226,228 | 12,792 | Yann Kervran (rigging), Kuutti Siitonen (modelling and texturing) | 2022-08-31 | CC0 | candidate, owner confirmation pending |
| `engineering/stationery_supplies.glb` | `engineering.stationery` | 105,384 | 4,412 | Mateusz Sadek | 2026-03-24 | CC0 | candidate, owner confirmation pending |
| `engineering/office_notepads.glb` | `engineering.notepads` | 25,868 | 666 | Ulan Cabanilla | 2026-06-09 | CC0 | candidate, owner confirmation pending |
| `content-studio/ceramic_vase_01.glb` | `content.productVaseTall` | 50,816 | 4,118 | James Ray Cock | 2021-06-15 | CC0 | candidate, owner confirmation pending |
| `content-studio/ceramic_vase_02.glb` | `content.productVaseShort` | 95,688 | 4,544 | James Ray Cock | 2021-06-15 | CC0 | candidate, owner confirmation pending |
| `growth-lab/mid_century_lounge_chair.glb` | `growth.loungeChair` | 294,972 | 6,148 | Kuutti Siitonen | 2025-06-25 | CC0 | candidate, owner confirmation pending |
| `growth-lab/modern_coffee_table_01.glb` | `growth.loungeTable` | 173,288 | 4,504 | Amin | 2021-12-29 | CC0 | candidate, owner confirmation pending |

Each file is instanced in the scene; the scene budget is in `docs/STUDIO-ASSET-INVENTORY.md`. Models show no trademark or
brand content by name (lamps, plants, vases, furniture, stationery); a visual check of the textures for logos was **not**
done and is part of the owner confirmation.

## Textures and environment (outside the "12 models" instruction, same confirmation applies)

| Files (under `public/textures/`) | Used for | Bytes | Candidate source and author | Status |
|---|---|---|---|---|
| `floor/concrete_diff.webp`, `concrete_nor.webp`, `concrete_rough.webp` | Studio floor | 187,454 + 14,620 + 4,854 | **Unidentified.** Code comment: "Smooth Concrete Floor (CC0)". No catalogue record with that name was found; "Concrete Floor 02" (Rob Tuytel, 2018-09-03) exists but is not linked to this file | **Source unknown, owner must identify** |
| `wood/oak_diff.webp`, `oak_nor.webp`, `oak_rough.webp` | Desk tops | 94,020 + 1,468 + 59,546 | Poly Haven "Oak Veneer 01", Jenelle van Heerden, 2024-03-08 (code comment: "Oak Veneer 01 (CC0)") | candidate, owner confirmation pending |
| `hdri/studio_small_09_1k.hdr` | Image-based lighting and reflections | 1,615,248 | Poly Haven "Studio Small 09", Sergej Majboroda, 2021-11-04 (file name and code comment match) | candidate, owner confirmation pending |

## Still open

Owner confirmation list above; visual check of textures for brand content; optionally keep the original downloads outside
the repository so provenance can be shown later. Sound is synthesised in code (no audio files), so it has no licensing
record to keep (see `docs/W2_PREPARATION.md`, section 7.4).
