@AGENTS.md

# Webly Tech website: project instructions

Premium interactive studio site for Webly Tech ("We Build Digital Products That Dominate."):
a 3D homepage studio with three departments, three distinct service pages, a portfolio built from the
company portfolio PDF, a project inquiry flow, and a private CRM (/crm) with leads, follow-ups, proposals
and a portfolio CMS backed by PostgreSQL.

## Commands

```bash
npm run dev          # dev server (http://localhost:3000); auto-starts the local DB + migrations when DATABASE_URL is local
npm run typecheck    # next typegen + tsc --noEmit (strict)
npm run lint         # eslint (includes React Compiler rules)
npm run build        # production build
npm run test         # vitest (includes Postgres integration tests on in-memory PGlite)
npm run check        # typecheck + lint + test + build: run after every meaningful milestone
npm run db:dev       # local Postgres (PGlite) on 127.0.0.1:5433; DATABASE_URL in .env.local
npm run db:migrate   # prisma migrate deploy        db:seed: idempotent PDF portfolio + settings import
npm run crm:create-admin -- --email x --name "Y"     # first admin (hidden password prompt; no defaults)
```

## Stack (versions matter)

- Next.js 16 App Router, **Cache Components enabled** (`next.config.ts`). Read
  `node_modules/next/dist/docs/` before using unfamiliar Next APIs; this is newer than most training data.
  - `useSearchParams` in a client component must sit inside `<Suspense>` (see `app/(site)/contact/page.tsx`).
  - Dynamic routes need `generateStaticParams` (see `app/(site)/work/[slug]/page.tsx`).
- React 19, TypeScript strict, Tailwind CSS v4 (tokens in `src/app/globals.css` `@theme`).
- three 0.186 + @react-three/fiber 9 + @react-three/drei 10 (R3F 9 is the React 19 line).
- GSAP 3 + ScrollTrigger for scroll motion (`components/motion`), Framer Motion for UI state animation.
- Lenis is intentionally **not** used: native scroll + ScrollTrigger is reliable with the fixed header and canvas.
- Prisma 7.10 (`prisma-client` generator → `src/generated/prisma`, git-ignored; driver adapter `@prisma/adapter-pg`;
  connection settings in `prisma.config.ts`). zod 4 for CRM input. No auth library: own DB sessions + scrypt.

## Architecture

```
src/
  proxy.ts                   optimistic /crm cookie gate + noindex headers (NOT the security boundary)
  app/                       routes (server components by default)
    (site)/                  public website (layout = header/footer); URLs unchanged
      page.tsx               homepage: StudioHero + sections
      services/<dept>/       three bespoke service pages (not a shared template)
      work/, work/[slug]/    filterable portfolio (getPortfolio()) + project pages
      about/, contact/, privacy/
    crm/                     private CRM: login/, (app)/ (dashboard, leads, leads/[id], leads/export, tasks,
                             proposals, portfolio, settings), actions/ (Server Actions: auth, leads, portfolio, settings)
    api/inquiry/route.ts     inquiry endpoint: store lead → outbox (DB) or direct delivery (no DB)
    api/cron/{outbox,digest} scheduled jobs (Bearer CRON_SECRET)
  content/                   typed site data: site (+ PDF contact defaults), departments, services, projects (PDF records)
  generated/prisma/          generated client (do not edit)
  lib/                       preferences (sound/motion), analytics, attribution, sound, webgl detect, inquiry schema
    server/                  server-only: db, auth/{password,session,dal}, leads, email/{provider,templates,outbox},
                             settings, portfolio (+ -import), storage (S3 presign), crm/{queries,csv}, audit, cron
prisma/                      schema.prisma, migrations/, seed.ts
  components/
    studio/                  homepage studio
      studio-store.ts        SINGLE interaction state (focus, hovered, intro phase, hover debounce)
      StudioHero.tsx         chooses full 3D vs fallback, overlays, error boundary
      StudioFallback.tsx     responsive WebGL-free studio (small screens, no WebGL, errors, opt-out)
      overlay/               DOM: LoadingScreen, Viewfinder, DepartmentPanel, DepartmentSwitcher, IntroOverlay
      scene/                 R3F scene (client-only, code-split via next/dynamic ssr:false)
        studio-config.ts     ROOM, CAMERA, DEPARTMENT_SCENES (x, camera pose, hit zone, footprint, lighting)
        StudioCanvas.tsx     composition root, demand frame loop, quality tier
        StudioEnvironment.tsx  room shell, partitions, signage, practicals, reflections, fog
        sets/                EngineeringSet, ContentStudioSet, GrowthLabSet (geometry only, no lights)
        LightingController.tsx renders house, department and rim lights from config; reads rig levels
        StudioCamera.tsx     applies rig.camera (GSAP-owned) + arc + damped pointer parallax
        MotionDirector.tsx   store → timelines bridge (intro once per load/session, focus, overview)
        animation/studio-timelines.ts  named GSAP sequences: playIntro, focusDepartment, returnToOverview
        DepartmentInteraction.tsx  pointer hit planes + floor footprint highlight
        RenderScheduler.tsx  invalidate-on-demand policy + performance step-down
        assets/              asset slots + SwappableModel (GLB swap path, see docs/STUDIO-ASSETS.md)
        rig-state.ts, primitives.tsx, materials.ts, screen-textures.ts
    services/<dept>/         each page's interactive demos
    services/shared.tsx      Offerings/Process/RelatedWork/Deliverables/Faqs with per-department layouts
                             (service copy, deliverables, FAQs, CTAs live in content/services.ts;
                             each page keeps its own heading voice: EngHeading / StudioHeading / LabHeading)
    work/, contact/, layout/, motion/, ui/, crm/ (CRM primitives + forms)
```

