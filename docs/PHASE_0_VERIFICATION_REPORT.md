# Phase 0 verification report

Date: 2026-11-09 · Machine: Windows 11, Node 22.15.0, npm 10.9.2 · Browser: Google Chrome (installed), driven by `playwright-core` from a scratch folder outside the project.

Status legend: **PASS** verified by running it · **FAIL** run and found broken · **NOT TESTED** not run · **BLOCKED** cannot be done without owner input.

## 1. Verdict

The project installs, type-checks, lints, passes its tests and builds from this folder, and the CRM runs against the documented local PGlite database. The site renders and the 3D studio is interactive on a real GPU.

**One regression needs attention before anything else.** The production Content-Security-Policy breaks the GLB models that were added after the last "CSP: 0 violations" claim. Four of the eleven models fall back or disappear, and every textured GLB loses its textures. It is hidden in `npm run dev` because the CSP only applies in production. See finding F1.

Nothing was fixed in this phase, as instructed.

## 2. Repository and source of truth

| Item | Result |
|---|---|
| Project root | `C:\Users\vaibh\Desktop\webly-main` (Next.js 16.4.3, React 19.3, Prisma 7.10.1, npm + `package-lock.json`) |
| Git | **FAIL.** Not a git repository. `PROGRESS.md` and `PRODUCTION-READINESS.md` say a local repo with an initial commit exists. It is not here and I could not recover one. |
| `Downloads\webly-main\webly-main` | A different, older project: an npm-workspaces monorepo ("webly-platform", static HTML plus `apps/`, `packages/`, Supabase). It has its own `.git` with one commit ("Initial commit: Add webly project files"). It is **not** this site. |
| `Downloads\webly-main (1).zip` (2026-11-09 12:36, 290 files) | The snapshot of this project: same `docs/`, `src/proxy.ts`, `prisma/schema.prisma`, GLB files. It has **no `.git` directory**. |
| `Downloads\webly-main.zip` (2026-03-30) | 9 files, unrelated. |
| Conclusion | The Desktop folder is the source of truth. There is no history to recover. I did **not** run `git init`. |
| Extra | `C:\Users\vaibh\package-lock.json` exists. Next prints "ignored package-lock.json in C:\Users\vaibh" on every start. Harmless, but set `outputFileTracingRoot` or remove the stray lockfile. |

## 3. Commands actually executed

```text
npm ci                                  # in project root
cmp package-lock.json / package.json vs. copies taken before install
npm run typecheck                       # prisma generate && next typegen && tsc --noEmit
npm run lint
npm audit ; npm audit --omit=dev
npm run test
npm run build                           # run twice: before and after .env.local existed
npm run db:dev                          # PGlite on 127.0.0.1:5433 (background)
npm run db:migrate
npm run db:seed
CRM_ADMIN_PASSWORD=<random, kept in scratch> npm run crm:create-admin -- --email phase0-test@example.invalid --name "Phase0 Local Test"
npx next start -p 3100                  # production server for browser checks
# scratch folder (outside the project): npm i playwright-core@1.56.1; node pages.mjs / studio.mjs / studio2.mjs / click.mjs / last.mjs / gpu.mjs
curl against /api/inquiry, /api/cron/*, /crm/*
```

Files and state I created inside the project: `.env.local` (one line, the local PGlite `DATABASE_URL`, git-ignored), `.pglite/` (local database, about 41 MB), `src/generated/prisma/` (generated client), `.next/` (build output), `node_modules/`, and `docs/phase0-screenshots/` plus this report. Nothing was deleted. The two servers I started have been stopped.

## 4. Environment restoration

