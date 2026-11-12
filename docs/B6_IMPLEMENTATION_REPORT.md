# B6 implementation report: tasks T01 to T07, plus the T02 and N1 closure

**Date:** 2026-11-12 (closure of T02 and N1 added the same day, see the last section). **Starting point:** branch `main`, HEAD `9b144ee`, `docs/B6_AUDIT.md` present (untracked), no other changes.
**Source of truth for task definitions:** `docs/B6_AUDIT.md`, section G. **Not pushed or deployed.** All of this work was committed locally as a single checkpoint after a full review (see the Git state section).

## Summary

| Task | Status | Files changed | Tests | Acceptance criteria |
|---|---|---|---|---|
| **T01** Correct share image URLs | **Complete** | `src/lib/seo.ts`; the three service `page.tsx` files; new `opengraph-image.tsx` in `work/`, `work/[slug]/`, `about/`, `contact/`, `privacy/`; `tests/seo.test.ts`; new `tests/e2e/share-images.e2e.mjs` | New share-image suite 10 of 10; SEO unit test added (170 unit tests pass); real-domain build checked on 9 pages | Met: every page's `og:image` and `twitter:image` return 200 `image/png` at their real (hashed) URLs, and are absolute when a domain is set (`https://audit.example.test/...`, 9 of 9 pages) |
| **T02** Real 404 for unknown and held slugs | **Complete** (closed after the first report) | `next.config.ts` (`partialPrefetching: false`); new `src/components/layout/NotFoundContent.tsx`, new `src/app/(site)/not-found.tsx`, `src/app/not-found.tsx`; new `tests/e2e/not-found.e2e.mjs` | not-found suite 10 of 10, no `todo`; before and after benchmarks | Met: the very first request for a never-seen or held slug returns HTTP 404 with `noindex` (3 of 3, and 7 of 7 in the benchmark); one header, one `main`, one footer; valid project routes and CRM parameterised routes unchanged |
| **T03** Shared text contrast | **Complete** | `SiteFooter.tsx`, `PortfolioGrid.tsx`, `work/[slug]/page.tsx` | Lighthouse accessibility before and after; smoke and targets suites pass | Met: `color-contrast` passes on `/work`, `/about`, `/contact`, the project page and the footer on every page (desktop and mobile) |
| **T04** Service-page contrast and `pre` role | **Complete** | 13 files under `src/components/services/**`, `services/shared.tsx`, `src/components/ui/section.tsx`, the digital-engineering and content-studio `page.tsx` files | Lighthouse accessibility per page, desktop and mobile; demos suite 20 of 20 | Met: `color-contrast` and `aria-prohibited-attr` pass on all three service pages; a screenshot review shows the look unchanged |
| **T05** Header logo accessible name | **Complete** | `src/components/layout/SiteHeader.tsx` | Lighthouse `label-content-name-mismatch` passes; accessibility tree checked | Met: tree shows `link "Webly Tech home"`, no `aria-label`, layout box unchanged (138 x 32) |
| **T06** Contact review-step overflow | **Complete** | `src/components/contact/ProjectConfigurator.tsx` | Overflow measured on every step and the error state at 320, 360, 390 and 768 px; now also a permanent suite | Met: 0 px overflow at all four widths on all eight steps and in the error state |
| **T07** Browser suite for the inquiry form | **Complete** | new `tests/e2e/contact.e2e.mjs` (extended by the N1 closure) | 26 tests, all pass; stable on three consecutive runs | Met: validation, success (stubbed), server error with retry, 429, 422, network failure, honest demo state, keyboard completion, mobile at four widths, no browser storage of answers, honeypot, and (N1) keyboard focus management |

## Task details and evidence

### T01 Share image URLs
- **Cause (from the audit):** the metadata hard-coded `/opengraph-image` and `/services/<dept>/opengraph-image`, but Next serves these files at content-hashed URLs, so every share card 404ed.
- **Fix:** `pageMetadata` no longer sets share images, and the service pages no longer pass one. Next's file convention now supplies the correct hashed URL.
- **Second finding, handled in scope:** a page that defines its own `openGraph` replaces the parent segment's image, so only the home and service pages had one. I added five small `opengraph-image.tsx` files (Work, project pages, About, Contact, Privacy) using the shared `renderOgImage`. Their text is each page's existing headline; project pages use a generic "Work, labelled honestly" card, so no brand name appears in a share image.
- **Evidence:** share-image suite 10 of 10 (each of 9 routes fetches both images and checks 200, `image/png`, over 5 KB, plus four distinct cards for home and the three services); real-domain build (isolated copy) gives absolute URLs such as `https://audit.example.test/work/syncfit/opengraph-image-j16k26?...` returning 200 `image/png`, with `twitter:image` equal to `og:image`.