### CRM and data rules
- Every CRM page calls `requireUser(permission)`, every Server Action / Route Handler `assertUser(permission)`
  (`lib/server/auth/dal.ts`), and `lib/server/crm/queries.ts` re-asserts too. Never rely on hiding UI.
  Roles: ADMIN (export, delete, publish, settings, users, audit) and MEMBER (leads, tasks, proposals, portfolio drafts).
- Every `"use server"` export is a public endpoint: authorise + validate (zod) first, audit significant changes.
- CRM pages read cookies, so they render inside the Suspense boundary in `crm/(app)/layout.tsx` (`instant = false`).
- Use `ActionForm` (components/crm/forms.tsx) for forms that can fail validation: it avoids React's post-action form reset.
- Inquiries: the lead + submission + EmailLog rows are written in ONE transaction (`lib/server/leads.ts`), then emails go
  out from the outbox. A row is SENT only when the provider accepted it. Unconfigured channels are SKIPPED with a reason.
- Portfolio and contact settings are read through `"use cache"` functions tagged `portfolio` / `site-settings`; CRM
  mutations call `updateTag()` so changes are live immediately. Without DATABASE_URL they fall back to the PDF records.
- Dates entered as days are stored as 23:59 IST of that day; display in Asia/Kolkata (`components/crm/ui.tsx`).

### Studio interaction rules
- All focus changes go through `studio` in `studio-store.ts`. Never add a second source of truth.
- Pointer hover is debounced there (dwell + leave delay) to prevent camera/hover feedback jitter.
- All spatial values (camera poses, hit zones, footprints, lights) live in `scene/studio-config.ts`.
- Hit zones are vertical planes at z = -3 split at the glass partitions (x = ±4.5). Deep boxes overlap in perspective; don't go back to them.
- The canvas uses `frameloop="demand"`. Anything that animates must either be covered by the
  RenderScheduler's conditions (intro, camera/lights/highlight settling, recent input) or call `invalidate()`.
- Sets contain geometry only; lights belong in LightingController via config. Exposure is fixed.
- Replaceable props are wrapped in `SwappableModel` slots; keep screens/practicals procedural.
- Animated values live in `rig` and are read in `useFrame`; don't put per-frame values in React state.
- **One owner per property.** GSAP timelines (`animation/studio-timelines.ts`) own `rig.camera`, `rig.level`,
  `rig.rim`, `rig.house`; useFrame code owns only `rig.parallax` and `rig.highlight`; Framer Motion owns HTML.
  Never tween a rig value from a component or damp a GSAP-owned value.
- Only one camera/lighting timeline is alive: `focusDepartment`/`returnToOverview` kill the previous one and tween
  from current values, so retargeting mid-move never resets. Interrupted moves never fire `onLock`.
- Focus has two beats: `focused` (move starts, AF hunts) and `locked` (camera arrived: AF lock, shutter, sound).
- The intro emits `introStage` beats for the HTML layer; it plays once per page load, short version for returning
  visitors in the same session (`sessionStorage["webly:intro-seen"]`), and is skipped under reduced motion.
- The React Compiler lint forbids mutating values returned from hooks inside `useFrame`.
  Use module-level scratch objects (single-instance components) or module functions keyed by id.

## Design system

Art direction: a lit production studio at night. Deep navy / near-black surfaces, electric-blue
"practical" light used sparingly as an accent, white editorial type, cream as a restrained support.

- **Tokens** (`globals.css` `@theme`): colours `navy-*`, `electric-*`, `cream-*`, `signal-*`;
  radii `rounded-control` (3px, buttons/inputs/badges), `rounded-card` (6px), `rounded-panel` (10px);
  `shadow-practical` (lit edge + glow for primary actions), `shadow-panel`.
- **Type roles**: `.heading-display-xl` (homepage hero only), `.heading-display` (page h1),
  `.heading-headline` (section h2), `.text-lead-copy` (intro paragraphs), `.eyebrow` / `<Eyebrow>`.
  Playfair only for these editorial roles; Inter everywhere else.