| Check | Result | Notes |
|---|---|---|
| `npm ci` | **PASS** | 601 packages added, about 2 min. `package.json` and `package-lock.json` are **byte-identical** to before. `postinstall` generated the Prisma client. |
| `npm audit` | **PASS (production), note (dev)** | **0 vulnerabilities in production dependencies.** 8 moderate advisories in dev tooling only: `minimatch` (ReDoS) via `typescript-eslint` / `eslint-config-next`. `PRODUCTION-READINESS.md` says "0 known vulnerabilities". That is true for runtime dependencies only. The fix is a breaking `--force` upgrade, so I did not run it. |
| Prisma client generation | **PASS** | 7.10.1 to `src/generated/prisma`. Prisma prints an "update available" banner. |
| `npm run typecheck` | **PASS** | exit 0 |
| `npm run lint` | **PASS** | exit 0, no output |
| `npm run test` | **PASS** | 7 files, **75 tests** (docs say 70). Includes the PGlite Postgres integration tests. |
| `npm run build` | **PASS** | 50 static pages. Warning: `NEXT_PUBLIC_SITE_URL` is not set, so the build is `noindex` with an empty sitemap (by design). |
| `npm run db:migrate` | **PASS** | `20261029000000_init` applied to the local PGlite database. |
| `npm run db:seed` | **PASS** | 19 portfolio projects, 18 services, settings. |
| `crm:create-admin` | **PASS** | Created a **local-only test admin** `phase0-test@example.invalid` with a random password. Replace or remove it before real use. |
| Production server (`next start`) | **PASS** | HTTP 200 on all 17 pages checked, desktop and mobile. |
| `npm run dev` | **NOT TESTED** | I used `next start` against the production build instead, because the CSP issue (F1) only exists in production. |
| `npm run check` as one command | **NOT TESTED** as a single command. Its four parts each passed individually. |

## 5. Website browser verification

Real Chrome, real GPU (**Intel UHD Graphics, Direct3D11**). Viewports 1440×900 and 390×844. Screenshots are in `docs/phase0-screenshots/`.

Every route returned HTTP 200, had exactly one `<h1>` and a unique title, and had **0 px horizontal overflow** at both sizes.

| Page | Desktop | Mobile | Screenshot |
|---|---|---|---|
| Homepage | PASS | PASS | `3d-desktop-overview.png` (use this), `mobile-home.png` |
| Digital Engineering | PASS | PASS | `desktop-digital-engineering.png`, `mobile-digital-engineering.png` |
| Content Studio | PASS | PASS | `desktop-content-studio.png`, `mobile-content-studio.png` |
| Growth Lab | PASS | PASS | `desktop-growth-lab.png`, `mobile-growth-lab.png` |
| Work, project page | PASS | PASS | `desktop-work*.png`, `mobile-work*.png` |
| Contact | PASS | PASS | `desktop-contact.png`, `mobile-contact.png` |
| About, Privacy | PASS | PASS | `desktop-about.png`, `desktop-privacy.png` and mobile |
| CRM login | PASS | PASS | `desktop-crm-login.png`, `mobile-crm-login.png` |
| CRM dashboard, leads, tasks, proposals, portfolio, settings (signed in with the local test admin) | PASS (desktop) | NOT TESTED | `desktop-crm-*.png`. Dashboard shows 0 leads and the banner "Email delivery is not configured". |

Caveats on the screenshots:
- `desktop-home.png` and `desktop-home-intro.png` were captured with software rendering while the intro was still playing. They are **not representative**. Use `3d-desktop-overview.png`.
- `3d-desktop-focus-engineering-again.png` is a duplicate from a rerun.
- I looked at a sample of the images (homepage, a focused department, the CRM dashboard, mobile home). I did not review every screenshot by eye, and I did not review the service pages' full-page captures in detail. Treat per-page design quality as **NOT YET REVIEWED**.
- Not tested in a browser: the configurator submit flow end to end, the CRM write paths (create/edit lead, proposal, portfolio publish), and CRM at mobile width.

### Console errors (production build, desktop homepage)

- **FAIL: F1, CSP violations on every homepage load** (see §7).
- A `THREE.Clock` deprecation warning (known, harmless; documented).
- No hydration errors seen. Service pages, work, contact and CRM produced **no console errors or warnings**.

## 6. 3D scene verification

**Method:** state read from `data-studio-mode`, `data-intro-stage`, `data-focused`, `data-locked` on the hero section, plus screenshots.
**First attempt:** the first rounds used SwiftShader software rendering (about 1.5 fps) and some of my own test conditions were wrong. I discarded those results and re-ran on the real GPU. The results below are the valid ones.

