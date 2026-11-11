# Phase 0.1 remediation report

Date: 2026-11-09 · Chrome with the real GPU (Intel UHD, Direct3D11) · Local PGlite database only · Local mock of the Resend API only (no real email, no production credentials, nothing deployed or pushed).

Status legend: **PASS** verified by running it · **FAIL** run and found broken · **NOT TESTED** · **PARTIAL** · **RISK** known remaining risk.

## 1. Summary

| Item | Result |
|---|---|
| A. CSP fix, all GLBs, fallbacks | **PASS**. 12/12 models and all textures load in the production build with zero CSP errors; fallbacks verified by blocking every model. |
| B. Git | **PASS**. Backup made, `.gitignore` reviewed, repo initialised, two local commits, no remote, no secrets or local data included. |
| C. Security | **PASS (locally)**. Trusted IP source, shared database rate limiter, recipient/abuse gates, daily caps. One race found and fixed during verification. Vercel-specific header behaviour is **not verified** here. |
| D. Interaction and performance | **PARTIAL**. Headline overlap and Growth-panel overlap fixed; all mouse and touch transitions pass. Frame rate improved at the page level; GPU-bound render speed on integrated graphics improves modestly (see §6). |
| E. Outstanding verification | **PASS** for inquiry-to-lead, ADMIN/MEMBER, CRM CRUD, cron, sound signal and reduced motion. CRM mobile has usability findings (§7). |
| `npm run check` | **PASS**: typecheck, lint, 89 tests (was 75), production build. |

## 2. A. CSP and models

**Change (`next.config.ts`, two edits only):**
- `script-src 'self' 'unsafe-inline'` to `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'`
- `connect-src 'self'` to `connect-src 'self' blob:` (upload hosts still appended as before)

No `unsafe-eval`, no other directive touched. Verified header on the running production server.

**Browser verification (production build, desktop, visited all three departments):**

| Check | Result |
|---|---|
| GLB requests | **PASS**: 12 distinct files, all HTTP 200 (there are 12 GLBs, not 11 as I wrote earlier; the Phase 0 report miscounted). |
| Textures / HDRI | **PASS**: 6 PBR `.webp` + the studio HDR, all 200. |
| Failed requests | **PASS**: none. |
| Console | **PASS**: 0 CSP violations, 0 model-load failures. Two benign warnings remain: `THREE.Clock` deprecation and a Windows shader precision note. |
| Visual | `glb-overview.png`: plants now render with textured terracotta pots, shelving, cabinets and pendants visible. |

**Fallbacks (`assets/prop-fallbacks.tsx`, `SwappableModel.tsx`):** every set-dressing prop (10 slots: cabinet, shelving, desk lamp, stationery, notepads, both vases, lounge chair, lounge table, desk plant, pendant) now has a minimal procedural stand-in. They render only when a model actually fails, not while it streams and not when the quality tier skips it (so the balanced tier looks exactly as before). Verified by aborting every `/models/**` request: all 12 slots logged the expected warning, the scene stayed intact (`glb-fallback-engineering.png`, `glb-fallback-content.png`). The stand-ins are deliberately plain, not a visual match for the models.

## 3. B. Git

- **Backup:** `C:\Users\vaibh\Desktop\webly-main-backup-20261109-1704.tar.gz` (33 MB, excludes `node_modules` and `.next`). **Note:** it was taken after the CSP/fallback edits, so it is not a pre-change copy. The true pre-change snapshot is `Downloads\webly-main (1).zip`. The backup also contains `.env.local` and `.pglite/` (local-only values); delete it when you no longer need it.
- **`.gitignore`:** already excluded `.env*` (except `.env.example`), `node_modules`, `.next`, `.pglite`, `src/generated`, logs, `tsbuildinfo`. I added the two screenshot folders (they are about 25 MB of binaries).
- **Review before committing:** 218 files; no `.env.local`, database files, dependencies or build output; secret scan hit only a documented AWS example key and fake strings in tests, plus the public local-dev placeholder database URL. One mistake caught and corrected: screenshots were briefly staged, so I amended the unpushed commit to remove them.
- **Commits:** `a17036b` "Initial commit" and `2c05e18` "Phase 0.1 ...". The first commit already contains the CSP/fallback change (I could not separate it cleanly, see the backup note). No remote configured; nothing pushed. CRLF warnings appear on Windows; add a `.gitattributes` if you want normalised line endings (not done).

