# Webly Tech: combined website and Agency CRM execution roadmap

Status: **Owner decisions OC-1 to OC-4 recorded (section 0). Workstream A stage W1 is ACCEPTED (2026-11-10). CR-1 is resolved. W2 planning and CRM Phase 0 preparation are done as documents only (section 12.3); no implementation, deployment, provisioning or CRM milestone has started.** Every milestone still requires explicit owner approval before it begins.
Date: 2026-11-09, updated 2026-11-10 · Repository: `C:\Users\vaibh\Desktop\webly-main`, commit `2c05e18` · Governing CRM plan: `docs/COMPLETE_AGENCY_CRM_IMPLEMENTATION_PLAN.md` **Revision 3.1a** (Revision 3.1 plus a documentation-only U5/U9 wording correction; this document does **not** replace or rewrite it).

**Confirmed launch strategy:** the public website, the internal Agency CRM and the client portal launch **together**. Website and CRM work progress in parallel, **one approved milestone at a time**, with a stop for review and explicit approval after every milestone. **No production launch until every combined launch gate in section 8 passes.**

## 0. Owner decisions recorded at the roadmap review (2026-11-09)

The owner reviewed the first version of this roadmap and decided the four open clarifications. They are **decisions, not open questions**.

| ID | Decision | Status |
|---|---|---|
| **OC-1** | CRM milestone 1.7 may be a **restricted internal production pilot** for authorized Webly Tech staff only. No client invitations, no public announcement, no public indexing. Admin MFA, recovery, backup, monitoring and rollback conditions must pass first (0.1). | **OWNER DECISION: approved** |
| **OC-2** | A **private, password-protected staging preview** of the website is permitted. It must stay `noindex`, be separate from production data and credentials, and expose no confidential client information (0.2). | **OWNER DECISION: approved** |
| **OC-3** | **Claude Code implements and reports. ChatGPT provides technical review and recommendations. The owner retains final approval authority for every milestone.** The accountant, the legal adviser and the independent security reviewer approve their respective professional areas (0.3). | **OWNER DECISION** |
| **OC-4** | The **external security review must cover** the public website, CRM, client portal, authentication, authorization, tenant isolation, file handling, integrations, worker and production infrastructure, with **early planning** and a **final assessment of the release candidate** (0.4). | **OWNER DECISION: approved** |

### 0.1 Restricted internal production pilot (CRM milestone 1.7)

**Owner-approved restrictions (apply for the whole pilot):**
1. Access for **authorized Webly Tech staff only** (a named list).
2. **No client invitations**: no real client user accounts and no client sign-in to the portal.
3. **No public announcement.**
4. **No public indexing**: the public site stays `noindex, nofollow`, the sitemap stays empty, and `robots.txt` stays open (it does not block the site, so search engines can read the noindex tag; only `/api/` is excluded). Indexing is switched on only by `SITE_INDEXING=enabled`.

**Owner-approved entry conditions (all must pass before pilot access is granted).** The measurable form below is derived from the plan's existing gates and is the proposed way to evidence each condition:

| ID | Condition | Measurable form | Plan reference |
|---|---|---|---|
| PG-1 | **Admin MFA** | Super Admin MFA enforced since milestone 1.1; Agency Admin MFA enforcement switched on and **every active Agency Admin enrolled**; a session without MFA cannot reach admin functions (test). | Plan 15B.8, 1.7 |
| PG-2 | **Recovery** | Break-glass procedure for a locked-out Super Admin written and agreed (U6); second Super Admin decision recorded; recovery codes held offline; **one recovery drill completed** (a locked-out admin restored through the procedure). | U6, plan 15B.8 |
| PG-3 | **Backup** | Production PostgreSQL has automated backups and point-in-time recovery enabled (U5) and **one restore to a scratch database completed with the integrity tests passing**. | U5, plan 15B.7 |
| PG-4 | **Monitoring** | Worker heartbeat, queue-lag and dead-job alerts configured to **named recipients** (U1), and a **test alert received through the queue-independent path**. | U1, plan 3A.5 |
| PG-5 | **Rollback** | Application rollback and the permission-engine feature-flag rollback **rehearsed on the production environment**; the data-restore procedure documented (7.3). | Plan 15B.7 |
| PG-6 | **Regression and isolation** | Shadow-mode permission disagreements zero; existing CRM features regression-free; the isolation tests defined for 1.1 pass. | Plan 1.7 |
| PG-7 | **Production infrastructure resolved** | **U5 (managed PostgreSQL) and U9 (hosting) decided and provisioned before 1.7 starts.** | Plan 1.7 |
| PG-8 | **Access limited** | Only the named staff accounts exist; client-audience sign-in disabled and verified by a test. | OC-1 |
| PG-9 | **Not public** | `noindex, nofollow` meta, `robots.txt` open but with no sitemap or host, empty sitemap, no public links to the CRM verified on the live host. | OC-1 |

### 0.2 Private staging preview of the website (OC-2)

**Owner-approved restrictions:**
1. **Private and password-protected**: no content is served before the password is accepted.
2. **`noindex`**, with the same `robots` and header behaviour as today; never submitted to search engines.
3. **Separate from production data and credentials**: its own environment variables; no production database, no production email key, no production storage keys.
4. **No confidential client information is exposed.**

**Measurable form (proposed):**

