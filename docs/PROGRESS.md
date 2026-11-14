# Progress log

Last updated: 2026-11-10 (W1 accepted; W2 and CRM Phase 0 preparation documents; earlier sections describe the state at their own dates)

## Completed and verified

Verified with `npm run typecheck`, `npm run lint` (0 problems), `npm run build`, and headless-browser QA at
1440×900 and 390×844 (no console errors, no horizontal overflow on any route).

**Foundation**
- Next.js 16 / React 19 / TS strict / Tailwind v4 project, design tokens, Inter + Playfair Display.
- Global header (active states, mobile menu with Escape + focus return), footer, skip link, 404 page.
- Visitor preferences: sound (off by default, persistent mute) and reduced motion (OS setting + in-site toggle).
- Configurable analytics (`lib/analytics.ts`) and CRM webhook (`api/inquiry`) integration points.

**Homepage 3D studio**
- One coherent studio with three physically distinct departments, glass partitions, signage, practical lights,
  shadows, local environment reflections, reflective concrete floor, procedural screen content.
- Opening sequence: identity reveal → lights power on department by department → camera glide → headline + CTAs.
  Skippable (button + Escape), never blocks the header, plays once per page load, skipped under reduced motion.
- Pointer interaction: hover focuses a department (debounced), lights focus/dim, camera moves on an eased arc,
  the physical cinema camera rig pans to follow, viewfinder autofocus + lock + shutter + optional sound,
  panel with services and ENTER DEPARTMENT. Click enters the route. Switching departments never resets the scene.
- Keyboard: department switcher (Tab / arrows / Enter / Esc). Touch: tap to focus, second tap enters.
- Performance: code-split client-only canvas, render paused off-screen / hidden tab, adaptive quality
  (PerformanceMonitor drops reflections, shadows and DPR), shared materials, shared throttled screen textures.
- Lite studio for phones and no-WebGL browsers (also used if the scene errors or loses its context).

**Service pages** (each with its own visual identity and demos)
- Digital Engineering (blueprint/terminal): wireframe → design → build assembly, typing code editor with a
  working live preview, mobile app with real navigation, clickable architecture diagram with request packets.
- Content Studio (warm editorial, light page): lighting + colour temperature + camera move set, editing timeline
  with play/pause/scrub (pointer and keyboard), format reframing, filterable content calendar.
- Growth Lab (data terminal): simulated ad variant test, traffic-flow simulation with channel toggles,
  analytics dashboard with date ranges, funnel calculator, CRM-style lead pipeline. All labelled illustrative.
- Each page: description, deliverables, process, related (placeholder) projects, CTA with department preselected.

**Work, About, Contact**
- Filterable portfolio, six placeholder case studies (statically generated), clearly labelled as templates.
- About page with principles and engagement models (no invented team, numbers or clients).
- Four-step configurator (services → project → contact → review) with per-step validation, focus management,
  honeypot, shared client/server schema; `/api/inquiry` forwards to `INQUIRY_WEBHOOK_URL` or reports demo mode.

**Design system pass (Phase 1 brief)**
- Tokens for fluid type scale, radii (control/card/panel) and "practical light" elevation; editorial heading roles.
- `Container`, `Section`, `PageHeader` layout components; inner pages, CTA band and footer moved onto them.
- Buttons rebuilt as crisp controls with sizes and a lit primary state; pill shapes and stacked rounded cards removed
  in favour of ruled panels.
- Header: all six routes in the desktop nav with a light-bar active state, aligned to the content grid; mobile menu
  is now modal (focus in, Tab contained, background inert, Escape restores focus) with a full-width CTA.
- Loading (`app/loading.tsx`), error (`app/error.tsx`, `app/global-error.tsx`) and richer not-found states.
- Focus ring moved into `@layer base` so component utilities can override it; configurator no longer
  steals focus on first load under Strict Mode.