| Behaviour | Result | Evidence |
|---|---|---|
| Initial composition | **PASS** | `3d-desktop-overview.png`: three lit departments, headline, CTAs, switcher. Intro reaches `done` in about 25 s unskipped (stages: dark, wordmark, lights, camera, reveal, done). A Skip button works. |
| Department hover to focus | **PASS** | Focus in under 20 ms, camera lock in about 1.1–1.5 s for Engineering, Content, Growth (each tested from overview). |
| Camera movement / spotlight transition | **PASS (state and screenshots)** | `3d-desktop-focus-*.png` show the AF/lock overlay, the department panel, others dimmed. Smoothness over time was **NOT measured**. |
| Return to overview | **PASS** | Pointer leaving to the top edge clears focus. Moving to the bottom edge did not clear it within 15 s (likely the documented leave delay; not investigated). |
| Click to enter | **PASS** for Engineering and Content (`/services/digital-engineering`, `/services/content-studio`) and the panel's ENTER DEPARTMENT link. Growth by click only passed from a state where its zone was reachable; see F4. |
| Keyboard | **PASS** | Switcher has 3 links with correct hrefs; focus, ArrowRight and Escape behave. |
| Tablet touch (1024×768) | **PASS** | First tap focuses, second tap enters `/services/digital-engineering` (when tapping the canvas, not the headline; see F4). |
| Phone fallback (390×844) | **PASS** | `data-studio-mode="lite"`, no canvas, all three service links present. `3d-phone-lite.png`. |
| WebGL disabled | **PASS** | Browser reported no WebGL; studio mode `lite`, no canvas, service links present. `3d-desktop-no-webgl.png`. |
| Reduced motion | **PASS** | Intro done in about 1.8 s with no skip button; focus locks in about 0.25 s; idle 162 fps. `3d-reduced-*.png`. |
| Sound | **NOT TESTED** | Muted by default; not audited by ear. |
| Frame rate in normal mode | **CONCERN (F3)** | Idle `requestAnimationFrame` only about 9–14 fps on the homepage after the intro, versus about 160 fps with reduced motion and about 156 fps on a plain page on the same machine. |

### Primitive geometry vs GLB models (recorded, nothing changed)

**Procedural (primitive boxes, cylinders, spheres, canvas textures):** all desks, chairs, monitors, keyboards and mice, the cinema camera, tripod, softboxes, truss, slider, pedestal, network rack, app totems, video wall frame, holo table and funnel, standing desks, room shell, partitions, signage, practical lights and floor. All 17 "replaceable" slots are still empty (`studioAssets` has `{}`). Screens are live canvas textures (code, diagrams, dashboards).

**Actual GLB files (11, all decor):**

| Slot | File | Loads in production? |
|---|---|---|
| `shared.plant` | `shared/potted_plant_02.glb` | **FAIL (F1)**, falls back to the primitive plant |
| `engineering.storageCabinet` | `engineering/drawer_cabinet.glb` | **FAIL (F1)**, no fallback, nothing renders |
| `content.productVaseTall` | `content-studio/ceramic_vase_01.glb` | **FAIL (F1)**, no fallback |
| `content.productVaseShort` | `content-studio/ceramic_vase_02.glb` | **FAIL (F1)**, no fallback |
| `engineering.shelving`, `deskLamp`, `stationery`, `notepads` | four files under `engineering/` | Load, but textures blocked (F1) |
| `growth.loungeChair`, `loungeTable` | two files under `growth-lab/` | Load, but textures blocked (F1) |
| `shared.deskPlant`, `shared.pendant` | `shared/potted_plant_04.glb`, `hanging_industrial_lamp.glb` | Load, but textures blocked (F1) |

(Several "high tier" props were not individually confirmed visible in screenshots. The load errors are what I measured.)

## 7. Defects and findings

### F1. FAIL, high: production CSP blocks GLB models

Reproduced on the production build, every homepage load, on real GPU and software rendering.

- `script-src 'self' 'unsafe-inline'` blocks WebAssembly. The Meshopt decoder needs it. Error: "Compiling or instantiating WebAssembly module violates … 'unsafe-eval'". Meshopt-compressed models fail ("Could not load /models/…glb").
- `connect-src 'self'` blocks `blob:`. Textures embedded in GLBs are loaded from blob URLs. 41 "Connecting to 'blob:…' violates … connect-src" errors and "GLTFLoader: Couldn't load texture" on each load. Models without that fix render untextured.
- `img-src` already allows `blob:`; `connect-src` does not.
- The previous "CSP: 0 violations" claim predates the GLB files. `npm run dev` does not apply the CSP (`isProd` only), so development never shows it.
- **Proposed fix (not applied):** in `next.config.ts` add `'wasm-unsafe-eval'` to `script-src` (narrower than `'unsafe-eval'`) and `blob:` to `connect-src`, then re-run the homepage with the console open. This is a security-header change, so it needs your approval.

### F2. FAIL, medium: documentation and reproducibility drift

