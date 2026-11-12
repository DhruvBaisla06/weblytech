# B6 audit: Service pages and website experience

**Date:** 2026-11-12. **Type:** audit only. No application code, configuration, schema, dependency or data was changed;
this file is the only thing created. **Starting point:** branch `main`, HEAD `9b144ee`, working tree clean, no stashes.

**Scope used.** B6 = the public website outside the 3D studio and outside the CRM: the three service pages, About, Contact
and the inquiry form, navigation and global components, the portfolio integration, SEO, accessibility, performance and
cross-browser quality. The 3D studio (B5) and CRM features (B7) are inspected only to draw the boundary and to check the
points where the website touches them.

**Method.** Real browser checks against a production build of HEAD served by `next start` on a free port, with
`DATABASE_URL`, `RESEND_API_KEY` and `INQUIRY_WEBHOOK_URL` emptied (so nothing is stored or sent). Database checks used a
throwaway in-memory PostgreSQL (PGlite) on a different port; the developer's database on 5433 and the running dev server on 3000
were not touched. Lighthouse 12.8.2 (simulated throttling, one run per route and form factor). Evidence from the B4 milestone is
reused where stated. Scripts and raw results live in the session scratchpad, not in the repository.

---

## A. Executive summary

**Overall B6 completion: about 70 percent (plausible range 65 to 75).** The percentage is a weighted judgement, not a count of
files (weights: service pages 25, technical/SEO/accessibility/performance 30, contact and forms 15, portfolio integration 12,
navigation and global 10, About 8). Features count as complete only where behaviour was exercised.

**Genuinely complete (verified):**
- All public routes exist, render, return correct status codes, have one `h1`, one `main`, no heading skips, no horizontal
  overflow at 1440 and 390 px (one exception, section E, E7), and no console errors or failed requests (warnings only).
- The three service pages are bespoke, content-rich pages with offerings, process, deliverables, FAQs, related work and interactive
  demos, labelled `Illustrative` where simulated. No invented statistics, testimonials, guarantees or results were found.
- Portfolio integration: archive, filters, URL state, project pages for all 18 published records, held and unpublished records
  excluded, work types separated, no unapproved media (B4 evidence plus this audit).
- Inquiry pipeline: client validation, server validation, honeypot, time trap, origin check, rate limiting, honest "not sent" and
  error states, lead persistence to PostgreSQL in one transaction.
- With a real domain configured: sitemap (26 URLs), robots, canonical URLs and indexable robots meta are correct.
- Automated checks at HEAD: typecheck, lint, 169 unit and integration tests, and (B4, same application code) 120 of 120 browser tests.

**Partially complete:**
- Accessibility: Lighthouse 92 to 97 on every page; colour contrast fails systemically (not only the two items already listed).
- SEO: the share image URL is wrong on every page (section E, E1); production indexing is off until a domain is configured.
- About page: exists and is accurate but thin (no portfolio references, no working process, no brand story).
- Contact: strong form, but email delivery is unconfigured and the form has no browser-level automated test.
- Navigation: works with no dead links, but breadcrumbs, dropdowns and social links do not exist.

**Missing or blocked by the owner or external services:** production domain and `NEXT_PUBLIC_SITE_URL`, email provider and the
webly.in versus weblytech.in inbox decision, approved portfolio media, owner confirmation of service claims that go beyond the
portfolio PDF, 3D asset licensing records (B5), and testing in real Safari.

**Not complete.** B6 is ready for implementation but cannot be considered complete.

---

## B. Route-by-route audit