## 4. C. Security

### Problems and fixes

| Problem | Fix |
|---|---|
| Spoofable `X-Forwarded-For` (leftmost entry) | `src/lib/server/client-ip.ts`. On Vercel: `x-vercel-forwarded-for` (fallback `x-real-ip`). Self-hosted: `TRUST_PROXY_HOPS=N` reads the Nth entry from the right. Otherwise one shared `"unknown"` bucket. IPv6 keyed by /64. Used by the inquiry route and CRM login. |
| Per-instance in-memory limiter | `sharedRateLimit()` in `rate-limit.ts`: one atomic PostgreSQL upsert (`RateLimit` table, database clock). Additive migration `20261109000000_rate_limit`, applied to the local database only. The memory limiter stays as a cheap first gate before validation. Falls back to memory without a database or on database error (logged once). |
| Arbitrary-recipient email relay | Prospect confirmation is skipped (lead still stored, team still notified) for malformed, reserved (`.invalid`, `example.com` ...) and disposable domains, and for domains with no MX/address record (fails open on DNS errors). One confirmation per address per rolling 24 h; `INQUIRY_CONFIRMATION_DAILY_CAP` (default 60) and `INQUIRY_NOTIFICATION_DAILY_CAP` (default 200). Enforced on first send, cron retry and manual "Retry", so a retry cannot bypass them. Reason is shown in CRM, lead, Notifications. |

New limits on **stored** inquiries (post-validation, shared): 5 per 10 min and 25 per day per client, 3 per hour per email.

### Verification (local servers)

| Test | Result |
|---|---|
| Rotating leftmost `X-Forwarded-For`, 9 invalid requests, in all three modes (no trusted proxy / `TRUST_PROXY_HOPS=1` / `VERCEL=1`) | **PASS**: `400 400 400 400 400 429 429 429 429` each. (Before: 10 of 10 got through.) |
| `TRUST_PROXY_HOPS=1`: same real IP with different spoofed left entries | **PASS**: limited after 5. Seven different real IPs: not limited. |
| Valid inquiries from one real client, spoof rotating, x8 | **PASS**: `200 x5` then `429 x3` (stored inquiries capped by the shared limiter). |
| Same real client on a **different server instance** | **PASS**: immediately `429` (state is in PostgreSQL, not memory). |
| Same email x5 from distinct IPs | **PASS**: `200 200 200 429 429`. |
| Mock-mail scenario (local mock Resend on loopback): gmail address, disposable, nonexistent domain, `example.org`, repeat of the gmail address | **PASS**: team notified for every inquiry; confirmation delivered only to the gmail address, **once**. Disposable, no-MX and reserved recipients got none. |
| Race: two concurrent confirmations to one address | **FAIL then fixed**. The first version checked before claiming the row, so both passed. Now the gate runs after the claim and counts in-flight older rows. Regression test added; re-verified live: exactly one sent. |
| Unit and integration tests | 14 new tests: client IP, IPv6, recipient assessment, MX handling, shared limiter across module instances, window reset, atomicity under concurrency (12 parallel calls, exactly 5 allowed), no-database fallback, relay gating, 24 h dedupe, daily cap and retry, concurrency race, route 429. |
| Cron endpoints | **PASS**: no header, wrong secret, secret without `Bearer`: `401`; `POST`: `405`; server with no `CRON_SECRET` and any Bearer: `401`; correct secret: `200` (outbox `{"ok":true,"checked":1,...}`; digest `503 email not configured` because email is not configured on that server). |

### Remaining security risks (honest list)

- **RISK (not verified):** I rely on Vercel overwriting/setting `x-vercel-forwarded-for` and `x-real-ip`. I could not test a Vercel deployment. Confirm in your Vercel project before launch; the code ignores `X-Forwarded-For` on Vercel.
- **RISK:** self-hosted without `TRUST_PROXY_HOPS`: all visitors share one bucket (5 per 10 min), which is safe but will lock out real users. Set it.
- **RISK:** the first-gate memory limiter counts malformed requests too (intended), but every instance has its own copy.
- **RISK:** a determined attacker with many real IPs and many real mailboxes can still create leads and trigger up to the daily caps. Turnstile or WAF rate limiting is the next layer (not added).
- **RISK:** the daily-cap count is read-then-send, so heavy concurrency can overshoot a cap slightly.
- **NOT TESTED:** a member invoking admin-only Server Actions by forging action IDs (permissions are enforced server-side by `assertUser` and the integration tests pass, but I did not forge a request). Database-down behaviour of the shared limiter (code path falls back to memory; only the no-database path is unit tested). Real DNS only for gmail and one nonexistent domain.