- No git repository (see §2).
- `docs/STUDIO-ASSET-INVENTORY.md` says there are no GLBs and `public/models/` does not exist. 11 GLBs exist.
- `studio-assets.ts` points to `docs/3D_ASSET_MANIFEST.md`; `PRODUCTION-READINESS.md` points to `docs/PORTFOLIO-CHECKLIST.md`. Neither exists. There is no `public/models/LICENSES.md`.
- Test count documented as 70, actual 75. "0 vulnerabilities" holds for production dependencies only.

### F3. CONCERN, medium: homepage frame rate at rest

On an integrated Intel UHD GPU the page's animation loop runs at about 9–14 fps with the studio mounted and the intro finished, with no input. The docs claim the scene renders 0 frames at rest. Reduced motion idles at 162 fps, so the ambient animation and effects are the cost. Headless Chrome and a single machine are a limited sample. Treat this as **needing a headed run on target hardware**, not as a measured Lighthouse number. Not investigated further.

### F4. LOW-MEDIUM: pointer interaction overlaps

- At the overview camera, the hero `<h1>` box (about x 120–760, y 450–620 at 1440 px) has `pointer-events: auto` and covers part of the Engineering and Content zones. Hover or tap there does nothing (tablet tap on the headline did not focus). Tapping or hovering elsewhere in the zone works.
- While one department is focused, its info panel covers the right-hand side, so reaching the next department by pointer means leaving to overview first (or using the switcher). Moving straight from Content to Growth did not switch focus in one test.

### F5. LOW: CRM unauthenticated page response

A request with an invalid session cookie to `/crm/leads` returns HTTP 200 with a streamed client-side redirect to `/crm/login` and **no lead data** in the body (checked). Requests with no cookie get a clean 307 from the proxy. Export with a bad cookie returns 401. No data exposure found; only the status code differs from what you might expect.

## 8. Security review

### Rate limiter and forwarded-IP handling: tested

- Code: `src/app/api/inquiry/route.ts` keys the per-IP limit on the first `x-forwarded-for` entry (fallback `x-real-ip`), 5 requests per 10 minutes. The per-email limit (3 per hour) runs **after** validation. State is a module-level `Map` (`src/lib/server/rate-limit.ts`).
- Test on the local production server, invalid bodies so no leads were created or emails attempted:
  - Same `X-Forwarded-For` ×7: `400 400 400 400 400 429 429` (limit works).
  - **Rotating `X-Forwarded-For` ×10: all `400`, never `429`.** The header is client-controlled when no trusted proxy overwrites it.
- Same-origin check: no `Origin` returns 403; cross-origin returns 403. **PASS.**

**Is it safe behind Vercel?** Partly. From my understanding of Vercel's platform (not verified in this session; please confirm in current Vercel docs), the edge **overwrites** `x-forwarded-for` with the connecting client IP rather than appending, so the first entry cannot be spoofed there. That removes the header-rotation bypass **on Vercel**. It does not fix:

1. **Per-instance memory.** Serverless instances do not share the `Map`, and cold starts reset it. The effective limit is the limit multiplied by the number of warm instances, so it is a speed bump, not a cap.
2. **Email relay and bloat.** A bot that passes the honeypot and 3 s timing trap can submit unlimited inquiries with different emails. Each stores a lead and queues a confirmation email to an arbitrary address (abuse of your sender reputation and Resend quota, and database growth). The per-email limit does not stop this, since each email is new.
3. **If the site is ever served behind a different proxy**, such as a CDN in front of Vercel, the leftmost header value may become attacker-controlled.

**Proposed correction (not applied):** (a) a shared limiter, either Vercel's WAF/rate-limit rules on `/api/inquiry` or an Upstash/KV store, or a database-backed count of recent submissions per hashed IP and per email domain; (b) a global daily cap on prospect-confirmation emails; (c) optional Cloudflare Turnstile if abuse appears (already listed as optional in the docs); (d) read the client IP from `request.headers.get("x-vercel-forwarded-for")` or the platform's trusted header when on Vercel instead of the free-form first XFF entry. Needs your decision.

### CRM authorization and public endpoints