**3D studio architecture pass (Phase 2 brief)**
- Scene split into StudioEnvironment, EngineeringSet, ContentStudioSet, GrowthLabSet, StudioCamera,
  LightingController, IntroSequence, DepartmentInteraction, RenderScheduler, plus DOM LoadingScreen and StudioFallback.
- One config (`studio-config.ts`) for room, camera poses, hit zones, floor footprints and per-department lighting.
- Immediate hover highlight (floor footprint outline) separate from debounced focus.
- On-demand rendering: renders only while animating or within 10 s of input; verified 0 frames/s at rest and
  instant wake on pointer move. Built-in perf monitor steps down to the balanced tier.
- GLB swap path: 13 named asset slots with procedural fallback, Meshopt decoding, documented in `docs/STUDIO-ASSETS.md`.
- Loading screen with a "use the lightweight studio" escape after 12 s.
- Verified in browser: all departments visible; hover, click, keyboard and touch selection; correct panel titles,
  CTA hrefs and routes for all three; no-WebGL fallback (Chromium with WebGL disabled); no console errors.

**Cinematic motion and sound pass (Phase 3 brief)**
- GSAP owns camera and lighting through named timelines (`playIntro`, `focusDepartment`, `returnToOverview`);
  per-frame code only applies values; Framer Motion owns HTML. One owner per property.
- Intro: dark responsive screen → wordmark → practicals strike with a short flicker, department by department →
  camera glide → headline and CTAs. Skippable; once per page load; short version for returning session visitors.
- Focus: camera arc to the department, key level up, others and house lights down, rim light on arrival;
  AF hunts while moving and locks on arrival with shutter blink and flash. Retargets mid-move without resets.
- Ambient life: code monitors switch files, website preview changes pages, dashboard rotates views, camera rig
  sweeps slowly, slider creeps, network-rack and tally LEDs, LIVE light, data pulses from funnel to video wall.
- Sound controller (synthesized): ambience, AF confirm, shutter, keyboard bursts, edit scrub, lead chime.
  Muted by default, gesture-unlocked, cooldowns + voice limits, suspends in hidden tabs, stops off the studio.
- Verified: repeated hovering and 13 rapid focus changes (1 lock, 1 focus sound, 1 shutter), touch selection,
  navigation away/back x3 (no replay, no stuck timelines, ambience stops off-studio, scene rests at 0 fps),
  sound toggle spam, reduced motion (no intro, ~0.2 s lock, no shutter), no console errors.

**Immersive service pages (Phase 4 brief)**
- Each page has a unique hero environment: Engineering (blueprint + live CI terminal streaming build/test/deploy),
  Content Studio (illustrated lit set), Growth Lab (signal/data terminal). No page reuses the homepage 3D scene.
- Engineering adds: build terminal, interactive concept project previews (store, dashboard, booking; desktop/mobile
  viewport), e-commerce and product engineering offerings, technology stack, deliverables, FAQs.
- Content Studio adds: set plan with softboxes, light beams and a dollying camera synced to the monitor; creator vs
  product shoot; live graphic design template studio; strategy and reels offerings; platform coverage; deliverables; FAQs.
- Growth Lab adds: search/feed/video ad mock-ups (interface-inspired, no logos, labelled), landing-page lab
  (attention, scroll depth, message match, form experiment), audience segmentation with exclusions, reporting model,
  tracking/landing-page/retargeting offerings, deliverables, FAQs. Demos ordered as a campaign journey.
- Named CTAs (Build your product / Create with us / Grow your business) open the contact form with the department preselected.
- Verified on the production build: direct load and refresh return 200 on all three routes; one h1 and no skipped
  heading levels; no broken internal links; FAQ structured data; every demo interaction; no mobile overflow; no console errors.

**Conversion layer (Phase 5 brief)**
- Portfolio: four categories (websites & apps, branding & creative, social & video, paid & lead gen), URL-backed
  filter (`/work?category=`), featured card, 7 editable placeholders. Case-study template: overview, challenge,
  strategy, services, media (renders only `approved` assets, otherwise labelled pending frames), implementation,
  results (render only with `verifiedBy` + `period`). Placeholder case studies are `noindex`.