## 5. D. Interaction

| Check | Result |
|---|---|
| Headline captured pointer events over the Engineering/Content zones | **FIXED**. In full-3D mode only the CTA buttons capture pointers (`w-fit`); lite mode unchanged. Probe: `elementFromPoint` over the headline text now returns the canvas. CTAs still clickable. |
| Department panel covered the Growth zone, so a click on it hit the panel | **FIXED**. The Growth panel docks left (x=56); Engineering and Content panels are unchanged (right). |
| Mouse hover at the formerly blocked y=520 for all three departments | **PASS**: focus and lock in about 1.6 s each. |
| Mouse transitions between all three via the switcher (E to C to G to C to E) | **PASS**: each locked in about 1.6 s. |
| Click on each zone navigates to the right service page | **PASS** for all three (`/services/digital-engineering`, `/content-studio`, `/growth-lab`). |
| Touch (tablet 1024x768): tap zone to focus, second tap enters | **PASS** for all three zones. |
| Tapping a switcher item on touch | Navigates straight to that service page (it is a normal link). Documented behaviour, not a defect. |
| Reduced motion | **PASS**: no intro and no skip button, hover locks in about 0.26 s, rAF 130–165 fps, sound still works. |
| Sound (measured via Web Audio analyser, not by ear) | **PASS**: no AudioContext while muted; running after enabling; output peaks about 0.05–0.07 on focus cues; 0 after muting; same in reduced motion. I cannot attest to how it sounds. |
| Direct canvas hover from one *focused* department to another | Unchanged by design: the camera is centred on the focused department, so reach the next one via the switcher, Overview, or leave the canvas edge. |

## 6. D. Performance

**Diagnosis (dev build with frame counters, same GPU):**
- The scene rests at 0 renders after the 20 s engagement window, as documented. The earlier "13 fps at rest" was the engaged state.
- On this laptop the scene was already running on the **balanced** tier (483 draw calls, about 142k triangles at overview).
- `renderer.render()` costs only about 2 ms of CPU per frame, so it is GPU-bound. Halving the pixel ratio took one run from about 28 to about 43 fps; removing the 13 per-pixel lights roughly doubled it; run-to-run noise is about ±25%, so I did not micro-tune further.

**Changes (no look removed on capable hardware):**
1. **Ambient render cap, 30 fps**, while only ambient content is alive; camera moves and pointer input stay uncapped.
2. **New adaptive `lite` tier**: pixel ratio 0.65 and no fill point lights. It only engages when balanced still measures under 30 fps on two consecutive windows. The monitor now samples only uncapped frames so the new cap cannot trigger a false step-down.
3. Software renderers start on `lite`.

**Result (final production build, this machine):**

| Measure | Before | After |
|---|---|---|
| Page animation-loop fps just after the intro | about 9–14 | about 53 |
| During hover engagement | about 13 | about 90 |
| After 24 s without input | resting | resting (165) |

**Honest limits:** these are main-thread/page-loop numbers and a dev-build render counter on one integrated GPU in headless Chrome. The actual scene render speed on integrated graphics is still about 22–30 fps. The `lite` tier gave only a small gain in the one forced test (about 23 to 25 fps ambient). Real gains on low-end laptops would need fewer lights and fewer draw calls (baked lighting, merged geometry), which needs asset work I was not asked to do. No Lighthouse or phone testing was done.

## 7. E. CRM verification

Run against the production build with a local database and the local mock Resend. 26 of 26 browser checks passed (`crm.mjs`).

| Area | Result |
|---|---|
| Public inquiry to CRM lead | **PASS**: leads appear in the list with attribution, summary and notification log. Repeat inquiries merge into one lead. |
| Notification log in CRM | **PASS**: SENT for the team email and the gmail confirmation; SKIPPED with the reason for disposable, no-MX and reserved recipients and for the repeat address. |
| Search/filter, lead detail | **PASS** |
| ADMIN: stage change, timeline note, follow-up, proposal, edit contact details (all persist after reload) | **PASS** |
| Follow-ups page, proposals page, dashboard, pipeline board | **PASS** |
| ADMIN: CSV export | **PASS** (200, `text/csv`, 15 rows); audit log records `lead.export` |
| ADMIN: create MEMBER user (temporary password shown once), create portfolio draft, see Publish | **PASS** |
| MEMBER: sign in, view leads, add timeline note | **PASS** |
| MEMBER: no "Export CSV" button; `/crm/leads/export` returns 401/403 with no CSV | **PASS** |
| MEMBER: no "Delete lead permanently"; settings shows only "Your account" (no Users, Integrations, Audit, notification settings) | **PASS** |
| MEMBER: can create a portfolio **draft**; no Publish control (buttons: Save project, Add media, Create project) | **PASS** |
| Audit log | **PASS**: logins, user create, portfolio create, lead update and export are recorded. |