### T02 Unknown and held project slugs
- **Fixed in the first pass:** the not-found message is a chrome-free component; the root `not-found.tsx` wraps it with its own header, main and footer and a new `(site)/not-found.tsx` renders it inside the site layout. A streamed 404 used to show two headers, two `main` landmarks and two footers; now every case shows exactly one of each.
- **Closed after approval (option 1):** `partialPrefetching` is now `false` in `next.config.ts` (with a comment saying why). Result: the very first request for a never-seen or held slug returns HTTP 404 with `noindex`; see "Closure of T02 and N1" below for the before and after measurements.

### T03 Footer and filter-count contrast
- Computed ratios on the real palette first: cream text on navy needs at least 50 percent opacity (4.65 to 4.78), so 55 percent (5.4 to 5.6) was used.
- Changed `text-cream-100/45` and `/40` to `/55` in the footer (3 places), the filter counts, and the project page's side labels. Hex amber and the layout are untouched.
- **Before:** accessibility 96 on `/work`, `/about`, `/contact`, project; footer 4.05:1. **After:** 100 on all of them, desktop and mobile.

### T04 Service-page demos
- Bulk, computed changes: cream text at 30 to 45 percent became 55, white at 35 to 45 became 55, dark text on cream at 40 to 55 became 65 (that is 5.7:1 on cream-100).
- Individual fixes: the warm amber eyebrow `#b07a3c` (3.2:1) became `#845619` (5.5:1) in the shared `Eyebrow` and the demo frame; funnel bars take dark text on the two bright bars and white on the dark ones; editing-timeline clips take dark text on green and amber clips; the first mobile-preview card uses full white; the code block gets `role="group"` so its `aria-label` is valid.
- **Found and fixed while verifying (not on the audit list):** Lighthouse `label-content-name-mismatch` on the Growth Lab "Advance" buttons (their `aria-label` started with "Move"). The label now starts with "Advance" and the arrow is `aria-hidden`.
- **Before:** accessibility 92 (engineering), 96 (content), 97 (growth). **After:** 100 on all three, desktop and mobile. Nine pages checked in each mode: 18 of 18 at 100.
- Screenshots reviewed: timeline, mobile preview, funnel and footer look the same apart from the small text changes.

### T05 Logo
- `aria-label` removed; the accessible name now comes from the link's content: "Webly Tech" plus a visually hidden " home" (the "W" monogram stays `aria-hidden`). Verified in the accessibility tree and by Lighthouse. No test referenced the old label.

### T06 Overflow
- Cause found by bisecting: on the review step, "Back" plus the long "Send project brief" button were wider than the form on narrow screens, which pushed the grid track 3 px wider than the viewport. The button row now wraps (`flex-wrap`), with the submit button right-aligned. Measured 0 px overflow at 320, 360, 390 and 768 px on every step and in the error state. The suite keeps this permanently.

### T07 Form suite
- Covers: empty step blocked; short description, invalid email and missing consent; stubbed success with the expected request body (consent true, honeypot empty, at least 3 seconds elapsed, submission id); the real endpoint in demo mode on desktop and mobile saying the brief was not sent; 503 with Try again then a successful retry; 429; 422 returning the visitor to the right step; network failure; no answers in local or session storage; honeypot hidden from people and assistive tech and not reachable with Tab; full keyboard completion; overflow at four widths; mobile controls at least 44 px.
- At most two requests reach the real endpoint (limit is five per ten minutes).
- Chrome's "preloaded but not used" hint for a prefetched route stylesheet is filtered locally in this suite (see N3), not in the shared helpers.

## Test results (final, after the closure)

| Command | Result |
|---|---|
| `npm run check` (typecheck, lint, tests, build) | exit 0; typecheck clean; lint zero warnings; 13 files, **170 of 170** unit tests; build clean |
| `npm run test:e2e` (per-file runner) | **166 tests: 166 pass, 0 fail, 0 cancelled, 0 todo**; about 700 s |
| of which previously existing suites | demos 20, errors 6, navigation 9, smoke 31, studio 15, targets 27, work-story 12 = **120 of 120, unchanged** |
| of which new suites | share-images 10 of 10; not-found 10 of 10; contact 26 of 26 |
| Lighthouse accessibility, 9 pages x desktop and mobile | **100 on all 18 runs** (audit baseline: 92 to 97), re-run after the closure |
| Isolated real-domain build | 9 of 9 share image URLs absolute and returning 200 `image/png` |