- Configurator: services (multi) → business type → goal → budget → timeline → details → contact → review with a
  generated summary and per-answer Edit. Answers preserved across steps; nothing persisted to storage.
- Contact page privacy disclosure and `/privacy` notice (draft for legal review).
- Backend: `/api/inquiry` with size, same-origin, per-IP/per-email rate limits, honeypot, time trap and server
  validation; delivery to Resend email and/or HMAC-signed webhook; success only when a channel accepts; reference IDs.
- Analytics: consent banner (default required, GPC respected, events dropped before consent), PII stripping,
  events for department selection, service page views, project views, configurator steps/completion, inquiry outcome.
- Verified against production builds with a mock CRM: validation on every step, answer preservation, success with
  reference and valid signature, failure (no false success, retry kept), demo mode, every abuse gate (403/413/400/422/429),
  consent allow/decline/reopen with no PII in events, portfolio filter + refresh, case-study sections.

**Polish and production audit (Phases 6 and 7)**
- Audit of all routes (hydration, console, CLS, focus, a11y basics, viewport matrix). Fixed: case-study hydration error,
  route-level loading fallback causing CLS, homepage switcher shift, phone-landscape 3D, 404 title, sign/timecode overlap.
- 3D: one-time contact shadows on both tiers; bloom trialled and rejected; failed GLB URLs cached; dev-only `?quality=` override.
- SEO: metadataBase, canonical, OG/Twitter, per-service share images, sitemap, robots (previews blocked), brand icon.
- Security: CSP and security headers, `poweredByHeader: false`, 0 npm vulnerabilities, Node 22.12+.
- Tests: vitest suite (32 tests). Docs: `DEPLOYMENT.md`, `PRODUCTION-READINESS.md`.

**Production readiness remediation (2026-10-29)**
- Local git repository with an initial commit; no remote, nothing pushed. *(Correction: when Phase 0 verification started on 2026-11-09 no git repository existed in this folder; it was re-created in Phase 0.1, with two commits and still no remote.)*
- Site URL validation and indexing rules (`tests/seo.test.ts`); domain setup guide in `docs/DEPLOYMENT.md`.
- Inquiry configuration checks (variable names only in logs) and `npm run inquiry:test` for live verification.
- Portfolio integrity tests, `clientApproval` field and `docs/PORTFOLIO-CHECKLIST.md`.
- Privacy notice rewritten from measured behaviour, with "to be confirmed" flags; `docs/PRIVACY-DATA-INVENTORY.md`.
- Five new GLB swap slots and `docs/STUDIO-ASSET-INVENTORY.md`. Tests: 49 across 5 files.

**Master build: portfolio PDF, database, CRM (2026-10-29)**
- Read "Webly Tech Portfolio.pdf"; inventory in `docs/PORTFOLIO_INVENTORY.md`; docs PROJECT_PLAN, DESIGN_SYSTEM, ENVIRONMENT_SETUP.
- Portfolio rebuilt from the 19 PDF brands; work types; new categories; typographic covers; Instagram links; DB-backed with PDF fallback.
- PostgreSQL/Prisma schema + migration + seed; local PGlite dev DB; CRM with auth, roles, pipeline, follow-ups, proposals,
  portfolio CMS, settings, users, audit, CSV; inquiry storage + email outbox; cron routes; S3-compatible uploads.
- Public routes moved to `app/(site)`; footer shows PDF contact details; privacy notice updated for the CRM.
- Fixed during verification: React form reset wiping CRM inputs on failed submits; follow-ups due today shown as overdue;
  mobile overflow on project pages; cover rule crossing the brand name.
- Tests: 70 across 7 files.