**CRM on mobile (390x844, touch, 8 pages):** no horizontal page overflow on any page and the navigation is reachable. Findings, **not fixed** (no redesign was authorised):
- Leads and proposals tables clip on the right (columns beyond "Stage" need an inner horizontal scroll that is not obvious).
- The pipeline board shows about one column at a time.
- The top nav shows four items before it runs off-screen.
- Many interactive elements are under 32 px tall (dashboard 20, leads 18, board 28, portfolio 75 including the reorder arrows). Text links account for many, but the portfolio controls are genuinely small for touch.

## 8. Test data left in the local database

About 20 test leads (names starting `Phase01 Test` / `P01 Mail`), the local test admin `phase0-test@example.invalid`, two test members (`Phase01 Member`, `Phase01 Member2`), three `phase01-*` portfolio drafts, proposals/follow-ups on one lead, and rate-limit rows. All are local, in `.pglite/` (git-ignored). Random passwords were never written to this report. Nothing was deleted.

## 9. Files changed

`next.config.ts`, `src/components/studio/scene/assets/{SwappableModel.tsx, prop-fallbacks.tsx (new)}`, `src/lib/server/{client-ip.ts (new), rate-limit.ts}`, `src/lib/server/email/{recipient.ts (new), outbox.ts}`, `src/app/api/inquiry/route.ts`, `src/app/crm/actions/auth.ts`, `prisma/{schema.prisma, migrations/20261109000000_rate_limit}`, `src/components/studio/{StudioHero.tsx, overlay/DepartmentPanel.tsx}`, `src/components/studio/scene/{RenderScheduler, StudioCanvas, LightingController, scene-context}.tsx`, `tests/{abuse.test.ts (new), crm.test.ts, server.test.ts}`, `.env.example`, `docs/ENVIRONMENT_SETUP.md`, `.gitignore`.

New environment variables (all optional): `TRUST_PROXY_HOPS`, `INQUIRY_CONFIRMATION_DAILY_CAP`, `INQUIRY_NOTIFICATION_DAILY_CAP`, `INQUIRY_EMAIL_MX_CHECK`. Production deploy note: run the new migration (`npm run db:migrate`) before the new code serves traffic.

## 10. Screenshots

`docs/phase0-1-screenshots/` (git-ignored, local): `glb-overview.png`, `glb-fallback-engineering.png`, `glb-fallback-content.png`, `growth-panel-left.png`, `transition-switcher-final.png`, `touch-tablet-content.png`, `final-reduced-motion.png`, `crm-lead-detail-notifications.png`, `crm-lead-after-edits.png`, `crm-pipeline-board.png`, `crm-settings-admin.png`, `crm-settings-member.png`, `crm-portfolio-member.png`, and `crm-mobile-{dashboard,leads,lead-detail,board,tasks,proposals,portfolio,settings}.png`. The Phase 0 captures remain in `docs/phase0-screenshots/`.

## 11. Remaining blockers and next decisions

| Item | Type |
|---|---|
| Confirm `x-vercel-forwarded-for` on a real Vercel deployment; run the migration there | Needs your deployment |
| Turnstile or WAF rate limiting (next abuse layer) | Your decision |
| Real Resend domain, key, sender and inbox; first live email test | BLOCKED, external service |
| Integrated-GPU frame rate: baked lighting and merged geometry; real-device and Lighthouse testing | Needs asset work / hardware |
| CRM mobile polish (table scroll affordance, tap-target sizes, nav overflow) | Your decision |
| Model licence records, the portfolio corrections and media, legal review (unchanged from Phase 0) | NEEDS MANUAL INPUT |
| Remote repository (none configured) | Your decision |

Stopping here, as instructed. I have not started Meta Ads CRM work, any redesign, any deployment or any push.