| Check | Result |
|---|---|
| `/crm/*` with no cookie | **PASS**, 307 to `/crm/login` (proxy) |
| `/crm/leads` with a garbage cookie | **PASS** (shell only, no data; see F5) |
| `/crm/leads/export` with no or bad cookie | **PASS**, redirect / 401 |
| `/api/cron/outbox`, `/api/cron/digest` without a secret | **PASS**, 401 for both |
| Cron endpoints with a valid `CRON_SECRET` | **NOT TESTED** (no secret configured; code reviewed: timing-safe, 16-char minimum) |
| Every server action calls `assertUser`; queries re-assert | **PASS by code reading and grep**. Not a path-by-path proof. |
| MEMBER vs ADMIN permission boundaries in the browser | **NOT TESTED** (only an ADMIN test account exists). The integration tests (`tests/crm.test.ts`) passed. |
| Session cookie flags | **PASS by code**: HttpOnly, SameSite=Lax, `__Host-` in production, DB-stored hashed token. Not inspected in a live production cookie. |
| Security headers | **PASS**: CSP, HSTS, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy present, no `X-Powered-By`. CSP content has the F1 problem. |
| Inquiry endpoint abuse gates (size 413, honeypot, 422, origin 403) | **PASS** for origin and rate gates in this run; the rest covered by passing unit tests. |
| Real inquiry submit to a stored lead, then CRM view | **NOT TESTED** in this phase (I avoided creating leads). |

## 9. Portfolio and assets review

No client information, links or media were invented or changed. `src/content/projects.ts` and `docs/PORTFOLIO_INVENTORY.md` agree with each other: 19 client-work records, 0 concept, 0 capability.

**Source PDF:** `Downloads\Webly Tech Portfolio.pdf` exists but is image-only (no text layer), so I **could not independently verify its contents**; everything below comes from the project's own inventory. A second, different copy (`…_20260807_094528_0000.pdf`) also exists; the inventory says that one was used.

Outstanding corrections (need the owner):

1. Email domain `webly.in` vs website `weblytech.in`: confirm the monitored inbox. The site currently uses `contact@webly.in`.
2. Everyday Fitness, Fitfuel Fitness, The Vault: the PDF reuses the World of Wellness & Skin reel. No reel link is shown; correct links needed.
3. ALT.F Coworking: "Finance Software Development" conflicts with the reel link; held as an unpublished draft.
4. Missing industry: Bullzfy, Syncfit, Neem & Clay.
5. Handles read only from phone mock-ups, hidden until confirmed: Elementum Education, Syncfit, Neem & Clay, Cerise Clothing, Everyday Fitness, Fitfuel, The Vault.
6. Website URLs missing: Nourished with Ruchika Chawla, Syncfit.
7. Naming permission for listed companies (for example Omaxe). Template "Objective / Direction" lines to confirm.
8. Original media for every project and the per-item approval (no media is currently approved, so all covers are typographic). Any verified results (with source and period). Webly Tech's own Instagram profile. The W monogram as SVG.

Assets and licences:
- 11 GLBs are committed. The code comments say Poly Haven CC0, but `public/models/LICENSES.md` and `docs/3D_ASSET_MANIFEST.md` do not exist, so the licence trail is **undocumented**. Per-file source URL and licence need to be recorded.
- 17 prop slots are still procedural (`docs/STUDIO-ASSET-INVENTORY.md`). The sourcing decision (commission, licensed library, or CC0) is still open.

## 10. Remaining blockers

| Blocker | Type |
|---|---|
| F1 production CSP breaks GLBs | Needs approval to change `next.config.ts` |
| No git repository or remote | Owner decision (new repo vs another source) |
| Production PostgreSQL, real admin, `CRON_SECRET` | BLOCKED, external service |
| Resend domain, API key, sender and inbox; no real email has ever been sent | BLOCKED, external service and your approval |
| Email domain question (`webly.in` / `weblytech.in`) and domain plus `NEXT_PUBLIC_SITE_URL` | NEEDS MANUAL INPUT |
| Shared rate limiting and email-abuse protection (§8) | Needs design decision |
| Portfolio corrections and media (§9) | NEEDS MANUAL INPUT |
| Model licence records; 3D asset sourcing decision | NEEDS MANUAL INPUT |
| Legal review and `site.legal` for the privacy notice | NEEDS MANUAL INPUT |
| Real-device performance (headed Chrome on target laptops and phones), Lighthouse | NOT TESTED |
| Phone CRM layout, MEMBER role in browser, inquiry-to-lead end to end, sound | NOT TESTED |

## 11. Local state to know about

- `.env.local` contains only the local PGlite URL. `.pglite/` holds the seeded local database. Both are git-ignored and safe to delete later; I did not delete anything.
- The test admin `phase0-test@example.invalid` exists in that local database only. Its random password is in my scratch folder, not in this report.
- The Playwright tooling is in a scratch folder outside the project; the project's `package.json` and lockfile are unchanged.

Stopping here as instructed. No fixes, redesign or CRM integration have been started.