**Phase 0 verification and Phase 0.1 remediation (2026-11-09)**
- Dependencies restored with `npm ci`; typecheck, lint, tests and build verified from scratch; browser verification with screenshots. Reports: `docs/PHASE_0_VERIFICATION_REPORT.md`, `docs/PHASE_0_1_REMEDIATION_REPORT.md`.
- CSP now allows WebAssembly (`'wasm-unsafe-eval'`) and `blob:` for the 3D model decoder and embedded textures; procedural fallbacks for every set-dressing model.
- Trusted client IP (no spoofable `X-Forwarded-For`), PostgreSQL-backed shared rate limiting, recipient validation and daily caps on prospect emails.
- Local git repository created (2 commits, no remote).

**Planning and audit (2026-11-09)**
- `docs/COMPLETE_AGENCY_CRM_IMPLEMENTATION_PLAN.md` (Revision 3.1) and `docs/COMBINED_WEBSITE_CRM_EXECUTION_ROADMAP.md` (website completion audit, CRM audit, decision register, launch gates, owner decisions OC-1 to OC-4).

**W1: website completion and mobile polish (2026-11-09)**
- Growth zone reachability: hover intent in `studio-store.ts` (a fast-moving pointer passing through a zone no longer changes focus).
- Homepage start-up: asynchronous shader warm-up, tier-aware (first-visit main-thread blocking about 27 s down to about 1.5 s on the test laptop); sensible starting quality tier.
- Touch targets: a shared pointer-target floor (24 px everywhere, 44 px on touch and phone widths) plus real-size fixes.
- Browser suites in `tests/e2e/` (smoke, navigation, studio, demos, targets), error-boundary and hover-intent unit tests, an inert CI workflow, corrected deployment documentation and the two missing documents.
- W1 closure (2026-11-10): `playwright-core` 1.56.1 pinned as a devDependency (fresh-checkout verified); Content Studio sign no longer hidden by the cyclorama; error boundary exercised in a real browser (`tests/e2e/errors.e2e.mjs`); sweep test made robust against harness stalls; CRM plan U5/U9 wording corrected (documentation only). Browser suites: 108 tests. Not done and not claimed: Lighthouse, real-device, assistive-technology and sound-by-ear checks; 3D asset licences (WI-8) remain a release blocker.

**Preparation (2026-11-10, documents only; nothing built, deployed, provisioned or sent)**
- Owner accepted W1 closure and decided CR-1 (security reviewer engaged in Phase 0, targeted reviews during development, final assessment of the release candidate before launch, critical and high findings fixed, retested and signed off in writing).
- `docs/W2_PREPARATION.md`: hosting, domain, PostgreSQL, email, DNS and TLS requirements; backup, restore and monitoring requirements; deployment and rollback checklists; Lighthouse, real-device, accessibility and sound test protocols (none run); launch blockers B1 to B13.
- `docs/3D_ASSET_MANIFEST.md`: licensing investigation. All 12 model names exist in the Poly Haven catalogue (licence page: CC0), triangle counts recorded; **block preserved** because no download record exists and the concrete texture source is unidentified.
- `docs/CRM_PHASE0_DECISION_OPTIONS.md`: options for U1 to U7, U9, U11 to U13 (0 of 11 decided; no provider selected).
- `docs/SECURITY_REVIEW_REQUIREMENTS.md`: reviewer criteria, scope, rules of engagement, sign-off rules, checklist (no reviewer contacted).
- Details, measurements and remaining defects: the W1 report in the session summary and `docs/COMBINED_WEBSITE_CRM_EXECUTION_ROADMAP.md`.

**Work page horizontal storytelling (2026-11-12, local only; not pushed or deployed)**
- B1/B2 (commit a900030): pure progress maths (`src/lib/story/progress.ts`) and the generic `HorizontalStory` engine (pinned, native scroll-snap and stacked presentations).
- B3: five-scene introduction on `/work` above the unchanged archive (`components/work/WorkStory.tsx`, copy and counting rules in `content/work-story.ts`). Aggregate counts only, derived from the published records (held records excluded, client work counted separately from concept and capability work); no brand names, media or results. Process steps from portfolio PDF page 28. Browser suite: `tests/e2e/work-story.e2e.mjs`.
- The temporary fixture route used to prove App Router integration was deleted and never committed.