| ID | Check |
|---|---|
| PV-1 | Every route, including static assets, returns an authentication challenge until the password is accepted. |
| PV-2 | `noindex, nofollow` in the meta robots tag **and** the response header; `robots.txt` does not block the site and lists no sitemap; sitemap empty. |
| PV-3 | The preview uses its own environment: no production `DATABASE_URL`, no production `RESEND_API_KEY`, no production storage keys (reviewed against the host's configuration). |
| PV-4 | The inquiry form runs in demo mode or against a test-only inbox; no real prospect data is accepted or stored. |
| PV-5 | `/crm` and any portal route are not reachable on the preview (blocked or behind the same password). |
| PV-6 | **Content review by the owner before the first share:** portfolio entries, names and any CRM-derived content contain only what the owner has confirmed may be seen; media is shown only when marked approved. |
| PV-7 | Access list recorded (who has the password, when it was issued, when it expires); the password is rotated when the list changes. |

The preview needs a **non-production hosting target**, which is part of decision **U9** (5.1). The password mechanism (host-provided or application-level) is selected and verified in **W2**; no mechanism is chosen here.

### 0.3 Approval authority (OC-3)

- **Claude Code** implements one approved milestone at a time and reports (section 9).
- **ChatGPT** provides technical review and recommendations. This is **advisory**: it has no approval authority and its recommendations do not change scope unless the owner approves the change.
- **The owner** holds **final approval authority for every milestone and for the launch decision**.
- **Professional areas** are approved by the relevant professional and recorded as that professional's decision: the **accountant** (tax configuration, numbering and invoicing: U3), the **legal adviser** (retention, client terms, consent wording, privacy notice: U4, WI-6), and the **independent security reviewer** (the review in 0.4). The owner's approval does not substitute for these attestations.

### 0.4 External security review (OC-4)

**Scope:** public website, CRM, client portal, authentication, authorization, tenant isolation, file handling, integrations, worker, and production infrastructure.

**Timing:**
- **RC-0, early planning (Phase 0, starting now):** the owner engages an independent reviewer (WI-11); scope, rules of engagement, environments and test accounts, and the reporting format are agreed; the reviewer receives the architecture, the threat-relevant sections of the CRM plan (15B, section 5) and the tenant test catalogue T1-T12 so findings can shape the design before it is built.
- **RC-1, final assessment of the release candidate (L3 dress rehearsal):** the reviewer assesses the **release candidate** in the production-equivalent environment across the full scope above. Findings are fixed and re-tested; the assessment must be **closed before the go/no-go (L4)**.

**CR-1: RESOLVED by the owner (2026-11-10).** The external security review runs in four stages:
1. **Phase 0:** identify and **engage** the independent security reviewer and **agree the scope**.
2. **Development:** targeted security reviews of the high-risk pieces as they are built (proposed set T-A to T-G in `docs/SECURITY_REVIEW_REQUIREMENTS.md`).
3. **Pre-launch:** the **final assessment** of the **combined release candidate** (RC-1, dress rehearsal L3).
4. **Before launch:** resolve all **critical and high** findings, **retest**, and obtain **written sign-off** from the reviewer.

The final review covers the public website, CRM, client portal, authentication, tenant isolation, files, integrations, worker and production infrastructure (OC-4 scope). Requirements for the reviewer, the rules of engagement, the finding and sign-off rules, and the pre-engagement checklist are prepared in **`docs/SECURITY_REVIEW_REQUIREMENTS.md`**. **Effect on the plan:** CRM plan Revision 3.1a (18.1 milestone 1.8 and 20.4 Phase 1 acceptance) still says "external tenant-isolation review closed"; the owner's decision makes the final assessment a launch gate (LG-C14) that closes before any client invitation. The plan text has **not** been changed because that edit was not authorized; proposed wording is in section 9 of the requirements document and awaits the owner's approval. Until then the plan's text stays authoritative for milestone acceptance, and this roadmap's gates govern launch.

---

## How to read this document

- **Verified** means I observed it in the repository or by running something in this audit. Earlier completion reports (`docs/PROGRESS.md`, `PRODUCTION-READINESS.md`, the Phase 0 and 0.1 reports) were treated as *leads, not proof*: where an item rests only on them, it is marked PARTIAL or NEEDS VERIFICATION.
- **Status vocabulary** (website audit): DONE (verified in current code and tested), PARTIAL, NOT DONE, BLOCKED (waiting on an external decision or provider), NEEDS VERIFICATION (cannot be confirmed from local inspection).
- **Third-party API behaviour** (Meta, Google, other platforms) is **VERIFY** until confirmed through official documentation and real test-account runs. Nothing here assumes an integration works.
- **Estimates** are planning ranges, not commitments (section 10).
- Where this document needs the owner, it says so; no provider, credential, legal policy, tax setting or account approval is assumed.

---

## 1. Verified baseline

| Item | Result |
|---|---|
| Project directory | `C:\Users\vaibh\Desktop\webly-main` (Next.js 16.4.3, React 19.3, Prisma 7.10.1, npm + lockfile, Node 22) |
| Git | Local repository on `main`, **2 commits** (`a17036b`, `2c05e18`), **no remote**. Working tree: 2 untracked documents (`docs/COMPLETE_AGENCY_CRM_IMPLEMENTATION_PLAN.md`, `docs/PHASE_0_1_REMEDIATION_REPORT.md`); this roadmap will be a third. No tracked file is modified. |
| CRM plan revision | **3.1 confirmed** (header line 3), 1,201 lines; the project copy and the Desktop copy are byte-identical (same SHA-256). |
| `npm run check` today | **Exit 0**: typecheck, lint (no output), **89 tests in 8 files pass**, production build succeeds (50 static pages). |
| Size | About 17,900 lines of application TypeScript (excluding generated code), 1,157 lines of tests, 15 Prisma models, 2 migrations. |
| Live checks in this audit | Production server run locally without a database: 33 route loads across 3 viewports, headers, robots/sitemap, accessibility structure, reduced motion, WebGL-off fallback, phone/tablet modes, contact validation, interactive 3D hover/click, throttled performance, `npm audit --omit=dev` (0). The CRM browser flows were **not** re-run (they write to the local database); CRM status relies on today's integration tests plus earlier reports, and says so. |
| Not available | Lighthouse, field data, real devices, any external account, any live email, a production host. |

---

## 2. Website completion audit

Audited against 58 criteria. **Updated 2026-11-10 after W1 closure** (after W1 proper on 2026-11-09: 35 DONE, 60% verified-complete; the figures before W1 were 27 DONE, 13 PARTIAL, 4 NOT DONE, 9 BLOCKED, 5 NEEDS VERIFICATION: 47% verified-complete, 58% weighted). Methodology: each criterion is DONE only if it is covered by an automated test in the repository **or** was freshly verified in this audit.

### 2.1 Result

| Measure | Value |
|---|---|
| Criteria | 58 |
| DONE | 36 |
| PARTIAL | 6 |
| NOT DONE | 2 |
| BLOCKED (external dependency) | 10 |
| NEEDS VERIFICATION | 4 |
| **Verified-complete (DONE / total)** | **62%** |
| Weighted (DONE + half of PARTIAL) | 67% |

**Reading the number honestly:** it counts *criteria*, not effort. Pages and security plumbing are mostly done; the missing percentage is concentrated in **production infrastructure, content approvals, legal inputs and verification of things that cannot be checked locally**. A rendering website with 0 production infrastructure is not launch-ready.

| Category | Criteria | DONE | PARTIAL | NOT DONE | BLOCKED | NEEDS VERIF. | DONE % |
|---|---|---|---|---|---|---|---|
| Pages and content | 12 | 10 | 1 | 0 | 1 | 0 | 83% |
| 3D studio and interaction | 12 | 9 | 0 | 0 | 1 | 2 | 75% |
| Performance | 4 | 2 | 1 | 0 | 0 | 1 | 50% |
| Accessibility | 4 | 3 | 0 | 0 | 0 | 1 | 75% |
| SEO | 5 | 2 | 2 | 0 | 1 | 0 | 40% |
| Forms and email | 5 | 4 | 0 | 0 | 1 | 0 | 80% |
| Security | 5 | 5 | 0 | 0 | 0 | 0 | 100% |
| Production readiness | 11 | 1 | 2 | 2 | 6 | 0 | 9% |

### 2.2 Criterion-level audit

| ID | Criterion | Status | Evidence |
|---|---|---|---|
| P1 | Homepage renders on desktop, tablet and mobile with no horizontal overflow and no console errors | **DONE** | Fresh browser smoke, 3 viewports. Only two benign library warnings on desktop/tablet (THREE.Clock deprecation, shader precision note). `src/app/(site)/page.tsx` |
| P2 | Digital Engineering page renders cleanly at all viewports | **DONE** | Fresh smoke, 3 viewports, 0 errors. `src/app/(site)/services/digital-engineering/page.tsx` |
| P3 | Content Studio page renders cleanly at all viewports | **DONE** | Fresh smoke, 3 viewports, 0 errors. `.../services/content-studio/page.tsx` |
| P4 | Growth Lab page renders cleanly at all viewports | **DONE** | Fresh smoke, 3 viewports, 0 errors. `.../services/growth-lab/page.tsx` |
| P5 | Service-page interactive demos behave correctly (editor, timeline, calculators, pipelines) | **DONE** | Interactive demos covered by `tests/e2e/demos.e2e.mjs` (20 tests at desktop and 390 px: stage tabs, previews, toggles, filters), all passing. |
| P6 | Portfolio list and project pages render (19 PDF-derived records; the held record is hidden) | **DONE** | Smoke on `/work` and a project page; `tests/portfolio.test.ts` (9); held record returns a not-found page; build prerenders all slugs. |
| P7 | Portfolio content complete and approved (media, reel links, industries, handles, website URLs, naming permission) | **BLOCKED** | `approved: true` count in `src/content/projects.ts` is **0**; open corrections in `docs/PORTFOLIO_INVENTORY.md`. Needs the owner's originals and approvals (WI-3, WI-4). |
| P8 | About page | **DONE** | Smoke, 3 viewports. `src/app/(site)/about/page.tsx` |
| P9 | Contact page and project configurator render, validate and move focus to the first error | **DONE** | Smoke plus a fresh validation probe (error text linked by `aria-describedby`, focus moved to the first invalid field); `tests/inquiry.test.ts` (13). |
| P10 | Privacy notice complete | **PARTIAL** | Implemented, but a draft with visible "to be confirmed" placeholders; `site.legal` is unset (`src/content/site.ts`). Needs legal review (WI-6). |
| P11 | 404 and error boundaries | **DONE** | Public-site boundary exercised in a real browser (`tests/e2e/errors.e2e.mjs`, 6 tests at 1440 and 390 px): a real React effect throws inside `app/(site)/error.tsx`; the recovery screen shows, header and footer survive, no error text or secret reaches the page, **Try again** recovers, **Back to the studio** leaves the error state. The CRM boundary and `global-error.tsx` are covered at render level only (`tests/error-boundaries.test.ts`). |
| P12 | Navigation (desktop header, mobile menu, footer) | **DONE** | `tests/e2e/navigation.e2e.mjs` (9 tests): desktop links and current-page marking, skip link, the modal mobile menu at 390 and 768 px (focus in, Tab contained, page inert, Escape restores focus), footer links. |
| I1 | 3D studio loads on a capable desktop (full mode) | **DONE** | Fresh smoke: `data-studio-mode=full`, one canvas, models and textures load, no CSP errors. |
| I2 | Hover focuses and locks all three departments; switcher transitions work | **DONE** | Fresh run: 3 of 3 departments at about 1.6 s each; five switcher transitions at about 1.6 s each. |
| I3 | Click on a department zone enters the correct service page | **DONE** | WF-1 fixed with hover intent (`studio-store.ts`), guarded by `tests/studio-store.test.ts` (8 unit tests) and a browser sweep test; the Growth sweep test **fails without the fix and passes with it** (mutation-checked). |
| I4 | Keyboard operation of the department switcher | **DONE** | Keyboard operation of the switcher (focus selects, ArrowRight moves, Escape returns to overview) covered by `tests/e2e/studio.e2e.mjs`. |
| I5 | Touch tap-to-focus and second-tap-to-enter (tablet) | **DONE** | Tablet 768 px: first tap focuses a department, second tap enters its page (`tests/e2e/studio.e2e.mjs`). |
| I6 | No-WebGL fallback (lightweight studio with working links) | **DONE** | Fresh: WebGL disabled gives `mode=lite`, no canvas, service links present. |
| I7 | Phone fallback (portrait and landscape) | **DONE** | Fresh: 390x844 and 844x390 give `mode=lite`, no canvas, 3 service links; tablet 768x1024 gives full 3D. |
| I8 | Reduced-motion behavior | **DONE** | Fresh: intro completes at once, no skip button, full mode. |
| I9 | Sound system | **NEEDS VERIFICATION** | Implemented (`src/lib/sound/controller.ts`); signal-level check in the Phase 0.1 report only; not re-run; audibility never verified by ear. |
| I10 | Studio models and textures load under the production CSP | **DONE** | No CSP errors in the fresh smoke; CSP carries `wasm-unsafe-eval` and `blob:` (commit `2c05e18`). |
| I11 | 3D asset licence and source records | **BLOCKED** | Licensing block **preserved by owner instruction** until all 12 models have documented sources and usage rights. Investigation 2026-11-10 (`docs/3D_ASSET_MANIFEST.md`): no licence metadata inside any GLB; all 12 names, the HDRI and the oak texture exist in the public Poly Haven catalogue, whose licence page states CC0 for all assets; triangle counts recorded; **but** there is no download record (a name match is probable, not proven) and the concrete floor texture's source is unidentified. Needs the owner's written confirmation (WI-8). |
| I12 | Frame rate on low-end and integrated GPUs and on real phones | **NEEDS VERIFICATION** | One integrated-GPU laptop, headless, in Phase 0.1 (about 22-30 fps scene rendering). No real-device testing. |
| F1 | Layout stability (CLS) | **DONE** | CLS 0.000 on 4 routes x 2 profiles (desktop unthrottled; mobile Slow 4G + 4x CPU). |
| F2 | Loading performance measured and within targets | **PARTIAL** | Lab LCP 0.14-0.24 s desktop and 1.3-1.8 s throttled mobile on 4 routes. **No Lighthouse run, no field data**, and no budget defined. |
| F3 | Main-thread blocking | **DONE** | WF-2 fixed (asynchronous, tier-aware shader warm-up). Lab, one integrated-GPU laptop: cold first-visit blocking 27.5 s to 1.5 s, longest task 7.9 s to 0.7 s; guarded by a test (limit 3 s). Field and real-device data are still missing (F4). |
| F4 | Field and real-device performance data | **NEEDS VERIFICATION** | Cannot be confirmed locally. |
| A1 | Skip link and visible keyboard focus | **DONE** | Fresh: first Tab lands on "Skip to content" with a 2 px outline. |
| A2 | Semantic structure (one h1, no heading skips, image alt, accessible names) | **DONE** | Fresh, 33 page loads: 0 heading skips, 0 images without alt, 0 unnamed controls; one h1 on every page. |
| A3 | Interactive target size | **DONE** | `tests/e2e/targets.e2e.mjs` (27 tests): every control at least 24 px on desktop and 44 px at 768 and 390 px; one documented exception (the configurator's eight progress segments are 34 px wide, 24 px minimum). |
| A4 | Screen-reader, colour-contrast and full WCAG review | **NEEDS VERIFICATION** | No audit exists in the repository or documents. |
| S1 | Unique title, description, canonical and Open Graph per page | **DONE** | Fresh smoke on 9 page types; `tests/seo.test.ts` (6); `pageMetadata()` used by all public pages. |
| S2 | Sitemap and robots generation | **DONE** | `src/app/sitemap.ts`, `robots.ts`; `tests/seo.test.ts`. Without a site URL they correctly serve `Disallow: /` and an empty sitemap. |
| S3 | Production canonical domain and indexing enabled | **BLOCKED** | Needs the domain and `NEXT_PUBLIC_SITE_URL` (U9, WI-1). Every page is currently `noindex, nofollow` by design. |
| S4 | Structured data | **PARTIAL** | JSON-LD present in one file only; coverage and validity not audited. |
| S5 | Social share images | **PARTIAL** | `opengraph-image.tsx` for the site and the three service pages; none for work, project, about, contact. |
| E1 | Server-side validation and abuse protection (size, origin, honeypot, timing, shared rate limits, recipient gates and caps) | **DONE** | `tests/inquiry.test.ts`, `server.test.ts`, `abuse.test.ts` (13 + 20 + 22 tests), all passing today. |
| E2 | Inquiry stored as a lead in the CRM database | **DONE** | `tests/crm.test.ts` integration tests on real migrations (PGlite); needs a production database to run live (U5). |
| E3 | Email notification and prospect confirmation implemented (outbox, retries, gates) | **DONE** | `src/lib/server/email/*`; covered by tests against a mock provider. |
| E4 | Live email delivery verified with the real provider and domain | **BLOCKED** | No Resend sender domain, API key or notification inbox configured; **no real email has ever been sent**. Also the `webly.in` vs `weblytech.in` inbox question (WI-2). |
| E5 | Analytics and consent | **DONE** | `tests/analytics.test.ts` (6); `ConsentBanner`, consent enforced inside `track()`. Provider choice is optional and unset. |
| X1 | Security headers and CSP | **DONE** | Fresh `curl`: CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, no X-Powered-By. |
| X2 | CSP compatible with the 3D scene and forms | **DONE** | Fresh smoke: no CSP violations on any route. |
| X3 | Production dependencies free of known vulnerabilities | **DONE** | `npm audit --omit=dev` today: 0 vulnerabilities. (8 moderate advisories exist in dev-only tooling, per Phase 0.) |
| X4 | CRM entry gate and noindex | **DONE** | Fresh: `/crm` redirects (307) to `/crm/login`; CRM pages send `noindex, nofollow, nocache`. |
| X5 | No secrets committed | **DONE** | `git ls-files` shows 0 `.env`/`.env.local` files tracked; `.gitignore` covers them. |
| R1 | Production hosting and domain | **BLOCKED** | None provisioned; depends on U9 and the owner's domain (WI-1). |
| R2 | TLS and HSTS at the production edge | **BLOCKED** | Depends on R1. The HSTS header is already sent by the app. |
| R3 | Production environment configuration | **BLOCKED** | Depends on R1, U5, WI-1, WI-2. `.env.example` and `docs/DEPLOYMENT.md` exist. |
| R4 | Production database and migrations | **BLOCKED** | No managed PostgreSQL (U5). |
| R5 | Monitoring, uptime checks and alerting for the public site | **NOT DONE** | No code or documentation (the plan's alerting covers the CRM worker only). |
| R6 | Backups and a tested restore | **BLOCKED** | Checklist items only (`docs/ENVIRONMENT_SETUP.md`); depends on the database provider (U5). |
| R7 | Continuous integration | **PARTIAL** | `.github/workflows/ci.yml` prepared (installs the pinned Playwright Chromium for the optional `e2e` job), parses as YAML, but inert (no remote) and never run. The same browser steps were verified locally. |
| R8 | Remote source repository | **BLOCKED** | Git is local only (2 commits, no remote); needs the owner's repository (WI-9). |
| R9 | Scripted production smoke tests | **PARTIAL** | Committed read-only smoke suite (`npm run test:e2e:smoke`, 31 tests). `playwright-core` is now a pinned devDependency (1.56.1) and the suites pass from a clean `npm ci` checkout. Still never run against a deployed URL (production smoke is W3). |
| R10 | Rollback and incident procedure | **NOT DONE** | No rollback or incident documentation found in `docs/`. |
| R11 | Documentation accuracy | **DONE** | Corrected `docs/DEPLOYMENT.md`, `PROGRESS.md` and `README.md`; created `docs/3D_ASSET_MANIFEST.md` and `docs/PORTFOLIO-CHECKLIST.md`. (The planning documents remain untracked until commits are authorised.) |

### 2.3 Findings that are defects, not just gaps

| # | Finding | Evidence | Affects |
|---|---|---|---|
| WF-1 | **RESOLVED in W1.** *Growth zone click is path-dependent.* Moving the pointer to the Growth zone across other zones can focus another department first; that department's right-docked panel then covers the Growth zone, so the click lands on the panel. | 1 of 3 trials passed (Engineering and Content 3 of 3). | I3 |
| WF-2 | **RESOLVED in W1** (see section 12). *Desktop homepage start-up blocks the main thread* (about 5.4 s of long tasks in a headless run) while the 3D scene compiles and loads. | Fresh performance run. | F3 |
| WF-3 | **RESOLVED in W1** (documents corrected or created; the planning documents remain untracked). *Documentation drift:* `docs/DEPLOYMENT.md` says the app has no database; `PROGRESS.md` predates Phase 0; two referenced documents do not exist; the roadmap's own predecessor reports are untracked. | File inspection. | R11 |
| WF-4 | **Known quirk:** an unknown `/work/<slug>` streams a not-found page with status 200 on the first request, then 404. | Fresh `curl` on the held record; already listed in `PRODUCTION-READINESS.md`. | S1 |
| WF-5 | The CRM plan's section 16 environment table omits several variables that exist today in `.env.example` (`NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONES`, `NEXT_PUBLIC_ANALYTICS_PROVIDER`, `NEXT_PUBLIC_ANALYTICS_REQUIRE_CONSENT`, `DATABASE_POOL_MAX`, `SHADOW_DATABASE_URL`, `RESEND_API_BASE`, `INQUIRY_ALLOWED_ORIGINS`, `CRM_ADMIN_PASSWORD`, and the individual `STORAGE_*` names). **Not edited here** (the plan is not to be rewritten); to be corrected in the next plan revision. | Compared `.env.example` with plan section 16. | CRM plan |

### 2.4 Remaining website work (engineering, owner and external)

**Engineering (can start independently of the CRM):** WF-1; WF-2; A3 target-size audit and fixes; P5 automated tests for the interactive demos; P11 error-boundary checks; P12 navigation and mobile-menu tests; I4 and I5 verification (ideally as committed browser tests); S4 and S5 structured data and share images; R7 CI; R9 committed smoke suite; R11 documentation corrections; I11 licence records (needs the owner's source information).

**Needs the owner (WI list, section 5.2):** portfolio media and approvals, naming permission, legal entity and privacy review, domain and DNS, sending-domain and inbox decision, repository.

**Needs external providers or decisions (CRM register section 5.1 overlaps):** hosting (U9), database and backups (U5), monitoring and alerting destination (U1 for the worker, plus a public-site decision), email provider account and domain.

**Needs real devices or production:** I9 sound by ear, I12 frame rate on real hardware, F2 and F4 field performance, A4 assistive-technology review.

---

## 3. Existing CRM audit

### 3.1 What exists today (verified in code and by today's tests)

| Capability | Status | Evidence | Gap against the CRM plan |
|---|---|---|---|
| Authentication: database sessions, scrypt passwords, lockout, `__Host-` cookie, change password | DONE | `src/lib/server/auth/*`, `actions/auth.ts`; `tests/security.test.ts`, `crm.test.ts` | No audience, MFA, invitations, password reset, client accounts (Phase 1). |
| Roles: ADMIN and MEMBER, 11 coarse permissions, last-admin and self-deactivation guards | DONE (coarse) | `src/lib/server/auth/dal.ts`, `actions/settings.ts` | No capability engine, presets, overrides, scope (Phase 1). |
| Agency enquiry leads (the `Lead` model): pipeline, assignment, activity, contact edit, merge of repeat inquiries | DONE | `src/lib/server/leads.ts`, `crm/queries.ts`; `crm.test.ts` | No workspace, no opportunity or client conversion (Phase 2). |
| Follow-ups per lead and tasks list | DONE (lead-scoped) | `FollowUpTask`, `(app)/tasks` | Plan's shared `Task`, subtasks, comments and timeline are new (Phase 1). |
| Proposals (status tracking, auto-advance of lead stage) | DONE | `Proposal`, `(app)/proposals` | Quotations with line items, PDF, approval are Phase 6. |
| Audit log and `audit()` helper | DONE | `src/lib/server/audit.ts`, `AuditLog` | No tenant, request id, hashed IP (Phase 1). |
| CSV export (admin, audited, formula-injection safe) | DONE | `(app)/leads/export/route.ts`, `csv.ts` | Export framework, per-class capabilities, async exports are new (15A.3). |
| Email outbox, retries, idempotency, recipient gates, daily caps | DONE | `src/lib/server/email/*`; `abuse.test.ts` | Live delivery BLOCKED; HTML templates and preferences (Phase 2); worker migration (milestone 1.5). |
| Inquiry intake with abuse protection and shared rate limiting | DONE | `api/inquiry/route.ts`, `rate-limit.ts`, `client-ip.ts` | Default intake workspace (15B.1). |
| Portfolio CMS (publish, media with approval, results with verification, import) | DONE | `actions/portfolio.ts`, `(app)/portfolio` | Stays in scope as public-site content; becomes workspace-scoped. |
| Users and settings management, retry and run-outbox controls | DONE | `actions/settings.ts` | Invitations replace the temporary-password flow (Phase 1). |
| Cron routes (daily outbox and digest) | DONE | `api/cron/*`, `vercel.json` | Become manual trigger and watchdog; the worker takes over (1.5). |
| Presigned upload to S3-compatible storage (public portfolio images and videos only) | DONE (narrow) | `src/lib/server/storage.ts` | No private files, file records, access logs (Phase 3). |
| Database: 15 models, 2 migrations, PGlite dev database and test harness | DONE | `prisma/`, `tests/support/pg.ts` | About 70 models planned. |
| Browser-level CRM verification | NEEDS VERIFICATION | 26 browser checks in the Phase 0.1 report (not repeated here to avoid database writes) | Needs committed E2E tests (plan section 15.2). |

### 3.2 Phase 1 baseline (plan section 18.1): what exists against what is planned

| Phase 1 scope item | Status today |
|---|---|
| Agency workspace (tenant) | NOT DONE |
| Client organizations, profiles, contacts | NOT DONE |
| Service assignments / entitlements | NOT DONE |
| User invitations, password reset, account management | NOT DONE (temporary password flow only) |
| TOTP MFA (Super Admin from 1.1, Agency Admin before 1.7) | NOT DONE |
| Client memberships and client-portal authentication | NOT DONE |
| Role-based and custom permissions (capability engine, presets, overrides, scope) | PARTIAL (2 roles, 11 permissions) |
| Tenant isolation (composite FKs, repositories with tripwire, tests T1-T12) | NOT DONE |
| Secret-pattern detection and log redaction | NOT DONE |
| Tasks and activity history (shared, with comments and client visibility) | PARTIAL (lead-scoped follow-ups and lead activity) |
| Migration of existing Leads, users, settings, portfolio | NOT DONE (planned in 15B) |
| Worker v0 | NOT DONE (daily cron only) |
| Portal v0 | NOT DONE |
| Module registry | NOT DONE |

**Result: of 14 Phase 1 scope items, 0 are DONE, 2 are PARTIAL, 12 are NOT DONE.** Phases 2 to 10 are **not started** beyond what the table in 3.1 shows (the existing enquiry pipeline, proposals and follow-ups are the seed of Phase 2; the existing outbox is the seed of Phase 2 notifications and milestone 1.5).

### 3.3 Reusable functionality (carry forward, extend, do not rebuild)

Sessions and password hashing; lockout; the email outbox with its gates and caps; the shared PostgreSQL rate limiter and trusted-IP helper; `AuditLog`; presigned upload; the PGlite test harness; zod validation patterns and `ActionForm`; the portfolio CMS and public inquiry flow; CSV formula neutralisation. (CRM plan section 2.)

### 3.4 CRM findings to carry into the plan's milestones

| # | Finding | Where handled in the plan |
|---|---|---|
| CF-1 | `deleteLead` hard-deletes with `onDelete: Cascade` over submissions, activities, tasks, proposals and email logs. | 15A.2 (retention workflow), cascade review in 15B.1. |
| CF-2 | CRM tables clip and many touch targets are small on phones (Phase 0.1 report; **not re-verified here**). | Plan section 14 and acceptance 10 (mobile). |
| CF-3 | No browser E2E tests are committed (browser checks were ad hoc scripts outside the repository). | Plan 15.2 item 6; milestone 1.1 onward. |
| CF-4 | Plan section 16 omits existing environment variables. | See WF-5. |

---

## 4. Workstreams and milestones

Both workstreams run in parallel under one rule: **one approved milestone at a time** (section 9). With a single developer the streams interleave; they do not run simultaneously (see assumption A1).

### 4.1 Workstream A: public website (stages W1-W4)

W1 to W4 are the stage names you specified. Their scope below is derived from the audit and creates **no additional CRM milestones**.

| Stage | Scope (audit item IDs) | Exit criteria | Depends on |
|---|---|---|---|
| **W1. Website completion and mobile polish** | WF-1 (Growth zone reachability); WF-2 (desktop start-up main-thread cost); A3 (target sizes); P5, P11, P12 (tests for demos, error boundaries, navigation); I4, I5 (keyboard and touch verified, ideally as committed browser tests); S4, S5 (structured data, share images); R11 (documentation corrections); portfolio and legal content integration once inputs arrive (P7, P10). | Items marked DONE in 2.2 for the listed IDs; `npm run check` green; no regression of the DONE items; 3-viewport smoke clean. Content items remain BLOCKED until WI-3, WI-4, WI-6 are supplied. | Owner inputs WI-3, WI-4, WI-6 (content items only). Engineering items are independent. |
| **W2. Production infrastructure and hosting** | R1-R4, R6 (hosting, domain, TLS, production configuration, database and migrations, backups); email sending domain and inbox (E4); object storage if portfolio uploads are used; `NEXT_PUBLIC_SITE_URL`. | A production-equivalent environment serving the site over TLS on the final domain, with a managed database and backups enabled; environment documented in `docs/DEPLOYMENT.md`. | U9 (web hosting) and U5 (database) **resolved before CRM milestone 1.7** and before any private preview (OC-2), WI-1 (domain, DNS), WI-2 (email domain); shared with CRM milestones 1.1 and 1.7. |
| **W3. Security, performance and production testing** | R5 (monitoring and alerting), R7 (CI), R9 (committed smoke suite), R10 (rollback and incident procedure); F2, F4 (Lighthouse and field data), I9, I12 (real-device and sound checks), A4 (assistive-technology and contrast review); CSP and headers re-verified on the production domain; rate-limit trust configuration verified on the chosen host. | Website gates LG-W1 to LG-W12 (section 8.1) measured in the production-equivalent environment with recorded evidence. | W2 complete; real devices; the hosting provider's header behaviour (VERIFY). |
| **W4. Website launch readiness** | Final content and legal sign-off; indexing switched on only at launch; go/no-go checklist; rollback rehearsal; launch-day script (shared with the combined launch, section 7). | All website gates pass; owner sign-off recorded; website held (noindex) until the combined launch. | W1-W3, WI-1 to WI-6, combined launch gates. |

### 4.2 Workstream B: Agency CRM (Phases 0-10)

The detailed milestones, dependencies, security gates and acceptance criteria are in **`docs/COMPLETE_AGENCY_CRM_IMPLEMENTATION_PLAN.md` (Revision 3.1)**, sections 18, 19, 20 and 15B, and are **preserved unchanged**. Summary for coordination only:

| Phase | Name (per plan) | Size (plan) | Gates and dependencies (per plan) |
|---|---|---|---|
| **0** | External preparation (runs in parallel) | calendar time | See register, section 5.1. |
| **1** | First usable internal release; milestones **1.1 to 1.8** (1.1 Foundations and MFA core; 1.2 Account lifecycle; 1.3 Clients and services; 1.4 Tasks and activity; 1.5 Worker v0; 1.6 Portal v0; 1.7 Internal go-live; 1.8 Client-invite release gate) | XL | U5, U6 (1.1); U6 (1.2); U12 (1.3); U1 (1.5); U7 (1.6); **U9 and U5 resolved and provisioned before 1.7 (restricted production pilot, section 0.1)**; U4, U7, U13, the isolation suite, the external security review (final assessment, 0.4) and the restore drill (1.8). |
| **2** | Sales CRM and notifications | L | U6 (step-up window), U12. |
| **3** | Files and approvals | L | U11. |
| **4** | Digital Engineering | L | U2 (credential references ship disabled until a vault template is registered). |
| **5** | Content Studio (production, manual publishing) | XL | U12 (calendar library). |
| **6** | Finance | L | U3 (production issuing), U12 (PDF renderer). |
| **7** | Growth Lab (Meta, read-only), both connection methods | XL | Meta Business Verification and App Review (VERIFY). |
| **8** | API publishing and analytics: 8a Instagram, 8b Facebook Pages, 8c YouTube | L-XL | Per-platform enablement gate (plan 10.2); external approvals (VERIFY). |
| **9** | Reports and dashboards | L | Data from Phases 4-8. |
| **10** | Hardening and SaaS readiness | L | U4 (retention sweeps), RLS, restore drill repeated. |

### 4.3 Coordination rules between the streams

1. **Shared infrastructure is built once.** The managed database (U5), hosting (U9), domain and email domain serve both the website (W2) and the CRM (1.1, 1.7). W2 and CRM milestone 1.1's staging rehearsal are sequenced together so the environment is provisioned only once. **Managed PostgreSQL (U5) and hosting (U9) must be resolved before CRM milestone 1.7** (the pilot runs in production) and before any private preview is shared.
2. **Website inquiry flow already writes to the CRM** (`/api/inquiry` creates a `Lead`). Changes to that path (default intake workspace, migration 15B.1) are CRM milestone 1.1 work; the website stream must not change the inquiry contract without the CRM stream's approval.
3. **The public site must not link to or depend on portal routes** until the portal passes its gates; the existing `proxy.ts` gate and noindex for `/crm` remain.
4. **No milestone in either stream starts without a recorded approval** (section 9). A website fix and a CRM milestone are never combined in one approval.

---

## 5. Decision and external-preparation register

### 5.1 CRM Phase 0: the unresolved decisions in Revision 3.1 (U1-U7, U9, U11-U13)

**Progress 2026-11-10: 0 of 11 decided; evidence-based options, criteria, research tasks and proposals for discussion are prepared for all 11 in `docs/CRM_PHASE0_DECISION_OPTIONS.md`** (no provider selected, no account or credential involved; every provider fact is marked VERIFY). Suggested order of decision: U6, U5, U12 (tables and forms), U1, U7, U9, U11, U13, then U4, U2, U3 with their professionals.

"Blocks" distinguishes **development** (work cannot proceed or cannot be accepted) from **production release** only. No provider, credential, legal policy or financial setting is chosen here; options are categories for the owner to choose from.

**U1. Worker host, alert recipients, uptime monitor**
| Field | Entry |
|---|---|
| What to decide | Where the always-on worker runs (region, size), who receives operational alerts, who is on call, and which external uptime monitor pings the health endpoint. |
| Why it matters | The worker runs all time-driven work (publishing, reminders, outbox, syncs). Alerts with no recipient are useless; a dead worker must be noticed by something independent. |
| Depends on | **Milestone 1.5** (Worker v0). Related: plan 3A.5-3A.7. |
| Blocks | **Development from 1.5** (cannot deploy or accept the worker without a host and alert path); the locally buildable work of milestones 1.1-1.4 is unaffected (see 6.1). Also blocks the restricted production pilot (1.7, PG-4) and production release. |
| Options | (a) a managed container or application platform; (b) a virtual machine you operate; (c) a serverless worker model only if it can hold a session-mode database connection and a long-running loop (likely a poor fit, VERIFY). Alert path: email plus an optional chat or incident webhook. |
| Approver | Owner. |
| Evidence required | Written decision with named host, region, size and monthly cost ceiling; named alert recipients and on-call contact; monitor chosen; a recorded test alert received through the queue-independent path. |

**U2. Approved password manager or secrets vault and its reference formats**
| Field | Entry |
|---|---|
| What to decide | Which tool the team uses for engineering credentials, its permitted hosts, and the link or identifier formats (the "tool templates" of plan 4.8.1). |
| Why it matters | The CRM stores only references; validation is reject-by-default and ships with no templates. |
| Depends on | **Phase 4** (credential references). |
| Blocks | **Production release of that feature only**: the module ships disabled until one template is registered; development proceeds. |
| Options | The tool the team already uses (recommended by the plan); a new tool only if the owner chooses to adopt one. |
| Approver | Owner (security owner if designated). |
| Evidence required | Tool name, approved hosts, sample reference formats taken from that tool's own documentation, recorded date and approver. |

**U3. Accountant: tax configuration, numbering, currency, attestation, first production invoice date**
| Field | Entry |
|---|---|
| What to decide | Tax rates and wording, tax identifiers, invoice and quotation numbering rules, currency and rounding, who attests the configuration, and when production invoicing may begin. |
| Why it matters | Production issuing is disabled until an accountant attestation is recorded; any later change resets it. |
| Depends on | **Phase 6** (production issuing). |
| Blocks | **Production release only**; development proceeds with issuing disabled and test invoices watermarked. |
| Options | Not a technical choice: the accountant defines the rules; the system implements them as configuration. |
| Approver | The owner and the accountant. |
| Evidence required | Accountant's name, date, reference or document link recorded in `FinanceSettings`; the configuration reviewed against sample invoices. |

**U4. Legal: retention, holds, erasure, client terms, consent wording, backup policy, test-data deletion**
| Field | Entry |
|---|---|
| What to decide | Retention period, basis and after-period action per data class; legal-hold procedure; erasure approval rules; client agreement and data-processing terms; consent wording for website and Meta leads; backup-versus-erasure policy; whether admins may hard-delete test data (plan 15A.4). |
| Why it matters | No automated deletion runs without approval; real client data requires agreed terms. |
| Depends on | **Milestone 1.8** (client terms and data handling), enabling any retention sweep, and Phase 10 retention jobs. |
| Blocks | **Production release** (client invitations at 1.8) and retention automation; development proceeds. |
| Options | Not a technical choice; the legal adviser defines the policies. |
| Approver | The owner and a legal adviser. |
| Evidence required | Signed or recorded policies per data class; the client agreement template; consent wording approved; recorded in the retention policy table with approver and date. |

**U5. Managed PostgreSQL**
| Field | Entry |
|---|---|
| What to decide | Provider, region and plan; point-in-time recovery; a staging database; a direct or session-mode endpoint for the worker; pooling mode (affects the row-level-security spike). |
| Why it matters | Needed for the migration rehearsal, the worker, backups and the restore drill, and for storing website inquiries in production. |
| Depends on | **Milestone 1.1** (migration rehearsal on a staging database) and **milestone 1.7**: the restricted production pilot runs in production, so the managed production PostgreSQL with point-in-time recovery must be **decided and provisioned, and a restore test completed, before 1.7 starts** (PG-3, PG-7). Also website W2 (R4, R6). |
| Blocks | **Acceptance of 1.1** (the staging rehearsal needs a staging database) and **the start of 1.7** (pilot); local PGlite covers earlier development. Also blocks production release. |
| Options | A managed PostgreSQL service offering PITR, a non-transaction-pooled endpoint, and a region near the users (the owner chooses the provider). |
| Approver | Owner. |
| Evidence required | Provider, region, plan and cost recorded; PITR confirmed on; staging database exists; a documented restore test result. |

**U6. Account-security parameters, break-glass, second Super Admin**
| Field | Entry |
|---|---|
| What to decide | Invitation and reset lifetimes; staff and client session idle and absolute lifetimes; MFA step-up window; the break-glass procedure for a locked-out Super Admin; whether to appoint a second Super Admin. |
| Why it matters | Super Admin MFA is mandatory from the start of Phase 1, so a lost authenticator can lock out the only administrator. |
| Depends on | **Milestone 1.1** (break-glass and second Super Admin, before enforcement), **1.2** (lifetimes), **Phase 2** (step-up window). |
| Blocks | **Development: completion of 1.1** (cannot enforce MFA safely without a recovery path), 1.2 and Phase 2 as listed. |
| Options | Accept or adjust the plan's proposed defaults (15B.8, not legal requirements); second Super Admin recommended by the plan; break-glass with audited out-of-band identity verification. |
| Approver | Owner. |
| Evidence required | Recorded parameter values; named second Super Admin (or recorded decision not to); written break-glass procedure; recovery codes handling agreed. |

**U7. Portal address**
| Field | Entry |
|---|---|
| What to decide | A path on the main domain (`/portal`) or a subdomain; cookie scope and invitation links follow. |
| Why it matters | Cookie isolation, CSP and link generation; settled before client invitations. |
| Depends on | **Milestone 1.6** (portal), settled before **1.8**. Related: WI-1. |
| Blocks | **Development of 1.6** and production release. |
| Options | Subdomain (cleaner cookie isolation, needs DNS access); path (simpler). |
| Approver | Owner. |
| Evidence required | Chosen address recorded; DNS records created if a subdomain; cookie scope documented. |

**U9. Web hosting and plan**
| Field | Entry |
|---|---|
| What to decide | Where the web application runs and on which plan, **including a separate non-production environment for the private website preview (OC-2)**. |
| Why it matters | Function duration, bandwidth, header behaviour (including client-IP headers, VERIFY) and the production domain. Shared by the website (W2) and the CRM. |
| Depends on | **Milestone 1.7** (restricted production pilot: hosting must be **decided and provisioned before 1.7 starts**, PG-7); website W2 (R1-R3); and any private preview (OC-2). |
| Blocks | **The start of 1.7 (pilot) and any private preview**, and production release; local development unaffected. |
| Options | The host the project already documents (Vercel, to be confirmed) or any host that runs the Node application; the design is host-independent. |
| Approver | Owner. |
| Evidence required | Host and plan recorded; project created; the host's client-IP header behaviour verified against current documentation and a live request (VERIFY). |

**U11. File malware scanning and storage vendor**
| Field | Entry |
|---|---|
| What to decide | Whether and how uploaded files are scanned; which S3-compatible storage vendor holds private files. |
| Why it matters | Private client files and downloads are Phase 3; uploads from clients are an attack surface. |
| Depends on | **Phase 3**. |
| Blocks | **Development of Phase 3** (storage target) and production release. |
| Options | Private S3-compatible storage required either way; scanning added now or later depending on the types of files clients upload. |
| Approver | Owner. |
| Evidence required | Vendor and region recorded; scanning decision recorded; a private bucket test (denied public access, signed download works). |

**U12. UI libraries and PDF renderer**
| Field | Entry |
|---|---|
| What to decide | Table and form UI libraries (a minimal toolkit), a calendar library, and a PDF renderer. |
| Why it matters | Bundle size, licence and maintenance cost; mobile behaviour of dense screens. |
| Depends on | Tables and forms: **before milestone 1.3**, extended in Phase 2; calendar: **before Phase 5**; PDF renderer: **before Phase 6**. |
| Blocks | **Development** at those points. |
| Options | Small headless utilities versus larger component libraries; React-based PDF rendering (no headless browser on serverless) as the plan suggests. Each addition reviewed for size and licence. |
| Approver | Owner (technical lead). |
| Evidence required | Package names, versions, licences and measured bundle impact recorded before installation (installation itself needs its own approval). |

**U13. Client-user MFA policy**
| Field | Entry |
|---|---|
| What to decide | The default (off, optional, required), whether certain client types must be required, who may change a client's policy, and the recovery process for client users. |
| Why it matters | The mechanism is built in Phase 1; the default policy must be recorded before real clients are invited. |
| Depends on | **Milestone 1.8**. |
| Blocks | **Production release (first client invitation)**; development proceeds. |
| Options | Off, optional or required per client; the plan recommends configurable, not forced by default. |
| Approver | Owner. |
| Evidence required | Recorded default and exceptions; client recovery procedure written and tested. |

### 5.2 Website owner inputs (not CRM decisions)

| ID | Input needed | Used by | Blocks |
|---|---|---|---|
| WI-1 | Production domain name, DNS access, and the decision to set `NEXT_PUBLIC_SITE_URL` | R1-R3, S3, U7, U9 | Production release |
| WI-2 | Which inbox is monitored (`webly.in` vs `weblytech.in`) and a verified sending domain with notification recipients | E4, P10 | Production release; live email verification |
| WI-3 | Original portfolio media for each brand and per-item approval | P7 | Content completeness |
| WI-4 | Portfolio corrections: reel links for the three fitness brands, ALT.F scope, missing industries and website URLs, naming permission for listed companies | P7 | Content completeness |
| WI-5 | Webly Tech's own Instagram profile and the W monogram as SVG | W1 | Polish only |
| WI-6 | Legal entity name, address, retention period and review of the privacy notice | P10 | Production release |
| WI-7 | Analytics provider decision (optional) and consent default | E5 | None (optional) |
| WI-8 | 3D asset source and licence information for the 12 committed models. **Status 2026-11-10: candidate sources documented; owner confirmation of the download source and the concrete texture identity still needed** (checklist at the top of `docs/3D_ASSET_MANIFEST.md`) | I11 | Production release (licence compliance) |
| WI-9 | A private remote repository for the code | R7, R8 | CI and collaboration |
| WI-10 | ~~Confirmation of the interpretation of internal CRM use~~ **Resolved: approved by the owner as OC-1** (restricted internal production pilot, section 0.1) | Section 7.2 | None |
\1 **CR-1 decided 2026-11-10; requirements, scope and checklist prepared in `docs/SECURITY_REVIEW_REQUIREMENTS.md`; no reviewer contacted yet** \2, all security gates | The final assessment (and therefore launch) |

### 5.3 External platform approvals (all VERIFY)

| Approval | Needed for | Status |
|---|---|---|
| Meta Business Verification and App Review for both connection methods (agency-managed and client-authorized) | Phase 7, 8a, 8b | Not started; lead time unknown (VERIFY); should start early (plan Phase 0). |
| Google Cloud project, OAuth consent, YouTube API compliance audit | Phase 8c | Not started (VERIFY). |
| Google Ads developer token | Future | Out of scope for the first launch. |
| Resend sending domain verification | Website E4, CRM notifications | Not started. |

Meta, Google and every other external API capability remains **VERIFY** until confirmed through official documentation **and** a real test-account run (plan 10.2 enablement gate).

---

## 6. Combined dependency matrix

Legend: **I** independent (can start now), **D** depends on, **S** shared (built once for both).

| Dependency | Website | CRM | Notes |
|---|---|---|---|
| Local development and tests | I | I | Everything up to the first external provisioning can proceed locally on PGlite. |
| Website engineering fixes (WF-1, WF-2, A3, P5, P11, P12, S4, S5, R9, R11) | I | n/a | No CRM dependency. |
| CRM milestones 1.1-1.4 | n/a | **Partly independent**: see 6.1 for exactly what can start locally and what needs U5, U6 or U12 | Acceptance of each milestone depends on its gating items (6.1). |
| Hosting and domain (U9, WI-1) | D (W2, S3, private preview) | D (**must be resolved before 1.7**) | **S**: one provisioning serves both. |
| Production database (U5) | D (inquiry storage, R4, R6) | D (1.1 staging rehearsal; **must be resolved and provisioned before 1.7**) | **S**: same database; the website's inquiry path writes into the CRM schema. |
| Authentication | Public site has none; `/crm` gate exists | D (1.1, 1.2, 1.6; MFA) | The website must not expose portal routes before 1.8. |
| Domain and portal address (U7) | D (cookies, links) | D (1.6, 1.8) | Decided together with WI-1. |
| Email and notifications (Resend domain, WI-2) | D (E4) | D (1.2 invitations, 1.4, Phase 2, finance) | **S**: one verified sending domain and one outbox. |
| Object storage (U11) | Optional (portfolio uploads) | D (Phase 3 onward) | Private and public buckets are separate. |
| Worker host (U1) | n/a | D (1.5) | Also hosts retention, export and reminder jobs later. |
| Monitoring and alerting | D (R5) | D (plan 3A.5) | **S** where practical (one alerting destination), separate checks. |
| Backups and restore (U5) | D (R6) | D (1.8, 10) | **S**: one restore drill covers the shared database. |
| Legal and privacy (U4, WI-6) | D (P10) | D (1.8, client terms) | The website notice and the client terms must agree. |
| Accountant (U3) | n/a | D (Phase 6 production only) | Does not gate the website. |
| External security review (WI-11) | D (headers, CSP, abuse protection, hosting) | D (tenant isolation, authentication, files, integrations, worker) | **Early planning (RC-0) in Phase 0; final assessment of the release candidate (RC-1) at the dress rehearsal (0.4).** One engagement covers the full OC-4 scope. |
| External platform approvals (Meta, Google) | n/a | D (Phases 7, 8) | Longest external lead time (VERIFY). |
| Real-device and assistive-technology testing | D (F4, A4, I9, I12) | D (mobile CRM and portal) | Needs devices and testers. |

**Independent now:** all website engineering listed above; the locally buildable parts of CRM milestones 1.1-1.4 (section 6.1); the whole Phase 0 external track (decisions, approvals and the reviewer engagement).
**Critical external lead times:** Meta approvals; domain and hosting provisioning; legal and accountant engagement; the external security review.

### 6.1 CRM milestones 1.1-1.4: what can start locally and what needs U5, U6 or U12

"Local" means built and tested on the embedded PGlite database and mock email, with **no external service**. Nothing below changes the plan's milestones or gates (plan 18.1); this only separates start from acceptance.

| Milestone | Can start locally now | Requires (before the item, or before acceptance) |
|---|---|---|
| **1.1 Foundations and MFA core** | Workspace and membership models and migrations written and tested on PGlite; capability engine with aliases and the equivalence test; tenant repositories with the tripwire, lint rule and registry test; composite foreign keys and the DB-level isolation tests; TOTP enrolment, verification and recovery-code implementation and tests. | **U5:** the migration rehearsal on a **staging** database (acceptance of 1.1) and the row-level-security feasibility spike (needs the pooling mode). **U6:** Super Admin MFA **enforcement** and assigning the Super Admin role need the break-glass procedure and the second-Super-Admin decision first. |
| **1.2 Account lifecycle** | Invitation, password-reset and account-management logic and screens' server side; session audiences and separate cookies; audit extensions; all with the mock outbox. | **U6:** invitation, reset and session lifetimes. **WI-2 and a provider account:** live invitation email (not needed for local work). |
| **1.3 Clients and services** | Client, contact, service-entitlement and membership models, repositories and tests; staff client scope; presets as data. | **U12:** the table and form UI toolkit **before the first screens** are built (server-side work does not wait for it). |
| **1.4 Tasks and activity** | Shared tasks, comments, activity timeline, notifications (in-app), secret-pattern detector and log redaction, with tests. | **U12** for screens; **WI-2 and a provider account** for live notification email. |

Milestones **1.5 to 1.7 are not local-only**: 1.5 needs **U1** (worker host), 1.6 needs **U7** (portal address), and 1.7 needs **U5 and U9 provisioned**, plus U1 and U6 (PG-1 to PG-9).

---

## 7. Coordinated final launch plan

**Principle:** one launch. The public website, the staff CRM and the client portal are released together only after every gate in section 8 has passed in a production-equivalent environment with recorded evidence.

### 7.1 Sequence

| Step | What happens | Gate to proceed |
|---|---|---|
| L0 | Owner approves this roadmap; Phase 0 decisions begin. | Owner approval. |
| L1 | Website stages W1-W3 and CRM Phase 1 milestones 1.1-1.7 proceed, interleaved, one milestone at a time. The public site stays **unannounced and `noindex`**. A **private, password-protected staging preview** is permitted (OC-2, 0.2). CRM milestone 1.7 may run as the **restricted internal production pilot** (OC-1, 0.1). | Per-milestone approval; pilot entry conditions PG-1 to PG-9. |
| L2 | CRM Phases 2-10 proceed in order. Website W4 content and legal items complete as owner inputs arrive. | Per-milestone approval; each phase's acceptance criteria in plan 20.4. |
| L3 | **Dress rehearsal** in the production-equivalent environment: full website + CRM + portal, real domain over TLS, real database and worker, **test clients only**, all launch gates executed. | All gates in 8.1-8.3 pass; the **external security review's final assessment of the release candidate (RC-1, 0.4) is complete and its findings are closed**; restore drill done. |
| L4 | **Go/no-go meeting:** every gate has evidence; unresolved items are listed; the rollback plan is rehearsed. | Owner's written go decision. |
| L5 | **Cutover:** switch indexing on (`NEXT_PUBLIC_SITE_URL`, sitemap, robots), invite the first real client users (milestone 1.8 conditions), enable alerting on-call, announce. | Go decision recorded. |
| L6 | **Hypercare:** daily review of alerts, failed jobs, inquiry flow and portal sign-ins for an agreed period (owner to set). | None; ends on owner's decision. |

### 7.2 Restricted internal production pilot (OC-1: owner decision)

The approved CRM plan has an **internal go-live at milestone 1.7**. The owner has decided that it **may run as a restricted internal production pilot** for authorized Webly Tech staff only, with **no client invitations, no public announcement and no public indexing**, and that the Admin MFA, recovery, backup, monitoring and rollback conditions must pass first. The restrictions and the measurable entry conditions PG-1 to PG-9 are in **0.1**. The pilot is **not** the combined launch: the website and portal remain unreleased and no client data is handled as a client service.

### 7.3 Rollback and recovery (to be rehearsed in L3)

- Application rollback: redeploy the previous web and worker versions (expand/contract migrations keep them compatible, plan 15B.7).
- Permission rollback: feature flag back to the old engine while it exists.
- Data rollback: point-in-time restore taken before the release (last resort).
- Public-site rollback: revert the deployment and, if needed, re-apply `noindex`.
- Incident procedure: **does not exist yet** (R10); must be written and rehearsed before L3.

---

## 8. Combined launch gates (measurable)

Each gate is pass/fail with named evidence. A gate counts as passed only with evidence recorded in the release record.

### 8.1 Website

| ID | Gate | How measured | Evidence |
|---|---|---|---|
| LG-W1 | Production hosting and final domain serve every public route with status 200 (and the correct 404) | Scripted smoke against the production domain | Smoke report |
| LG-W2 | Valid TLS; HSTS, CSP and the security headers present; no mixed content | Header and certificate check on the live domain | Header capture, certificate details |
| LG-W3 | Contact form delivers a real inquiry to the team inbox and a confirmation to a real test address; failures show "not sent", never false success | Live test with the verified sending domain | Provider delivery record, screenshots |
| LG-W4 | Mobile and tablet: 0 horizontal overflow, no console errors, 3D falls back correctly (phone, no WebGL, reduced motion) on the production build | Browser tests at 390, 768, 1440 plus real devices | Test output and device notes |
| LG-W5 | Performance on target hardware: agreed budget for LCP, CLS and main-thread blocking met on the homepage and key pages (budget to be agreed by the owner; the homepage's current main-thread cost is a known gap, WF-2) | Lighthouse on production plus real-device runs | Reports with scores |
| LG-W6 | Accessibility: no critical issues in an automated audit plus a manual keyboard and screen-reader pass; target-size findings resolved or justified | Audit tool plus manual review | Audit report |
| LG-W7 | SEO: indexing enabled only at launch; sitemap lists all public pages; canonical domain correct | Fetch robots, sitemap and metadata on production | Captures |
| LG-W8 | Portfolio shows only approved media and verified claims; every held or corrected record resolved | Content review against `docs/PORTFOLIO_INVENTORY.md` | Signed-off checklist |
| LG-W9 | Privacy notice complete and legally reviewed; no "to be confirmed" placeholders remain | Page review | Legal sign-off |
| LG-W10 | Monitoring and alerting for the public site and inquiry endpoint configured, with a tested alert | Induced failure alert received | Alert record |
| LG-W11 | Backups enabled and one restore completed successfully | Restore drill | Drill record |
| LG-W12 | Production smoke tests committed and passing; CI runs typecheck, lint, tests and build on every change | CI run history | CI configuration and passing runs |

### 8.2 CRM and portal (approved Phases 1-10)

| ID | Gate | How measured | Evidence |
|---|---|---|---|
| LG-C1 | All approved Phases 1-10 delivered, each phase's acceptance criteria (plan 20.4) met and approved | Per-phase approval records | Approval log |
| LG-C2 | Three service divisions working end to end (Digital Engineering, Content Studio, Growth Lab) | E2E scenarios per division | Test reports |
| LG-C3 | Staff and client authentication; invitations and password reset; account recovery | E2E and manual | Test reports |
| LG-C4 | Server-side authorization on every action, route and page | Registry test plus cross-client suite | Passing CI |
| LG-C5 | Tenant isolation: catalogue T1-T12 passes with zero cross-tenant results, mutation canary fails when scoping is removed | Isolation suite | Passing CI and canary result |
| LG-C6 | MFA: Super Admin and Agency Admin enforced; client-user policy decided and implemented | Tests plus configuration review | Test output, recorded policy |
| LG-C7 | Private file storage: private by default, signed downloads, access log, foreign file URLs denied | Tests plus manual | Test reports |
| LG-C8 | Finance: configurable numbering and tax, accountant attestation recorded, production issuing gated | Tests plus attestation record | Attestation reference |
| LG-C9 | Worker reliability: no duplicate execution, stopped worker detected and alerted within minutes by the queue-independent path | Duplicate-execution tests, induced failure | Test output, alert record |
| LG-C10 | Meta and social integrations verified per platform, account and format on designated test accounts; unsupported items demote to manual | Enablement gate evidence (plan 10.2) | Recorded test runs |
| LG-C11 | Client portal: entitlement-based navigation, field-whitelisted views, mobile usable | E2E at 390 px, snapshot tests | Reports |
| LG-C12 | Reports and exports: restricted by role and client, audited, no tenant leakage | Tests T8 plus export audit review | Test output |
| LG-C13 | Backup restoration: restore drill completed on the production database and tests re-run on it | Drill | Drill record |
| LG-C14 | **External security review, final assessment of the release candidate** covering the full OC-4 scope (public website, CRM, client portal, authentication, authorization, tenant isolation, file handling, integrations, worker, production infrastructure) completed and findings closed; early planning (RC-0) completed beforehand | Review report and retest results | Closed findings, reviewer sign-off |
| LG-C15 | Retention policies approved by legal before any sweep is enabled; deletion workflow verified | Policy records, dry-run report | Approvals |

### 8.3 Combined system

| ID | Gate | How measured | Evidence |
|---|---|---|---|
| LG-X1 | **Website inquiry to CRM workflow:** a real form submission creates the lead in the default workspace, notifies the team, sends the confirmation, and is convertible to a client (Phase 2) | End-to-end on the production-equivalent environment | Recorded run with identifiers |
| LG-X2 | **Correct client assignment:** a converted client has the right account manager, services and portal entitlements; the client sees only what they bought | Scenario tests | Test reports |
| LG-X3 | **Email and notifications:** invitations, approvals, reminders and alerts reach the right recipients once (no duplicates) | Live test plus worker tests | Delivery records |
| LG-X4 | **Security boundaries:** the public site exposes no CRM or portal data; staff, client and anonymous sessions cannot cross surfaces; CSP covers both | Boundary tests and header checks | Test output |
| LG-X5 | **Monitoring and incident response:** alerts reach the named recipients; an incident procedure exists and a rehearsal was run | Rehearsal | Rehearsal record |
| LG-X6 | **Rollback and recovery:** application, permission and data rollbacks rehearsed in the dress rehearsal (7.3) | Rehearsal | Rehearsal record |
| LG-X7 | **Single-launch integrity:** all LG-W, LG-C and LG-X gates pass in the same environment on the same release | Gate checklist signed by the owner | Signed release record |

---

## 9. Execution governance

These rules bind every future milestone in either stream.

1. **One approved milestone at a time.** Nothing starts without an explicit written approval naming the milestone.
2. **Inspect before modifying.** Read the relevant code, tests and documents first; do not assume earlier reports still hold.
3. **State the planned changes before implementing** and wait for acceptance where the change is not already specified in the approved milestone.
4. **No silent scope expansion.** Anything outside the approved milestone is listed as a proposal, not done.
5. **Run the checks:** typecheck, lint, tests and production build (`npm run check`); plus security and tenant-isolation suites where applicable, and a browser check at 1440 and 390 widths for UI changes.
6. **Report exact files changed** (created, modified), migrations included.
7. **Report test results and remaining risks** honestly, including anything not tested and why.
8. **Update the relevant documentation** (plan, roadmap, environment, runbooks) in the same milestone, and correct drift found.
9. **No destructive operation** (database reset, data deletion, force push, deployment, real email, external account connection) without explicit approval for that action.
10. **Stop and wait for explicit approval after every milestone.** Never start the next milestone automatically.

**Milestone report template:** milestone id and goal; files created or modified (exact list); migrations (names, additive or not); commands run and results; test counts and any failures; security and isolation tests run; browser verification (viewports, results); what is not verified; remaining risks; documents updated; open decisions; **"stopped, awaiting approval"**.

**Approval log:** each approval records milestone id, approver, date and any conditions, kept alongside the release record.

**Roles (OC-3, owner decision):** Claude Code implements and reports; ChatGPT provides technical review and recommendations (advisory only); **the owner holds final approval authority for every milestone**; the accountant, the legal adviser and the independent security reviewer approve their respective professional areas, and those approvals are recorded as theirs (section 0.3). A milestone report is addressed to the owner, who may share it with ChatGPT for technical review before deciding.

---

## 10. Timeline and assumptions

### 10.1 Estimate

| Component | Estimate | Basis |
|---|---|---|
| Website engineering (W1 2-4 weeks, W2 1-2, W3 2-3, W4 1-2) | **6-11 weeks** | Derived from the audit scope; excludes owner-input waiting. |
| CRM Phases 1-10 | **39-66 weeks** (about 9-15 months) | The plan's sizes mapped to weeks (L = 3-5, XL = 6-9, Phase 8 = 3-9), calibrated to reproduce the plan's own "9-14 months" order of magnitude; **the plan's estimate remains authoritative**. |
| Combined launch gates, dress rehearsal and go/no-go | 2-3 weeks | L3-L4 above. |
| **Total if one developer interleaves both streams** | **about 47-80 weeks (roughly 11-18 months)** from the first approved milestone | Sum of the above. |

External lead times (Meta and Google approvals, accountant and legal engagement, domain, reviewer engagement and security review scheduling) run in parallel and can lengthen the calendar beyond the engineering total; the **launch date is the later of engineering completion and the last external approval**.

### 10.2 Assumptions

- **A1:** one senior full-stack developer working with AI assistance; the streams interleave and do not run in parallel. A second developer would shorten the calendar for the independent website work but not the CRM critical path.
- **A2:** the owner responds to approval and decision requests within a few working days; each stop-for-approval adds review time not counted in the engineering estimate.
- **A3:** no scope is added to the approved plan; the 11 unresolved decisions are resolved before their gates.
- **A4:** the external approvals succeed on the first or second attempt (VERIFY); a rejection is a schedule risk.
- **A5:** estimates are re-baselined at the end of CRM Phase 1, as the plan states.

---

## 11. Risks and unresolved items

| # | Risk or open item | Impact | Mitigation or owner action |
|---|---|---|---|
| RK-1 | Combined-launch rule makes the website wait for the slowest CRM dependency (Meta review, security review). | Launch date set by external lead times. | Start Phase 0 external work immediately; build against mocks; track approvals weekly. |
| RK-2 | Single-developer capacity shared by two streams. | Longer calendar; bus factor. | Strict milestones; documentation per milestone; consider a second developer for the website stream. |
| RK-3 | Website is "rendering but not launch-ready": 0 production infrastructure, content approvals and legal inputs outstanding. | Late discovery at launch. | Treat W2-W4 and WI-1 to WI-11 as first-class milestones with owners. |
| RK-4 | Desktop homepage main-thread cost and Growth-zone reachability are visible quality issues on the flagship page. | First impression. | WF-1, WF-2 in W1. |
| RK-5 | External platform behaviour is unverified (all VERIFY). | Integrations may not support planned formats. | Enablement gate; manual publishing always available. |
| RK-6 | Tenant isolation is the highest-impact risk of the CRM. | Cross-client data exposure. | Five-layer design, T1-T12, mutation canary, external review before any client user. |
| RK-7 | Documentation drift and untracked planning documents. | Wrong decisions from stale docs. | Correct in W1 (R11); commit planning documents when the owner authorises commits. |
| RK-8 | No CI, no remote repository, no incident procedure. | Regressions and slow recovery. | R7, R8, R10 in W3. |
| RK-9 | Legal and accountant dependencies (U3, U4, WI-6) have unknown lead times. | Delays at the end. | Engage early; development proceeds with features disabled. |
| RK-10 | Independent reviewer availability and lead time (WI-11). | The final assessment cannot start, delaying launch. | Engage early (RC-0); agree scope and dates; keep the release candidate stable during the assessment. |

OC-1 to OC-4 are **owner decisions** recorded in section 0 (not open items). The 11 CRM decisions (U1-U7, U9, U11-U13) and the website owner inputs (WI-1 to WI-11; WI-10 is resolved) are tracked in section 5. **CR-1** was resolved by the owner on 2026-11-10 (section 0.4); only the optional wording amendment of plan 18.1 and 20.4 awaits approval.

---

## 12. Progress record

### 12.1 W1: website completion and mobile polish (implemented 2026-11-09; accepted by the owner 2026-11-10)

**Scope authorized by the owner:** Growth zone reachability; homepage start-up main-thread blocking; mobile touch targets; interactive demo and navigation tests; committed smoke suite and CI preparation; stale deployment documentation and missing document references; preserve existing functionality.

| Item | Result | Evidence |
|---|---|---|
| WF-1 Growth zone reachability | Fixed with hover intent: a pointer moving faster than 0.5 px/ms no longer commits focus to a zone it is passing through | 8 unit tests; browser sweep test fails without the fix, passes with it |
| WF-2 Homepage start-up | Asynchronous, tier-aware shader warm-up; starting tier chosen up front (known weak integrated GPUs start at the balanced tier; a tier the monitor settled on is remembered for the browser session); rendering pauses, rather than freezing the page, during a tier change | Cold first visit: blocking 27.5 s to 1.5 s (median of 3), longest task 7.9 s to 0.7 s, intro start 22.2 s to 3.5 s. Returning visitor: 1.7 s to 0.7 s. Matrix of warm-up modes by tier in the W1 report |
| A3 Touch targets | A shared pointer-target floor in `globals.css` (24 px everywhere, 44 px on touch and phone widths) plus real-size fixes | Unique offenders at 390 px: 138 to 0 (exception: 8 progress segments, 34 px wide); at 1440 px: 42 to 0 |
| Tests | 104 unit and integration tests (was 89); browser suites: 108 tests at closure (smoke 31, navigation 9, studio 15, demos 20, targets 27, errors 6) | `npm run check` exit 0; `npm run test:e2e` on the final build (see the W1 report for the result) |
| CI preparation | `.github/workflows/ci.yml`, inert and never run | YAML parses |
| Documentation | `DEPLOYMENT.md`, `PROGRESS.md`, `README.md` corrected; `3D_ASSET_MANIFEST.md` and `PORTFOLIO-CHECKLIST.md` created | |

**Deliberately not done in W1 (outside the authorized scope):** structured data and share images (S4, S5), the Lighthouse and real-device checks (F2, F4, I9, I12), assistive-technology review (A4), monitoring, rollback procedure and production smoke runs (W3), anything needing the owner (content, legal, domain, hosting).

**Open W1 follow-ups for the owner:** provide model licence information (WI-8). The `playwright-core` and weak-GPU-tier decisions were made at closure (section 12.2).

---

### 12.2 W1 closure (2026-11-10, owner decisions of the closure instruction)

| Owner decision | Outcome |
|---|---|
| 1. `playwright-core` | Added as an exact-pinned devDependency, **1.56.1** (Node 18 or newer; the latest published version is 1.65.0, which needs Node 20 or newer; 1.56.1 is what every W1 result was measured with). It ships no browser: use an installed Google Chrome, or `npx playwright-core install chromium` plus `E2E_BROWSER_CHANNEL=chromium`. The lockfile was edited by hand to add only this package (npm 10.9.2 otherwise rewrote unrelated `libc` fields). Verified from a clean copy: `npm ci`, `npm run check`, all 108 browser tests on Chrome, and the smoke, navigation and error suites (46 tests) on the downloaded Chromium (build 1194) |
| 2. Weak-GPU starting tier | Retained unchanged |
| 3. CRM plan U5/U9 | Wording corrected in `docs/COMPLETE_AGENCY_CRM_IMPLEMENTATION_PLAN.md` (U5, U9, the milestone 1.7 row, revision history 3.1a); documentation-only, no decision changed. CR-1 (external-review timing) was then resolved by the owner on 2026-11-10 (section 0.4) |
| 4. Clipped label | Reproduced: the "02 Content Studio" sign sat behind the top of the Content cyclorama as seen from the overview camera. Fixed by raising the three signs (y 3.95 to 4.75 in `StudioEnvironment.tsx`); confirmed visually at desktop, in a focused view, and at tablet. There is no automated guard (it is a rendering-geometry property), so a visual check belongs in any studio review |
| 5. Browser error-boundary path | New `tests/e2e/errors.e2e.mjs` (6 tests): see criterion P11 |
| 6. 3D asset licensing block | Preserved: I11 stays BLOCKED until all 12 models have a documented source and usage rights (WI-8) |

Browser-suite stability fix found during closure: the Content sweep test failed once because the test harness stalled mid-sweep (a pointer that rests for 160 ms legitimately takes focus). The sweep helper now measures its own pointer gaps and discards a stalled attempt (up to 3 times); a sweep that was paced correctly and still fails is judged. Re-run 3 times (9 of 9 sweep tests passed), and the whole studio suite passed. That discard rule has not been mutation-checked again; the original fix-disabled check was done before it was added.

**Closure measurements** (homepage, cold context, desktop 1440 px, integrated-GPU laptop, headless Chrome, three runs): main-thread blocking 1632, 732 and 865 ms (median 865); longest task 744, 463 and 527 ms; shader warm-up completed 0.14 to 1.4 s after it began. Consistent with the W1 figures (lab numbers on one machine, not field data).

**Not performed:** Lighthouse, real-device testing, assistive-technology review and sound-by-ear verification have **not** been done and are not claimed.

---

### 12.3 Preparation under the 2026-11-10 authorizations (documents only)

**Authorization 1, website W2 preparation (planning and non-destructive preparation only).**

| Item | Result | Where |
|---|---|---|
| Hosting and domain requirements | Derived from the code: Node 22 server, Next 16, DB access, build-time canonical URL, client-IP trust per host, cron, headers/CSP, environments (local, private preview, production) | `docs/W2_PREPARATION.md` sections 1 |
| Production infrastructure, PostgreSQL, email, DNS, SSL | Requirements D1-D10 for the database; email SPF/DKIM/DMARC steps; DNS table; TLS and the HSTS `includeSubDomains` risk | sections 2 and 3 |
| Backup, restoration and monitoring | Proposed RPO/RTO (for the owner to accept), restore drill, monitoring signals and alert test | section 4 |
| Deployment and rollback checklists | Preview and production checklists; rollback table; incident procedure still unwritten (R10) | sections 5 and 6 |
| 3D asset licensing | Investigated: see I11 and `docs/3D_ASSET_MANIFEST.md`. **Block preserved** | manifest |
| Lighthouse, real-device, accessibility, sound protocols | Written, **not run**. Sound is synthesised in code (no audio files, no audio licence to record) | section 7 |
| Launch blockers | B1 to B13 listed with the gate each blocks | section 8 |

**Authorization 2, CRM Phase 0 preparation.** Options and criteria for U1-U7, U9, U11-U13 prepared; **0 of 11 decided**
(`docs/CRM_PHASE0_DECISION_OPTIONS.md`). No provider chosen, no credential, no account, no installation. **Independent security
reviewer:** requirements and engagement checklist prepared (`docs/SECURITY_REVIEW_REQUIREMENTS.md`); nobody contacted.

**Measured status unchanged:** 36 of 58 website criteria DONE (62%). Preparation documents do not change any criterion's status;
the criteria they support (R1-R6, R10, F2, F4, I9, I12, A4, I11) stay as they were.

**Not done and not claimed:** no deployment or provisioning; no production configuration change; no external account connection;
no email sent; no Lighthouse, real-device, assistive-technology or sound-by-ear verification; no provider evaluated in practice
(all provider facts are VERIFY); no reviewer engaged; no change to the CRM plan, Prisma schema, migrations or database; no
package installed; no commit or push.

---

## Appendix A. Evidence log for this audit

| Check | Result |
|---|---|
| `npm run check` (typecheck, lint, 89 tests, production build) | Exit 0 |
| Production server without a database; 11 route types x 3 viewports (33 loads) | All as expected; 404 returns 404; CRM redirects; 0 horizontal overflow; one h1 per page; no heading skips; no missing alt; no unnamed controls; only library warnings on the desktop and tablet homepage |
| Headers and robots/sitemap | Security headers present; `Disallow: /` and empty sitemap because no site URL is set (by design) |
| Keyboard, reduced motion, WebGL off, phone and tablet modes | Skip link focus and ring; intro complete with no skip button; lite mode with no canvas; phone lite, tablet full |
| Contact validation | Error shown, linked by `aria-describedby`, focus moved |
| Interactive 3D | Hover and switcher 3 of 3 / 5 of 5; click Engineering and Content 3 of 3, Growth 1 of 3 |
| Throttled performance (Slow 4G, 4x CPU) and unthrottled desktop, 4 routes | CLS 0; LCP 0.14-0.24 s desktop, 1.3-1.8 s mobile; desktop homepage long-task total about 5.4 s |
| `npm audit --omit=dev` | 0 vulnerabilities |
| CRM browser flows | **Not re-run** (database writes avoided); relies on integration tests and earlier reports |
| Not performed | Lighthouse, real devices, assistive technology, any external service, any live email, any deployment |

## Appendix B. Files created or modified by this task

- Created: `docs/COMBINED_WEBSITE_CRM_EXECUTION_ROADMAP.md` (this file).
- Modified or created by W1 (2026-11-09): `src/components/studio/studio-store.ts`, `scene/DepartmentInteraction.tsx`, `scene/StudioCanvas.tsx`, `src/app/globals.css`, class-level target fixes in the footer, workflow, service demo, portfolio and configurator components; `package.json` (scripts), `.gitignore`, `.github/workflows/ci.yml`, `tests/studio-store.test.ts`, `tests/error-boundaries.test.ts`, `tests/e2e/*`, `docs/DEPLOYMENT.md`, `docs/PROGRESS.md`, `README.md`, `docs/3D_ASSET_MANIFEST.md`, `docs/PORTFOLIO-CHECKLIST.md`.
- Modified or created by W1 closure (2026-11-10): `package.json` and `package-lock.json` (`playwright-core` 1.56.1), `tests/e2e/helpers.mjs`, `tests/e2e/errors.e2e.mjs`, `tests/e2e/studio.e2e.mjs`, `src/components/studio/scene/StudioEnvironment.tsx`, `.github/workflows/ci.yml`, `docs/COMPLETE_AGENCY_CRM_IMPLEMENTATION_PLAN.md` (U5/U9 wording only), `docs/DEPLOYMENT.md`, `README.md`, `docs/PROGRESS.md`, and this file.
- Created or modified by the 2026-11-10 preparation (documents only): `docs/W2_PREPARATION.md` (new), `docs/CRM_PHASE0_DECISION_OPTIONS.md` (new), `docs/SECURITY_REVIEW_REQUIREMENTS.md` (new), `docs/3D_ASSET_MANIFEST.md` (rewritten with the licensing investigation), `docs/DEPLOYMENT.md` (pointer), `docs/PROGRESS.md`, and this file.
- Build artefacts under `.next/` and `src/generated/` are git-ignored outputs of the existing `npm run check`.
- Audit scripts and captures were kept outside the repository, in the session scratch folder.

*End of document. No implementation has been started. Awaiting the owner's review and explicit authorization before any milestone begins.*