No existing test was weakened, deleted or skipped. Baseline change: unit 169 to 170, browser 120 to 166.

## Newly discovered issues

| ID | Issue | Severity | Status |
|---|---|---|---|
| N1 | Form focus was lost after every step change (focus went to the old heading, which unmounted during the exit animation, then fell to `<body>`). | Medium | **Fixed** in the closure |
| N2 | Growth Lab "Advance" buttons failed Label in Name | Low | Fixed in T04 |
| N3 | "Preloaded but not used" console warning for a route stylesheet on some pages (Next prefetches the Work route's CSS from the header link). Intermittent; not an error. | Low | Not fixed; filtered locally in the form suite |
| N4 | `partialPrefetching` caused the T02 status behaviour | Medium | **Resolved** (setting disabled, measured) |
| N5 | While a submission is in flight, focus rests on `<body>` because the Send button becomes disabled; it moves to the result heading when the response arrives. Transient (the request duration). | Low | Observed, not changed |
| N6 | Going back to step 1 removes the Back button itself, so focus is on `<body>` for the roughly 0.22 s exit animation before the new heading takes it. | Low | Observed, not changed (tested: it ends on the new heading and never on the old one) |

## Not changed, by instruction
Story engine, portfolio data, CRM, homepage 3D studio, database schema, contact details, email domains, project names, service claims, About page content. Mobile LCP (E6) was not touched.

## Remaining B6 work
- **T08** owner decisions pack (E9, E10, E17, E18, E20). **T09** About page content. **T10** service-claim review. **T11** Firefox and WebKit pass for core routes and the form. **T12** optional polish (breadcrumbs, structured data, headline consistency, Content Studio input focus ring). **T13** mobile LCP investigation.
- The two items carried over from the first report (T02 status, N1 focus) are now closed.
- Still externally blocked: domain, email provider, approved media, 3D asset licences.

## Completion estimates
- **B6: about 88 percent (range 84 to 91)**, up from about 84 after T01 to T07 and about 70 at the audit. The remaining share is T08 to T13: owner decisions and content (About page, service claims, portfolio confirmations), cross-browser coverage beyond the story, optional polish, and the separate LCP investigation.
- **Overall project: roughly 72 percent, low confidence.** Still a judgement (no single tracked project-wide figure): public site, 3D studio and CRM are largely built; B6 content and owner decisions, the B7 CRM milestone and B8 launch items (domain, email, deployment, media, licences) remain.

## Closure of T02 and N1 (approved follow-up, 2026-11-12)

### T02: real HTTP 404 (option 1, `partialPrefetching: false`)
Procedure, as approved: inspect the configuration, benchmark with the existing setting, disable it, repeat the identical benchmark, test fresh unknown and held slugs, verify valid project routes and other dynamic routes. "Significant regression" was fixed in advance as: more than 20 percent and more than 100 ms slower on click-to-content. Production builds, `next start`, no database; 7 repetitions per metric, medians; "throttled" uses Lighthouse's mobile profile (150 ms latency, 1.6 Mbps, 4x CPU).

| Metric (median of 7) | Before (`true`) | After (`false`) | Change |
|---|---|---|---|
| Cold click from `/work` to project heading, ms | 103.7 | 98.4 | -5% |
| Warm click (after prefetching), ms | 58.6 | 45.3 | -23% |
| Back to the archive, ms | 79 | 48 | -39% |
| Throttled cold click, ms | 966.8 | 857.3 | -11% |
| Throttled warm click, ms | 392.3 | 403.5 | +3% (noise) |
| Throttled back, ms | 371 | 361 | -3% |
| Prefetch requests on `/work` | 15 | 18 | +20% |
| Distinct prefetched paths | 8 | 11 | +38% |
| Prefetch bytes | 267,354 | 318,031 | +19% (+51 KB) |
| Direct load of a valid project: TTFB / load, ms | 11.9 / 232.8 | 11.1 / 229.3 | -7% / -2% |
| First response for a never-seen slug, ms | 82 | 123 | +41 ms |
| **First-request status, never-seen slug (7 fresh slugs)** | **200 x 7** | **404 x 7** | fixed |
| Second-request status | 404 x 7 | 404 x 7 | same |

**Verdict:** no significant regression. Navigation is equal or faster (the throttled warm click moved by 11 ms, inside run-to-run spread); the costs are about 19 percent more prefetch bytes (the route now prefetches more of each project page) and about 40 ms on the one-off render of a never-seen slug, which now waits for the render so that it can answer 404. The proxy approach was therefore not needed.

Verification (focused suite `tests/e2e/not-found.e2e.mjs`, 10 of 10, no `todo`): first-ever requests for three fresh slugs return 404 with `noindex` in the HTML; the held record (`alt-f-coworking`) returns 404 on its very first request and looks the same as an unknown slug; single header, main and footer on desktop and mobile; repeat requests 404; all published project pages (at least 18) return 200 on their first request with exactly one `h1`; CRM parameterised routes (`/crm/leads/<id>`, `/crm/portfolio/<id>`, `/crm/portfolio/new`, `/crm/leads`) still return 307 to `/crm/login` with `X-Robots-Tag: noindex`. Portfolio behaviour is unchanged (the full work-story, archive and share-image suites pass).

### N1: inquiry form keyboard focus
- **Cause:** on a step change the focus effect focused `headingRef`, which at that moment still pointed at the OLD step's heading; the step content swaps through `AnimatePresence mode="wait"`, so that heading unmounted about 0.22 s later and focus fell to `<body>`. The old effect also moved focus to the heading when an error merely cleared, so typing in a field after an error could pull focus away.
- **Fix (`ProjectConfigurator.tsx`):** each heading carries `data-focus-key` (`step:<n>` or `outcome:<kind>`). A step change, an error appearing, or a result sets a pending focus key; focus moves only to a connected heading carrying that key, so the exiting heading can never take it. The move is attempted when the effect runs and again from a callback ref when the new heading mounts (whichever comes last), is skipped if the visitor has moved focus elsewhere on the page, and no longer happens when an error clears or while submitting.
- **Focus map, measured before and after (headless Chrome, full motion and reduced motion identical):**

| Situation | Before | After |
|---|---|---|
| Validation error on a step | first invalid field | first invalid field (unchanged) |
| Forward | `<body>` | new step heading |
| Backward | `<body>` | new step heading |
| Review step reached | `<body>` | review heading |
| While submitting | `<body>` | `<body>` (button disabled; transient, N5) |
| After a network error | review heading | review heading (unchanged) |
| After a server-side 422 | `<body>` | heading of the step with the problem |
| After success | thank-you heading | thank-you heading (unchanged) |

- **Tests (9 new in `contact.e2e.mjs`, replacing the earlier `todo`):** forward and backward moves in full and reduced motion (sampled every frame: never the old heading; never `<body>` where the focused control persists); validation error focus stays on the field; typing after an error keeps focus in the field; 422 returns to the right heading; network failure leaves focus in the form; success focuses the thank-you heading; focus the visitor moved elsewhere during the animation is not taken back; the focused heading is an `h2` with `tabindex="-1"` and names the form (screen-reader announcement preserved, one `h2` in the form). The suite is stable (three consecutive runs of 26 of 26).
- Keyboard navigation preserved: the existing keyboard-completion test passes unchanged.

## Git state
At the time of writing, before the checkpoint commit: HEAD `9b144ee` on `main`; nothing staged, committed, stashed, reset, cleaned or pushed. Working tree: **31 modified and 12 untracked** files. Modified (31): `next.config.ts`, `docs/PROGRESS.md`, `src/lib/seo.ts`, `tests/seo.test.ts`, the three service `page.tsx` files, `work/[slug]/page.tsx`, `src/app/not-found.tsx`, `ProjectConfigurator.tsx`, `SiteFooter.tsx`, `SiteHeader.tsx`, `section.tsx`, `PortfolioGrid.tsx`, and 17 service components. Untracked (12): `docs/B6_AUDIT.md`, this report, five `opengraph-image.tsx` files, `NotFoundContent.tsx`, `(site)/not-found.tsx`, and `contact`, `not-found` and `share-images` suites. (An earlier message quoted 13 untracked; the exact current listing is 12.)

## Safe to proceed?
Yes. Both closure items are fixed and measured, the full suite passes (166 of 166), and nothing regressed. Recommended next step: T08 (owner decisions pack).