**B4 verification and follow-up (2026-11-12)**
- Isolated full browser run: 120 of 120 passed. Populated PostgreSQL (in-memory PGlite, seeded plus mixed work types, a draft and a held record): `/work` counts and archive matched expectations. Lighthouse and bundle comparison: no regression attributable to the story (engine alone about 4.4 KB gzip JS plus 1.3 KB CSS; page-load JS +2.2 KB gzip on mobile).
- `npm run test:e2e` now runs each suite as its own process via `scripts/run-e2e.mjs`: 300 s per file, 600 s for `studio.e2e.mjs` (it needs 250 to 290 s by design, which sat on the old 300 s cap). node:test cannot raise a single file's cap from inside the file.
- Cross-browser (Playwright Firefox 142.0.1 and WebKit 26.0, installed in the external cache, not the repo; WebKit is Playwright's build, not Safari itself): `/work` suite 12 of 12 in Firefox and in WebKit; story engine harness 67 of 67 in Firefox, 64 of 67 in WebKit (the 3 are Tab-order checks: WebKit's Tab skips links by default, confirmed on a page with no story; the same behaviour passes with programmatic focus). Chromium-only touch-swipe checks (6) were not run in Firefox or WebKit. WebKit needed a test-only workaround because the production CSP `upgrade-insecure-requests` makes it fetch plain-http loopback scripts over https; that does not affect HTTPS deployments. Firefox has no mobile-device emulation in Playwright, so its phone and tablet runs used touch and viewport only. No real Safari, iOS or macOS device was available.
- Pre-existing issues recorded for separate work in `docs/FOLLOW_UP_TASKS.md`: filter count label contrast, header logo label mismatch, `/work` mobile LCP.