Legend: Complete, Partial, Missing, Blocked, Not tested. "Works" means rendered correctly in a browser with no console errors
or failed requests (the homepage's three console warnings are noted separately). "Mobile" means no overflow and no errors at
390 px; a fresh visual review of each page at mobile size was not repeated in this audit (earlier milestones reviewed them).

| Route | Exists | Works | Desktop | Mobile | Content | SEO | Status |
|---|---|---|---|---|---|---|---|
| `/` | Yes | Complete | Complete | Complete (lite fallback) | Complete | Partial (E1) | Partial |
| `/services/digital-engineering` | Yes | Complete | Complete | Complete | Partial (E18) | Partial (E1) | Partial |
| `/services/content-studio` | Yes | Complete | Complete | Complete | Partial (E18) | Partial (E1) | Partial |
| `/services/growth-lab` | Yes | Complete | Complete | Complete | Partial (E18) | Partial (E1) | Partial |
| `/work` | Yes | Complete | Complete | Complete | Complete | Partial (E1) | Partial |
| `/work/[slug]` (18 published) | Yes | Complete | Complete | Complete | Complete (no media, by rule) | Partial (E1) | Partial |
| `/work/[slug]` unknown or held slug | Yes | Partial (E2) | Complete | Complete | Complete | Partial | Partial |
| `/about` | Yes | Complete | Complete | Complete | Partial (E9) | Partial (E1) | Partial |
| `/contact` | Yes | Complete | Complete | Partial (E7) | Complete | Partial (E1) | Partial |
| `/privacy` | Yes | Complete | Complete | Complete | Partial (legal fields unset) | Partial (E1) | Partial |
| `/crm` and children | Yes | Complete (redirect to login) | Not tested | Not tested | Not in B6 | Complete (noindex) | Not tested |
| `/crm/login` | Yes | Complete | Complete | Complete | n/a | Complete (noindex) | Complete |
| `/api/inquiry` | Yes | Complete | n/a | n/a | n/a | n/a | Complete |
| `/api/cron/digest`, `/api/cron/outbox` | Yes | Complete (401 without secret) | n/a | n/a | n/a | n/a | Complete |
| `/sitemap.xml`, `/robots.txt` | Yes | Complete | n/a | n/a | n/a | Blocked (needs domain) | Blocked |
| `/opengraph-image` (share cards) | Yes (hashed URL only) | Partial (E1) | n/a | n/a | n/a | Partial | Partial |
| Not-found (`/does-not-exist`) | Yes | Complete (404) | Complete | Complete | Complete | Complete | Complete |

Route inventory (from `src/app`): `(site)` with `/`, three service pages, `/work`, `/work/[slug]`, `/about`, `/contact`,
`/privacy`; `crm` with login, dashboard, leads, lead detail, lead export, tasks, proposals, portfolio (list, new, detail),
settings; `api` with inquiry, cron digest, cron outbox; `sitemap.ts`, `robots.ts`, `icon.svg`, `opengraph-image` routes for the
root and each service, `error.tsx` (site, crm, global), `not-found.tsx`. Deliberately no root `loading.tsx` (documented
decision). No additional unexpected routes.

Per-route facts measured by the crawl (desktop 1440 x 900 and mobile 390 x 844, 33 routes):
- Status: all expected 200; `/crm`, `/crm/leads`, `/crm/portfolio` redirect (307) to `/crm/login` with `X-Robots-Tag: noindex`.
- Keyboard: 25 to 45 tab stops per page reached, all focusable controls named, every stop shows a focus indicator except one
  (E16).
- Internal link crawl: 30 unique internal links collected from all pages, all return 200. Hash links all resolve.
- Reduced motion (OS setting): no infinite CSS animations running on any route. The homepage keeps its interactive 3D scene
  with the intro skipped (documented behaviour); the intro skip itself was not re-verified here.
- External links: Instagram links on project pages were not fetched (Not tested).

---

## C. Feature checklist

Status key: **Verified** (exercised), **Implemented, untested**, **Partial**, **Not implemented**, **Blocked**.

### Homepage (website layer; the 3D studio is section D)
| Item | Status | Evidence |
|---|---|---|
| Studio hero with copy, CTAs, department switcher | Verified | studio e2e 15 of 15 (B4, HEAD) |
| Sections below the hero (departments, integrated approach, work, process, close) | Verified | crawl: one `h1`, no placeholders, no overflow |
| Honest portfolio teaser (labelled work, no media) | Verified | `/` links resolve; copy reviewed |
| Metadata | Partial | title, description, canonical, OG present; share image URL broken (E1) |
| Console | Partial | 3 warnings: `THREE.Clock` deprecation, ANGLE shader precision note, and an intermittent "CSS preloaded but not used" (E15). No errors. |

### Service pages (all three)
| Item | Digital Engineering | Content Studio | Growth Lab |
|---|---|---|---|
| Hero and proposition | Verified | Verified | Verified |
| Offerings with deliverables | Verified (6) | Verified | Verified |
| Process | Verified (5 steps) | Verified | Verified |
| Deliverables, FAQs | Verified | Verified | Verified |
| Interactive demos | Verified (code editor, terminal, architecture, previews) | Verified (calendar, editing timeline, design studio, formats) | Verified (funnel calculator, ad test, dashboard, pipeline; `Illustrative` label) |
| Related work (real records) | Verified | Verified | Verified |
| Inline inquiry form | Not implemented (CTAs lead to `/contact?service=...`) | same | same |
| Expected positioning topics present | Partial: web, apps, software, e-commerce, product engineering present; business automation is covered inside "Custom software" ("automations that remove manual work") and the inquiry options, not as its own offering | Partial: social, strategy, shoots, reels, editing, design present; platform list adds TikTok and LinkedIn | Partial: Meta, Google, lead gen, performance, testing, CRO present |
| Accessibility | Partial (Lighthouse 92: E3, E4, E5) | Partial (96: E3, E5, E16) | Partial (97: E3, E5) |
| SEO | Partial (E1; JSON-LD checked on Growth Lab only) | Partial | Partial |

### About and Contact
| Item | Status | Evidence |
|---|---|---|
| About: positioning, principles, three departments, engagement models, CTA | Verified | rendered, no errors |
| About: brand story, working process, portfolio references | Not implemented | page has none (E9) |
| About: copy lives in `src/content` | Partial | copy is inline in the page file; convention says content lives in `src/content` (E9) |
| Contact: eight-step configurator, step validation | Verified | browser run: empty step blocked, short description rejected, bad email and missing consent blocked |
| Contact: server validation, honeypot, 3 s time trap, origin check, size cap, rate limit | Verified | live API probes: 403, 400, 400, 422, 429 as designed |
| Contact: honest success and failure states | Verified | demo mode shows "not sent"; network failure and a 503 show an error, never success |
| Contact: details on the page | Partial | email and phones appear only in the footer, not beside the form |
| Contact: mobile usability | Partial | 3 px horizontal overflow on the review step at 390 px (E7) |
| Contact: browser-level automated test | Not implemented | only pointer-target and unit and API tests touch it (E8) |
| Privacy notice | Partial | exists; legal entity, address and retention are unset and flagged on the page |

### Navigation and global components
| Item | Status | Evidence |
|---|---|---|
| Header: logo, six flat links, sound and motion toggles, CTA | Verified | all links 200; mobile menu suite (B4) |
| Mobile navigation (modal, focus trap, Escape) | Verified | navigation e2e 9 of 9 (B4) |
| Dropdowns | Not implemented | header is a flat list of six links (probably appropriate) |
| Footer: departments, studio links, contact email, phones, privacy | Verified | links 200, `mailto:` and `tel:` well-formed |
| Social links | Not implemented | no company Instagram handle in the portfolio PDF; field is empty by design |
| Breadcrumbs | Not implemented | none anywhere |
| Logo accessible name | Partial | label mismatch still present (E5) |
| Design tokens, shared buttons, layout primitives | Verified | used consistently across pages |

### Portfolio integration (B4 evidence reused, plus this audit)
| Item | Status |
|---|---|
| Archive, filters, URL state, reload keeps filter, deep link | Verified |
| Counts correct, including with a populated database and mixed work types | Verified (B4) |
| Project pages for all 18 published slugs | Verified (200, one `h1`) |
| Held record (ALT.F) and unpublished drafts excluded | Verified (B4 database scenarios; `/work/alt-f-coworking` is not rendered) |
| Images and videos | Not applicable: zero approved media, zero `img` or `video` elements on any route |
| External links | Not tested |
| Work story on `/work` | Verified (B3, B4) |

---

## D. Homepage and the B5 boundary

**Already implemented (do not rebuild in B6).** The homepage is not a placeholder: a complete React Three Fiber studio is in the
repository and passes its browser suite.
- Integration: three 0.186, @react-three/fiber 9, @react-three/drei 10, code-split with `next/dynamic` (client only), demand
  frame loop with a render scheduler and a performance step-down.
- Three studio environments: `EngineeringSet`, `ContentStudioSet`, `GrowthLabSet`, plus a shared environment, lighting controller,
  camera, motion director and pointer hit zones, all driven from one config and one interaction store.
- 3D assets: 12 GLB files under `public/models` (engineering 5, content 2, growth 2, shared 3) plus textures and an HDRI, wired
  through replaceable asset slots with procedural fallbacks. They are tracked in git (initial commit).
- Interactions: hover and focus per department, camera move and lock, switcher with keyboard operation, click-through to
  `/services/...`, sound (muted by default).
- Fallbacks: a WebGL-free responsive studio for small screens, no WebGL, errors and opt-out; an error boundary; a loading screen.
- Reduced motion: honoured (OS and in-site toggle), intro skipped.
- Verified by the studio browser suite (15 of 15, run again in B4 at the same application code) and the isolated 120 of 120 run.

**Planned or still open for B5 (not B6):**
- Asset licensing: the owner's licensing block is preserved. None of the 12 GLB files carries a licence, author or source field;
  `docs/3D_ASSET_MANIFEST.md` records that the names exist in the CC0 Poly Haven catalogue but the block stays until each model
  has documented rights.
- Photorealism: the manifest and `docs/PROGRESS.md` describe the scenes as procedural plus these models, "not photoreal at close
  range". Remaining art direction is B5 work.
- Performance on real GPUs: untested here (headless software rendering). Measured in this audit with Lighthouse in headless
  Chrome: homepage desktop performance **63** (total blocking time 1.7 s, dominated by two scripts of 1.3 s and 0.9 s that were not individually
  attributed but are most likely the three.js and scene bundles); mobile 82 (TBT 407 ms). By design these are not to be "fixed" just to improve a score.

---

## E. Technical issues

Severity: Critical, High, Medium, Low. "Blocks B6" means B6 cannot be called complete until it is resolved or explicitly accepted.

| ID | Issue | File or component | Evidence | Severity | Recommended fix | Blocks B6 |
|---|---|---|---|---|---|---|
| E1 | Share image URL is wrong on every page: `og:image` and `twitter:image` point at `/opengraph-image` and `/services/<dept>/opengraph-image`, which return **404**. The real images exist at content-hashed URLs (for example `/opengraph-image-12o0cb`, 200 `image/png`, 77 KB). Reproduced with a real-domain build too. | `src/lib/seo.ts` (`DEFAULT_OG`, `image` param), service `page.tsx` files, the `opengraph-image.tsx` files | `curl` of each `og:image` URL: 404; hashed URLs: 200 | High | Stop hard-coding the path; let the file convention supply the (hashed) URL, or read it from the generated metadata. Add a test that fetches every `og:image`. | Yes |
| E2 | The first request to an unknown or held `/work/<slug>` returns HTTP **200** with the not-found UI (soft 404, two `main` landmarks); later requests return 404. The page does carry `noindex`. | `src/app/(site)/work/[slug]/page.tsx` (`notFound()` after the shell streams under Cache Components) | `curl` on fresh slugs: 200, 404, 404; browser first request 200 and 2 `main` | Medium | Return the 404 status before streaming (resolve the project before the shell, or restrict `dynamicParams`), and remove the nested `main`. Test first-request status. | Yes |
| E3 | Colour contrast fails systemically (WCAG AA 4.5:1). Lighthouse counts per page at desktop: footer on every page at 4.05:1 (6 elements); `/work` filter counts 3.48:1 (3); Digital Engineering about 11 page-specific failures (down to 2.61:1) on top of the shared footer ones; Content Studio about 8 down to 2.60:1; Growth Lab about 8 down to 2.88:1. The two items already on the follow-up list are a subset. | `PortfolioGrid.tsx`, `SiteFooter.tsx`, shared `text-cream-100/40..45`, `text-navy-900/40`, `text-white/40` utilities, demo components under `components/services/*` | Lighthouse `color-contrast` JSON, all routes | High | Raise the opacity tokens used for body-size text to at least 4.5:1 (a shared token fix clears the footer and most demos); review demo mock-UI text individually. Re-run Lighthouse and axe. | Yes |
| E4 | `aria-label` on a `<pre>` (no valid role) in the engineering code-editor demo. | `components/services/engineering/CodeEditor.tsx` (`pre.overflow-x-auto`) | Lighthouse `aria-prohibited-attr`, accessibility 92 on `/services/digital-engineering` | Medium | Give the element a valid role (for example `role="region"` with the label) or label a wrapper. | Yes |
| E5 | Header logo link: accessible name "Webly Tech home" does not contain the visible text as the checker reads it (monogram "W" plus "Webly Tech"). **Still present.** | `components/layout/SiteHeader.tsx` | Lighthouse `label-content-name-mismatch` on all 16 runs | Medium | Make the accessible name start with the exact visible text and verify in the accessibility tree. | Yes |
| E6 | Mobile LCP is 2.9 to 3.4 s on **every** route (not only `/work`): home 3.37, engineering 3.15, content 3.33, growth 3.17, work 3.18, about 2.88, contact 3.00, project 2.87 s (simulated 4x CPU, 1.6 Mbps). The LCP element on `/work` and the homepage is text (intro paragraph, hero `h1`), not an image. Desktop LCP is 0.6 to 0.7 s. | site-wide render path | Lighthouse | Medium | Treat as the separate performance task already recorded: measure what delays first contentful text (font swap, render-blocking CSS, hydration) before changing anything. | No |
| E7 | Contact form overflows horizontally by 3 px at 390 px on the review step (the grid track grows to 377 px against a 358 px content box). Not present on earlier steps or on first load. | `components/contact/ProjectConfigurator.tsx` review step and the page grid | browser measurement | Low | Add `min-w-0` to the right grid item and find the min-content-wide element on the review step. | Yes (small) |
| E8 | No browser-level test of the inquiry form (steps, validation, honest states). Behaviour was verified manually in this audit with a throwaway script. | `tests/e2e` | none exists for `ProjectConfigurator` | Medium | Add a committed browser suite using a stubbed `/api/inquiry`. | Yes |
| E9 | About page is thin and partly out of convention: no brand story, working process or portfolio references; copy is inline rather than in `src/content`. The intro opens with a comparison ("Most businesses hire a developer, a content agency and an ads specialist separately, then spend months..."), the same kind of comparative statement the owner asked to remove from the homepage. The principle "Our claims are ones a client has agreed we can make" sits beside client names whose permission the inventory marks as the owner's responsibility (Omaxe explicitly flagged). | `src/app/(site)/about/page.tsx` | page source | Medium | Owner decision on the comparative line and the claim; then move copy to `src/content`, add process and a portfolio pointer using only existing records. | Yes (content) |
| E10 | Email domain unconfirmed: the portfolio PDF lists `contact@webly.in`; the website is `weblytech.in`. Both are used as defaults. Not changed. | `src/content/site.ts` (`contactDefaults`) | `mailto:contact@webly.in` on every page | Medium | Owner to confirm which inbox is monitored. | Yes (owner) |
| E11 | Email delivery is not configured. With a database, a submitted inquiry is stored (verified: 1 lead, 1 submission, 2 email-log rows in `SKIPPED`), but nothing is emailed; without a database or channel the form reports "not sent". Real delivery needs a provider, sender domain and `DATABASE_URL`. | `lib/server/email/*`, `lib/server/delivery.ts` | live API and database probes | Medium | Configure in the deployment milestone (W2); test delivery with a real inbox. | Blocked (external) |
| E12 | Production indexing is off until `NEXT_PUBLIC_SITE_URL` is set: robots is `Disallow: /`, the sitemap is empty and every page is `noindex`. This is correct behaviour (verified); with a domain set the sitemap lists 26 URLs and robots allows crawling. | `src/lib/seo.ts` | crawl and real-domain build | Low | Set the domain at deployment. | Blocked (external) |
| E13 | Breadcrumbs, header dropdowns and social links are not implemented (the audit brief lists them as things to check). The header is a flat six-link list; no company social handle exists in the source material. | `SiteHeader`, `SiteFooter` | code | Low | Owner decision: add breadcrumbs on project pages only; no dropdowns needed; social links when a handle exists. | No |
| E14 | Structured data was found on the Growth Lab page (one `ld+json` block; the other service pages were not checked individually) and not on the homepage, `/work`, or a project page (for example Organization is absent). | `pageMetadata` / page files | one `ld+json` block on Growth Lab; none on `/`, `/work`, `/work/syncfit` | Low | Add Organization data from existing site config once the domain and contact details are confirmed. | No |
| E15 | Console warnings on the homepage: `THREE.Clock` deprecation (react-three-fiber), an ANGLE shader precision note, and an intermittent "CSS preloaded but not used" warning (most likely a route CSS chunk prefetched through the header's Work link; the cause was not isolated). The first two are filtered in the browser tests. No console errors anywhere. | studio scene; route prefetch | crawl | Low | None needed beyond tracking the library warnings. | No |
| E16 | The Content Studio headline demo input has no focus outline; focus is shown only by the border changing from 20 percent to full navy. A visible change exists but it is a weak indicator. | `components/services/content/*` | focus-style comparison | Low | Use the global focus ring or add one. Confirm manually. | No |
| E17 | Messaging is not uniform: homepage `h1` "We build what moves business.", site tagline and homepage title "We Build Digital Products That Dominate.", contact `h1` "Let's build what moves your business.", and the hard-coded share-card alt text. | `content/site.ts`, `lib/seo.ts`, page headings | page text | Low | Owner decision on one headline system. | No |
| E18 | Service copy goes beyond the portfolio PDF and needs owner confirmation under the no-invented-claims rule. The PDF lists social media management, performance marketing, Meta ads, content strategy, brand shoots and reels, and web apps and software. The pages add mobile apps, e-commerce, Google Ads, TikTok and LinkedIn, process promises (a live shared dashboard, weekly optimisation notes, monthly reviews, platform-reported and CRM-verified numbers reported separately, performance budgets on every project) and a technology list. None are results or guarantees, and the Growth Lab FAQ explicitly refuses guarantees. | `src/content/services.ts`, `content/departments.ts` | copy review | Medium | Owner to confirm each service and process claim, or trim to what the company will stand behind. | Yes (owner) |
| E19 | Browser coverage: the story work was verified in Chromium, Firefox 142 and WebKit 26 (B4); the homepage, service pages, About, Contact and form were verified in Chromium only. Real Safari is not available. | n/a | n/a | Medium | Run the route smoke suite and form flow in Firefox and WebKit (with the documented CSP workaround for WebKit over plain HTTP). | No |
| E20 | Portfolio data items still unconfirmed in the inventory: naming permission (Omaxe explicitly), correct reel links for Everyday Fitness, Fitfuel and The Vault, World of Wellness reel reuse, template "Objective and Direction" copy, ALT.F hold. | `docs/PORTFOLIO_INVENTORY.md` | inventory | Medium | Owner confirmations; no code change. | Yes (owner) |

---

## F. Missing work (remaining for B6)

1. Fix the share image URLs and add a test that fetches every `og:image` (E1).
2. Fix the first-request soft 404 and the duplicate `main` on unknown project slugs (E2).
3. Raise text contrast to AA across the footer, filter counts and the service-page demos (E3).
4. Fix the `aria-label` on the code `pre` (E4) and the header logo label (E5).
5. Fix the mobile review-step overflow (E7).
6. Add a committed browser suite for the inquiry form with a stubbed endpoint (E8).
7. Expand the About page from existing records only, after owner decisions (E9, E17).
8. Owner decisions and confirmations: email domain (E10), service and process claims (E18), portfolio items (E20), headline system (E17).
9. Run the route smoke suite and form flow in Firefox and WebKit (E19).
10. Record and, separately, investigate the site-wide mobile LCP (E6); structured data and optional breadcrumbs (E13, E14).
11. Externally blocked, not B6 code: production domain, email provider, approved media, 3D asset licences.

---

## G. Recommended implementation sequence

Small, independently testable tasks. Effort: Small (under half a day), Medium (about a day), Large (several days).

| ID | Objective | Files or routes | Depends on | Acceptance criteria | Tests | Effort |
|---|---|---|---|---|---|---|
| B6-T01 | Correct share image URLs | `src/lib/seo.ts`, service pages, root layout metadata | none | every page's `og:image` and `twitter:image` returns 200 `image/png` at its real URL, absolute when a domain is set | new test fetching each URL from a production build; SEO unit tests | Small |
| B6-T02 | Return a real 404 status for unknown and held slugs | `work/[slug]/page.tsx`, not-found state | none | first and later requests return 404; one `main`; held and draft slugs identical | browser test of first-request status; existing work suites | Medium |
| B6-T03 | Shared text-contrast fix (footer, filter counts, opacity tokens) | `globals.css` tokens, `SiteFooter.tsx`, `PortfolioGrid.tsx` | none | Lighthouse `color-contrast` passes on `/work`, `/about`, `/contact`, footer everywhere | Lighthouse before and after; targets and smoke suites | Medium |
| B6-T04 | Service-page demo contrast and `pre` role | `components/services/{engineering,content,growth}/*` | T03 | `color-contrast` and `aria-prohibited-attr` pass on all three service pages; look unchanged | Lighthouse and a focused axe run per page | Medium |
| B6-T05 | Header logo accessible name | `SiteHeader.tsx` | none | `label-content-name-mismatch` passes; name still announces "home" | Lighthouse, accessibility tree check | Small |
| B6-T06 | Contact review-step overflow | `ProjectConfigurator.tsx`, contact grid | none | no horizontal overflow at 320, 360, 390 and 768 px on every step | browser measurement on each step | Small |
| B6-T07 | Browser suite for the inquiry form | `tests/e2e/contact.e2e.mjs` | none (benefits from T06) | validation, success (stubbed), server error, network failure, honest demo state, keyboard flow, mobile | the suite itself, in `npm run test:e2e` | Medium |
| B6-T08 | Owner decisions pack | none (document only) | none | owner answers E9, E10, E17, E18, E20 | n/a | Small |
| B6-T09 | About page content and structure | `about/page.tsx`, new `src/content/about.ts` | T08 | process and portfolio pointer added from existing records only; no comparative or unverified claims; copy in content file | smoke suite, copy review | Medium |
| B6-T10 | Service-page claim review | `src/content/services.ts`, `departments.ts` | T08 | each claim confirmed or removed; positioning topics from the brief covered or deliberately omitted | copy review; smoke suite | Small |
| B6-T11 | Cross-browser pass for core routes and the form | test shims (no app code) | T06, T07 | all routes and the form flow pass in Firefox and WebKit, or failures are reported | existing suites run through the shim | Medium |
| B6-T12 | Optional polish: breadcrumbs on project pages, Organization structured data, headline consistency, Content Studio input focus ring | project page, `pageMetadata`, demo input | T08, domain | each item verified on its own | Lighthouse SEO and accessibility | Medium |
| B6-T13 | Mobile LCP investigation (separate performance task) | measure first | none | the cause of late first text is identified with traces; any change is measured against the figures in E6 | Lighthouse, three runs per route | Medium |

Suggested order: T01, T02, T05, T06 (quick fixes), then T03, T04, T07, then T08 through T11, then T12 and T13.

---

## H. Final assessment

- **B6 completion:** about 70 percent.
- **Confidence:** medium to high for the pages, form and portfolio (all exercised in a browser or against the API); medium for
  accessibility and performance (one Lighthouse run per route and form factor, simulated throttling); low for cross-browser
  beyond the story (Chromium only for most routes).
- **Exact blockers to calling B6 complete:** E1 (share images 404), E2 (soft 404 status), E3 (systemic contrast), E4 and E5
  (accessibility defects), E7 (mobile overflow), E8 (no form test), plus owner decisions E9, E10, E18, E20. Externally
  blocked and outside B6 code: domain, email provider, approved media, 3D asset licences.
- **Ready for implementation:** yes. Every item above is specified, independent and testable. Tasks T01 to T07 need no owner
  input.
- **Can B6 be considered complete:** no.

### Commands run for this audit (exact results)

| Command | Result |
|---|---|
| `git branch --show-current`, `git rev-parse --short HEAD`, `git status --short` | `main`, `9b144ee`, clean (0 entries); no stashes |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0, no warnings |
| `npx vitest run` | 13 files, 169 of 169 tests pass |
| Production server of HEAD on port 3171 (`next start`, no database, no email) | started; 33 routes crawled at 1440 x 900 and 390 x 844 |
| Crawl script (status, metadata, headings, links, overflow, console, requests, keyboard, reduced motion) | all routes 200 except the intended 404s; no console errors; findings in sections B and E |
| Internal link crawl | 30 links, 30 return 200 |
| Inquiry API probes (cross-origin, invalid JSON, honeypot, too fast, invalid fields, rate limit, valid) | 403, 400, 400, 400, 422, 429 and (fresh server) 200 `{"ok":true,"delivered":false,"mode":"demo"}` |
| Inquiry with a throwaway PostgreSQL (migrated, in memory, port 5543) | 200 `{"delivered":true,"stored":true}`; 1 lead, 1 submission, 2 email logs `SKIPPED` |
| Same endpoint after stopping that database | 503 "We could not save your inquiry right now. Nothing was sent."; server log "database unreachable" |
| Inquiry form driven in a browser (validation, demo success, network failure, 503, mobile) | 17 of 18 checks pass; the failure is the 3 px overflow (E7) |
| Real-domain build in an isolated copy (`NEXT_PUBLIC_SITE_URL` set) | robots allows crawling, sitemap 26 URLs, canonicals absolute, `index, follow`; `og:image` URL still 404 (E1) |
| `curl` of each `og:image` and of the hashed image routes | unhashed 404; hashed 200 `image/png` |
| Fresh-slug probe on `/work/<unknown>` (curl and browser) | first request 200, later 404 (E2) |
| Lighthouse 12.8.2 on 8 routes, mobile and desktop (16 runs) | performance 82 to 95 mobile, 63 to 100 desktop (homepage desktop 63); accessibility 92 to 97; best practices 100 (one informational source-map note on the homepage); SEO 66 on every run because the build is not indexable (expected); layout shift 0 everywhere |

**Reused evidence (B4, same application code, 2026-11-12):** full browser suite 120 of 120 at HEAD with the per-file runner
(demos 20, errors 6, navigation 9, smoke 31, studio 15, targets 27, work-story 12); isolated run 120 of 120; Firefox and WebKit
results for the story; populated-database scenarios for `/work`; bundle comparison. No application code has changed since
(`9b144ee` adds the test runner and documents only).

**Previously documented follow-up issues, re-verified:**
1. Portfolio filter count label contrast 3.48:1: **still present** (three elements on `/work`).
2. Footer low-opacity text 4.05:1: **still present**, on every page.
3. Header logo accessible-label mismatch: **still present**.
4. `/work` mobile LCP: **still present** (3.18 s in this run) and **not specific to `/work`**: every route measures 2.9 to 3.4 s on mobile.

Items added by this audit that were not on the follow-up list: E1, E2, E4, E7, E8, the wider scope of E3, and E9 to E20.
