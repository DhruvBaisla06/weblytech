# Design system

The art direction is **a lit production studio at night**: about 80% believable film-studio realism and 20% restrained
futuristic light. The brand character comes from the portfolio PDF: editorial serif headlines, black-on-pale-blue
editorial pages, a bright blue accent and the blue "W" monogram. The website keeps that character and moves it into a
darker, more cinematic register for the studio and service pages.

Tokens are defined in `src/app/globals.css` (`@theme`). Code instructions live in `CLAUDE.md`.

## Colour

| Token | Value | Use |
|---|---|---|
| `navy-950` / `navy-900` | `#060a15` / `#0A0F1E` | Page and panel surfaces (brand deep navy) |
| `navy-850`…`navy-600` | `#0e1426`…`#2a3658` | Raised surfaces, rules, inputs |
| `electric-500` | `#2563EB` | Brand electric blue: primary actions, the "practical light" accent |
| `electric-300/400` | `#93b4fb` / `#5b8cf6` | Links, focus ring, highlights on dark |
| `cream-50/100` | `#fbf8f2` / `#f4efe4` | Body text on dark (soft cream) and light editorial sections |
| `signal-amber` | `#f5b544` | "To confirm", "Illustrative", warnings |
| `signal-red` / `signal-green` | `#ef4444` / `#34d399` | Errors, success, CRM status |

The PDF's pale blue backgrounds appear as the `light` section tone, used sparingly for editorial moments. Avoid decorative
gradients that have no light source, generic glassmorphism and neon.

## Type

- **Playfair Display** (`font-display`) only for editorial roles: `.heading-display-xl` (homepage hero), `.heading-display`
  (page h1), `.heading-headline` (section h2), and portfolio cover names.
- **Inter** for everything else, including the whole CRM.
- `.eyebrow` small caps labels, and `.text-lead-copy` for intro paragraphs.

## Shape and depth

- Radii are `rounded-control` 3px (buttons, inputs, badges), `rounded-card` 6px and `rounded-panel` 10px. Avoid pill-shaped
  cards.
- Prefer ruled `gap-px` panels to stacks of floating cards.
- `shadow-practical` is a lit edge and glow for primary actions. `shadow-panel` is for overlays.

## Components

- **Layout:** `Container`, `Section` (tones base, deep, raised, light), `PageHeader`.
- **Controls:** `LinkButton`, `Button`, `buttonClasses()` (variants primary, secondary, ghost, light, text).
- **Portfolio:** `ProjectCard` and `ProjectCover`. The cover is a typographic card showing the brand name, handle, industry
  and tint until approved media exists. Badges show the work type (Client work, Concept, Capability showcase) and the
  categories.
- **CRM** (`src/components/crm`): `PageTitle`, `Panel`, `Stat`, `StageBadge`, `Pill`, `Field`, `ActionForm`, `SubmitButton`,
  `AutoSubmitSelect` and `ConfirmSubmit`. The CRM is denser than the site, uses the same tokens, and uses no display serif
  except the monogram.

## Motion

GSAP runs the homepage studio's cinematic sequences, Framer Motion runs interface state on demo pages, and
IntersectionObserver with CSS handles reveals on content pages. Every animation respects `usePreferences().reducedMotion`.
Sound is off by default.

## Accessibility

- A visible `:focus-visible` ring everywhere.
- Every control is keyboard reachable.
- Live regions announce form results.
- Colour is never the only status signal: stages and pills always carry text.
- Contrast is at least 4.5:1 for body text on navy.