**B6 implementation, tasks T01 to T07 and the T02 and N1 closure (2026-11-12; committed locally as one checkpoint; not pushed or deployed)**
- Source: `docs/B6_AUDIT.md` section G. Full evidence and per-task results: `docs/B6_IMPLEMENTATION_REPORT.md`.
- T01 share images fixed (hashed URLs via the file convention; five new `opengraph-image` files); T03 and T04 contrast fixed (Lighthouse accessibility 100 on 9 pages, desktop and mobile; was 92 to 97); T05 header logo name; T06 form overflow (0 px at 320 to 768 px); T07 new inquiry-form browser suite.
- T02 closed: `partialPrefetching` is now `false` in `next.config.ts`, so the very first request for a never-seen or held project slug returns a real HTTP 404 (noindex unchanged). Benchmarked before and after with 7 repetitions: navigation equal or faster, prefetch bytes +19 percent, one-off render of a never-seen slug +41 ms; no significant regression (`docs/B6_IMPLEMENTATION_REPORT.md`).
- N1 fixed: the inquiry form no longer drops keyboard focus to `<body>` after a step change (focus moves to the new step's heading once it is mounted, never to the exiting one, and not when the visitor has moved focus elsewhere or when an error merely clears). 9 new focus tests.
- Tests: 170 unit; 166 browser, all passing, no `todo` (the previous 120 still pass); Lighthouse accessibility 100 on 9 pages at desktop and mobile.
- Remaining B6: T08 to T13 (owner decisions, About content, service claims, cross-browser, optional polish, mobile LCP). B6 about 88 percent.

**B6 OD-01 to OD-03 implementation, application code only (2026-11-12; committed locally as `65b7397`; not pushed or deployed)**
- Owner decisions applied in code: email `contact@weblytech.in`; phones primary +91 80767 53004 and secondary +91 93110 84846 (both WhatsApp); hours Monday–Saturday 10 AM–7 PM IST; canonical `https://www.weblytech.in`. New shared `ContactDetails` component (footer and `/contact`), `src/lib/contact.ts` helpers, roles and WhatsApp looked up by number, hours in the not-sent message, privacy notice and confirmation email.
- Indexing gate: `SITE_INDEXING` (default off, only `enabled` turns it on) plus an explicit `NEXT_PUBLIC_SITE_URL` and the production deployment. One decision (`indexingStatus()`) drives the robots meta tag, `robots.txt` and the sitemap. Owner correction: with indexing off, `robots.txt` does NOT block the site (`Allow: /`, only `/api/` excluded, no sitemap or host) so search engines can recrawl and read the `noindex, nofollow` tag on the already-indexed site; removal from results depends on their recrawling and is not immediate. Checked with real production builds: switch absent gives noindex, nofollow, open robots.txt, empty sitemap; only Vercel's automatic URL plus the switch stays off; domain plus switch gives index, follow, the sitemap and host, and a 26-URL sitemap on `www.weblytech.in`.
- **The deployed site is unchanged.** `www.weblytech.in` was served on 2026-11-12 as an older build that is indexable. It stays that way until a build containing this gate is deployed.
- Not done, owner or administrator actions: apex redirect to a 308 in Vercel Domains; Resend verification of `weblytech.in` (SPF, DKIM, DMARC); `webly.in` ownership; CRM → Settings update in any seeded database; Vercel environment variables. See `docs/DEPLOYMENT.md`.
- Tests: 203 unit (was 181); 206 browser across 13 suites, all passing (new: `contact-details` 9, `indexing` 12; `contact` fallback test extended).

**B6 Phase 1B: temporary hold of the Omaxe Ltd project (2026-11-14; committed locally; not pushed or deployed)**
- Owner decision: hold Omaxe Ltd until public naming permission, the actual services, the agency relationship and media rights are confirmed (OD-08 is still open). The OD-01 to OD-03 work is committed as `65b7397`.
- Implemented with the existing hold mechanism: one `hold` note on the Omaxe record in `src/content/projects.ts` (internal, never rendered). The record, slug `omaxe-ltd`, scope, handle, reel link and featured flag are unchanged, so removing the hold restores it. No media exists for it.
- Effect (no database): gone from `/work`, `/work/omaxe-ltd` returns a real 404, dropped from static generation and the sitemap; published projects 18 to 17; Content Studio 18 to 17, Growth Lab 16 to 15, Digital Engineering 2 unchanged; sitemap URLs (when indexing is enabled) 26 to 25. Homepage "Selected work" and the three service-page "Related work" lists are unchanged.
- **Not changed:** no database was modified. A database that already holds the `omaxe-ltd` row keeps showing it until an admin presses Unpublish in CRM → Portfolio; whether any database holds it is unknown. **The live site is unchanged** and still shows the project until a deployment is separately approved.
- Tests: `tests/portfolio.test.ts` (4 new), `tests/e2e/not-found.e2e.mjs` (held-slug 404 for both held projects, no public page names Omaxe, archive lists exactly 17; the old "at least 18 project links" assertion became 17 because the published set is deliberately smaller).

**B6 Phase 2 G1: public portfolio content and attribution (2026-11-14; committed locally; not pushed or deployed)**
- Implements the owner's Phase 2 decisions (full register in `docs/PORTFOLIO_INVENTORY.md`): the "Client work" label is now the neutral "Portfolio project"; handles, Instagram links and reel buttons are hidden (switch `PORTFOLIO_VISIBILITY`, both off); the generic Objective/Direction sections are hidden; "Lead team" is "Department"; the Work section is a designed placeholder ("Project imagery is not published yet."); four page-level wording fixes; the privacy notice no longer mentions Instagram links.
- One mechanism: `toPublicProject()` (`src/content/projects.ts`) applied in `getPortfolio()`, so it covers code records and database rows and never alters stored data. Service lists, summaries, slugs, order, featured flags, Omaxe and ALT.F (held) are unchanged.
- Owner decisions are recorded as owner assertions, not evidence: naming approval for the 17 brands, retained scopes, engagement types still unknown.
- Also removed (accepted security-related addition): the projection drops each project's internal `source` and `verificationNote`. They were being sent to the browser inside the `/work` page data and contained handles, Instagram addresses and review notes (including Omaxe's). Database rows already arrived without them.
- **High-priority release issue:** the live site still exposes those internal notes in its `/work` page source (checked read-only on 2026-11-14: 18 note fields, 16 project Instagram addresses, 1 "Listed company" note). It is fixed in this code and reaches production only with a deployment (G3).
- Not done (separate approvals): CRM admin-only permissions (G2), deployment and database unpublishing (G3), data-model fields (G4). The read-only database audit to establish the Omaxe row's publication and hold state before any deployment is prepared but **not run**. The live site is unchanged.

