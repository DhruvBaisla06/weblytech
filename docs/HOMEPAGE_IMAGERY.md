# Homepage imagery: provenance and asset record

Applies to the department visuals in `src/components/home/DepartmentShowcase.tsx`, configured in `src/content/home.ts`.

## Current state

**No concept images have been added.** Each department currently shows a procedural illustration (SVG drawn in
`src/components/home/ConceptScene.tsx`), labelled "Illustrative" on mobile and "Concept · illustrative" on larger screens.
There is no photograph and no generated image in the repository for the homepage, so there is nothing to record yet.

## Policy

- Homepage department imagery is **concept imagery**. It is never real client work, a real Webly Tech facility or evidence of a
  completed project, and the page labels it so (`AI concept` on mobile, `AI-generated concept` on larger screens).
- Portfolio work stays typographic until genuine approved media exists (`approved: true` in `src/content/projects.ts`).
- No logos, brand marks, real people or recognisable real places in concept images.
- Add the file under `public/concept/`, set `image` for that department in `src/content/home.ts`, and write the alt text so
  it describes the scene without implying a real project or place.

## Asset record (one row per image; fill in only what is true)

| Field | Department 1 | Department 2 | Department 3 |
|---|---|---|---|
| Department | Digital Engineering | Content Studio | Growth Lab |
| File path | _not added_ | _not added_ | _not added_ |
| Dimensions and format | | | |
| Date created | | | |
| Tool or generator name and version | | | |
| Prompt (exact text) | | | |
| Negative prompt or settings, if any | | | |
| Seed, if available | | | |
| Reference or input images used (and their licence) | | | |
| Post-processing (crop, colour, upscale) | | | |
| Who generated and who approved | | | |
| Terms of use or licence reviewed (link, date) | | | |
| Checked for logos, text, real people, real places | | | |
| Alt text used | | | |

## Before an image goes live

- [ ] Generator terms allow commercial website use (reviewed and dated above)
- [ ] No recognisable real person, brand mark or private place appears
- [ ] Alt text and caption reviewed
- [ ] File is optimised (WebP, sized for the layout) and checked on mobile
- [ ] This record is filled in and committed with the image