- **Layout** (`components/ui/layout.tsx`): `Container` (default 80rem; matches the header),
  `Section` (tone: base | deep | raised | light; space: sm | md | lg; `divided`), `PageHeader` (inner-page h1 block).
- **Controls** (`components/ui/button.tsx`): `LinkButton` / `Button` / `buttonClasses(variant, extra, size)`,
  variants primary | secondary | ghost | light | text, sizes sm | md | lg.
- Avoid: pill-shaped cards, stacks of floating rounded cards (prefer ruled `gap-px` panels), decorative
  gradients without a light source, oversized text without meaning.
- States: `app/error.tsx` + `app/global-error.tsx` (Next 16 passes `retry`, not `reset`), `app/not-found.tsx`.
  There is deliberately NO root `loading.tsx`: with Cache Components it streamed ahead of every static page and caused
  layout shift. Put loading UI where work actually happens (3D LoadingScreen, configurator Suspense fallback).
- `<Reveal>` uses IntersectionObserver + CSS (not GSAP) so content pages ship without GSAP. Keep GSAP to the homepage
  cinematic sequences and Framer Motion to pages with interactive demos.
- Never put block elements (`<nav>`, `<div>`) inside `<p>`: it breaks hydration. `Eyebrow` takes `as="div"` for that.
- Focus: global `:focus-visible` ring lives in `@layer base`; the mobile menu is modal (focus moved in,
  Tab contained, `#main` and `#site-footer` made inert, Escape restores focus).

## Conventions

- Content and copy live in `src/content/*`, not in components.
- Brand tokens: navy `#0A0F1E`, electric `#2563EB`, white, cream. Playfair (`font-display`) for selective
  editorial headings; Inter for everything else.
- Every interactive element must be keyboard reachable with a visible focus state.
- Respect `usePreferences().reducedMotion` in every animation (OS setting + in-site toggle).
- Sound goes through `lib/sound/controller.ts` only (`sound.play(id)`, `sound.setAmbience`, `sound.setEnabled`).
  Muted by default; the AudioContext is created only after enable + a user gesture; per-effect cooldowns and voice
  limits prevent overlap. Studio event → sound wiring lives in `components/studio/useStudioSoundscape.ts`.
- Use `track()` from `lib/analytics.ts` for events; it is a no-op until configured.

## Business credibility (non-negotiable)

- Never invent client names, logos, testimonials, certifications, revenue, campaign results,
  customer counts or guaranteed outcomes.
- Portfolio records come from the company PDF (`docs/PORTFOLIO_INVENTORY.md`); every project has a `workType`
  (client | concept | capability) and non-client work is labelled publicly. Never extract or hotlink images; only media
  marked approved renders. Never add follower counts or results without a verification source and period.
- Any simulated chart, metric or dashboard must carry the `Illustrative` label (`components/services/growth/Illustrative.tsx`) or the 3D "ILLUSTRATIVE DATA" stamp.
- The inquiry endpoint reports success only when the lead is stored (or, without a DB, a channel accepted it);
  otherwise demo mode or an error, never a false success.

## Leads, privacy and analytics

- Inquiries: `src/lib/inquiry.ts` is the shared schema (client + server). The route `app/api/inquiry/route.ts` is the
  only submission path; delivery channels live in `src/lib/server/delivery.ts` (server-only, never import client-side).
- Never show success unless the server returned `delivered: true`. Never persist form answers to browser storage
  (attribution in sessionStorage holds only UTM tags, referrer origin and last page path).
- New analytics events go through `track()` with identifiers only (no names, emails, free text). Consent is enforced
  inside `track()`; do not bypass it.
- Portfolio media renders only when `approved: true`; results only with `verifiedBy` and `period`.
- Full setup and event list: `docs/INTEGRATIONS.md`.

## SEO and production

- Every page exports metadata via `pageMetadata()` in `src/lib/seo.ts` (unique title, canonical path, OG/Twitter).
  `NEXT_PUBLIC_SITE_URL` sets the canonical origin. robots.txt blocks non-production deployments.
- Security headers and the production CSP live in `next.config.ts`; add third-party domains there if you add tags.
- Deployment and readiness: `docs/DEPLOYMENT.md`, `docs/PRODUCTION-READINESS.md`.

## Environment

See `.env.example` and `docs/ENVIRONMENT_SETUP.md`. All variables are optional for the public site; the CRM needs
DATABASE_URL. Docs: PROJECT_PLAN, DESIGN_SYSTEM, PORTFOLIO_INVENTORY, ENVIRONMENT_SETUP, DEPLOYMENT, PRODUCTION-READINESS.

## Quality bar

- `npm run check` must pass with zero lint warnings before calling a milestone done.
- Verify UI changes in a real browser (desktop 1440×900 and mobile 390×844); check console errors,
  horizontal overflow and reduced-motion behaviour.
- Don't claim a feature works until it has been exercised.
- Track progress in `docs/PROGRESS.md` (completed / remaining / known limitations).