**QA remediation batch 1: honest inquiry experience and privacy wording (2026-11-14; committed locally; not pushed or deployed)**
- Phase 2J QA found the one P1: with no database and no delivery channel the eight-step form accepted a visitor's answers and only said "not sent" at the end. `/contact` now decides before anything is asked: `isInquiryDeliveryAvailable()` (`src/lib/server/delivery.ts`) is true only when a brief would be stored (`DATABASE_URL`) or forwarded (a webhook, or a complete email setup: key, sender and recipient). Otherwise the form is replaced by the notice "Online project briefs are not open yet. To start a project, email contact@weblytech.in or call +91 80767 53004 (Monday–Saturday, 10 AM–7 PM IST).", with the email, both numbers, both WhatsApp links and the hours (`InquiryUnavailable`). The "not sent" screen stays as a defensive fallback.
- The state is read at request time (`connection()` inside a Suspense boundary), not at build time, so a build made without delivery settings shows the form once they exist and the reverse. The left column of `/contact` no longer promises "six quick questions" and reads the same in both states. The page description no longer calls it a guided brief.
- Privacy notice: the three sections that depend on configuration (what the form collects, where a brief goes, what the abuse protection keeps) are built from `inquiryDelivery()` (`src/components/privacy/deliverySections.tsx`), so the notice never claims a CRM, stored leads, a confirmation email or a provider that is not configured. Today's deployment gets the "briefs are not open" wording. Draft wording for legal review; every provider name and retention period is still flagged "to be confirmed". Last-updated date set to 2026-11-14.
- Tests: availability matrix (`tests/inquiry-availability.test.ts`), notice markup and links (`tests/contact.test.ts`), privacy wording per mode (`tests/privacy.test.ts`), and a browser suite (`tests/e2e/inquiry-unavailable.e2e.mjs`) that also proves the page follows the runtime environment on the same build. `contact.e2e.mjs` now starts its server with a loopback discard-port webhook so the form renders, and stubs every response, so it never reaches the real endpoint. `startServer()` takes an `env` override.
- Not changed: no email delivery, Resend, database, DNS, environment or Vercel setting. Turning delivery on later removes the notice on the next deploy by itself, but the privacy notice must be reviewed again then.

**QA remediation batch 2: layout shift and accessibility (2026-11-14; committed locally; not pushed or deployed)**
- Digital Engineering "Code you can trust" (`CodeEditor.tsx`): below 1024 px the live-preview box sits under the editor and was 64 px high while it said "waiting for build…", then 184 px once the booking card appeared, pushing everything below it down 120 px (mobile CLS 0.142, reproduced 3 of 3). The box now reserves the finished height (`min-h-46`). Measured on the built site: mobile 0.142 to 0.0011, desktop unchanged at 0.0001.
- Contrast: the Content Studio step numbers (`Deliverables` in `shared.tsx`, 12 px on cream) go from #b07a3c (3.48:1) to #8f6126 (5.07:1); the CRM login footnote goes from 40% to 55% cream (3.44:1 to 5.59:1, the same opacity as the "Private CRM" line above it). The large decorative numerals are unchanged (they pass at 3:1).
- Keyboard: the code editor's source block and the Content Studio calendar scroll sideways on a phone but could not be focused. Both are now `role="region"` with an accessible name and `tabIndex={0}`; arrow keys scroll them and the global focus ring shows.
- Tests: `tests/contrast.test.ts` reads the real tokens and source (reverting a fix fails it); `tests/e2e/demos.e2e.mjs` gains an editor-height and layout-shift check at desktop, tablet and mobile and a keyboard-scroll check for both scrollers. The new browser tests were run against the unfixed build first and failed (669 px to 789 px; no region semantics), then passed on the fixed build.
- Still open from the QA, deliberately not changed (not in the approved batch): the code editor's syntax-comment colour (3.88:1) and its aria-hidden line numbers (2.03:1) on Digital Engineering; the Chrome "preloaded but not used" console hint.

**QA remediation batch 3: Work archive polish (2026-11-14; committed locally; not pushed or deployed)**
- Long names: only "Tama Brewery & World Kitchen" overflowed its typographic card (by 22 to 26 px, 3-column layout only). Grid cards (`compact` covers, also used by the home page and the service pages' related work) now cap the title at `clamp(1.5rem, 3.1vw, 2.6rem)` with balanced wrapping; the lead card and the project-page cover are unchanged.
- Filters: "Social media & content" and "Brand shoots & video" listed all 17 projects, so they narrowed nothing. A chip whose count equals the total is no longer drawn unless it is the active filter (`filterOptions` in `src/components/work/filters.ts`); empty categories are still listed, disabled. With no narrowing chip left the row is not drawn at all. Today's chips: All work 17, Web & software 2, Paid ads & lead generation 15, Branding & creative 0. No project, category or order is touched.
- Lone last card: with the lead plus 16 cards in three columns, one card sat alone on the last row. In CSS only (so it is right at every width, for every filtered list, and before scripts run) a card left alone on its row now spans the row and lays out sideways (about 40% picture, 60% text). Measured at 1024, 1280 and 1440 px, and in a filtered list of two at 768 and 1440 px. Rows with two cards, the 2-column tablet grid and the 1-column phone grid are unchanged.
- Tests: `tests/work-filters.test.ts` (chip rule); `tests/e2e/work-archive.e2e.mjs` (chips, no title past its card at 390 to 1440 px, lone-card layout, and a pin on the 17 slugs in their current order with the held projects absent); `work-story.e2e.mjs` no longer picks a filter by index. The new browser tests were run against the unfixed build first (10 of 20 failed, the 10 guarding unchanged behaviour passed), then all 20 passed on the fixed build.
- Preserved: slugs, order, featured flags, service scopes, the 17 published projects, the Omaxe and ALT.F holds, the neutral "Portfolio project" attribution, the public data projection. No imagery or new project content was added; the redesign (camera-driven archive, approved media, Content Studio hero) is a separate phase.

## Remaining work

1. Production database + first admin; Resend domain + live delivery test; domain + `NEXT_PUBLIC_SITE_URL` (see PRODUCTION-READINESS).
2. Resolve PDF inconsistencies; import original media with approvals via CRM → Portfolio.
3. Fill in `site.legal`; legal review of the privacy notice.
4. GLB models for the studio (`docs/STUDIO-ASSET-INVENTORY.md`).
5. Optional: drag-and-drop on the pipeline board; per-user notification preferences; Playwright smoke tests in CI;
   shared-store rate limiting; Turnstile only if spam appears.

## Known limitations

- 3D models are procedural (no Blender in this environment and no licensed GLB assets were provided). The scene
  reads as a realistic studio but not photoreal at close range.
- Headless QA ran WebGL through software rendering; real-GPU frame rate on low-end laptops is not yet measured.
- Traffic-flow demo static frame does not redraw on channel toggle when reduced motion is on.
- The inquiry webhook has a 10 s timeout and no retry queue; failures are reported to the visitor.
