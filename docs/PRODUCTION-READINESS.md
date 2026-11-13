# Production readiness report

Date: 2026-10-28 · Next.js 16.4.3 · React 19.3 · Node 22.12+

## Verdict

**Technically ready to deploy. Not yet ready to launch publicly as a business site.** The code, build, security posture
and SEO plumbing are in place and verified. Launch still depends on business inputs only the owner can supply: a domain,
an inquiry delivery channel, real portfolio content and a legal review of the privacy notice.

## Verified

Checked by running code, not by reading it.

| Area | Result | How it was verified |
|---|---|---|
| Type check, lint | Pass, 0 problems | `npm run typecheck`, `npm run lint` |
| Tests | 49 passing | `npm run test`: schema, rate limit, delivery and config checks, route gates, analytics consent, site URL resolution, portfolio integrity |
| Production build | Pass; 26 routes prerendered, only `/api/inquiry` dynamic | `npm run build` |
| Direct load, refresh, back/forward | Pass on all 9 page types | Headless Chromium against `next start` |
| Unique titles and canonical URLs | Pass, all unique and absolute | Rendered `<head>` inspection |
| Open Graph / Twitter | Present on every page; service pages have their own 1200×630 cards | Rendered `<head>`, PNG routes return 200 |
| `robots.txt` / `sitemap.xml` | Correct; previews blocked; placeholder case studies excluded and `noindex` | Fetched from the production server |
| Content without WebGL or JavaScript | Headlines, service copy, FAQs and links present | JavaScript-disabled browser and raw HTML |
| Hydration errors | None on any route | Production and dev runs with DevTools exception capture |
| Layout shift (CLS) | 0.000 on all 9 routes, two consecutive runs | Fresh browser context per route, full-page scroll |
| Security headers | CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy; no `X-Powered-By` | Response headers |
| CSP compatibility | 0 violations, including the 3D studio and form submission | DevTools log capture |
| Inquiry abuse gates | Cross-origin/no-origin 403, oversize 413, honeypot/too fast 400, invalid 422, 6th request per 10 min 429 | Tests and live requests |
| No false success | Failing delivery returns 502 and shows "not sent" | Tests and mock CRM |
| Webhook signing | HMAC verified | Tests |
| Secrets | None in source; all credentials are server-only env vars | Pattern search; `NEXT_PUBLIC_` audit |
| Dependencies | 0 known vulnerabilities (`npm audit`); every runtime dependency used | `npm audit`, import scan |
| Memory | JS heap 16 → 19 MB over 5 studio mount/unmount cycles | DevTools heap usage after GC |
| Accessibility basics | One h1 per page; visible focus on all header controls; no unnamed controls; no duplicate IDs | DOM audit |
| Responsive | No horizontal overflow; phone portrait and landscape get the lightweight studio; tablet gets 3D with touch | Viewport matrix |
| Fallbacks | WebGL disabled shows the lightweight studio; a missing GLB falls back to the stand-in model | Chromium with WebGL off; deliberately broken asset |

### Measured weights (initial JavaScript referenced by each page's HTML, gzipped)

| Page | Initial JS |
|---|---|
| About, privacy, case study | ~182–188 KB |
| Service pages, work, contact (interactive demos) | ~235–241 KB |
| Homepage | ~285 KB, plus the 3D scene chunk (~301 KB) loaded after hydration |

These are byte counts, not performance scores. **No Lighthouse or Core Web Vitals field data has been measured.**
Largest-paint times of about 0.2–0.8 s were seen in an unthrottled headless desktop browser. They do not represent real devices.

## Changes made in this audit

- Fixed a hydration error on case-study pages: a breadcrumb `<nav>` inside a `<p>`.
- Removed a route-level loading fallback that streamed ahead of every page and caused up to 0.3 layout shift.
- Reserved space for the studio's department switcher, and made the intro animations transform-only, removing homepage shift.
- Replaced GSAP and Framer Motion on content pages with IntersectionObserver and CSS, about 50 KB gzipped less there.
- Added metadataBase, canonical URLs, Open Graph and Twitter cards, per-service share images, sitemap, robots, a brand icon and a 404 title.
- Added security headers and a production CSP. Removed `X-Powered-By`.
- Added a test suite with vitest, and upgraded it to v5 to clear the advisories it brought in.
- Set Node 22.12+ in `engines` and `.nvmrc`.
- Phone landscape now gets the lightweight studio. Contact shadows ground the 3D furniture. Focus cameras were reframed.
  Failed model URLs are fetched only once.

## Remediation pass (2026-10-29)

- **Git:** initialised a local repository on `main` with one initial commit. There is no remote and nothing has been pushed.
- **Site URL:** `NEXT_PUBLIC_SITE_URL` is validated (absolute https, normalised to the origin). A localhost fallback is
  never indexable, and the build warns when no production URL is set. Covered by `tests/seo.test.ts`.
- **Inquiry delivery:** root cause of "not delivered" is that no channel is configured (honest demo mode). Partial or
  invalid configuration is now detected and logged by variable name only. Added `npm run inquiry:test` for live checks.
- **Portfolio:** added `clientApproval`, integrity tests (`tests/portfolio.test.ts`) and `docs/PORTFOLIO-CHECKLIST.md`.
  A sweep found no testimonials, client names or metrics to remove.
- **Privacy:** measured actual behaviour (no cookies, no third-party requests). Rewrote `/privacy` with visible
  "to be confirmed" flags, and added `docs/PRIVACY-DATA-INVENTORY.md`.
- **3D assets:** added five more swap slots and `docs/STUDIO-ASSET-INVENTORY.md`, a prioritised list of 17 props.

## CRM and portfolio build (2026-10-29, later the same day)

- **Portfolio:** replaced the 7 template placeholders with the 19 brands from the company portfolio PDF (client work,
  services, Instagram links). Work-type labels (client / concept / capability) and 5 category filters. `docs/PORTFOLIO_INVENTORY.md`.
- **Database:** PostgreSQL + Prisma 7.10, 15 models, one migration, idempotent seed.
- **CRM** at /crm: database sessions, scrypt passwords, lockout, roles, audit log; dashboard, table + Kanban pipeline,
  lead detail (timeline, follow-ups, proposals, delivery log with retry), follow-ups, proposals, portfolio CMS
  (publish, feature, reorder, media with approval, verified results, import), settings, users, CSV export.
- **Inquiries:** stored first in one transaction (idempotent submission id, repeat inquiries merged into the open lead),
  then team notification + prospect confirmation from a durable outbox with retries and logged provider responses.
- **Verified:** 70 tests (including 9 integration tests on real Postgres via PGlite), production build, and a browser
  run on the production server: submit → login → stage → call → follow-up → proposal (auto-advances to Proposal sent) →
  board → CSV → logout (export then returns 401); publish/unpublish reflected on /work immediately; no horizontal overflow
  at 390px.

## Still incomplete (requires the owner)

1. **Production database.** Create a managed PostgreSQL, set `DATABASE_URL`, run migrations and the seed, create the
   first admin (`docs/ENVIRONMENT_SETUP.md` §2). Until then the CRM is unavailable and inquiries fall back to direct delivery.
2. **Email delivery.** Verify `weblytech.in` as a sending domain in Resend, set `RESEND_API_KEY` and `INQUIRY_EMAIL_FROM`
   (proposed `contact@weblytech.in`), set the notification inbox (`contact@weblytech.in`), then run `npm run inquiry:test` against the live
   site. **No email has been sent for real yet.** Details and the DNS requirements: `docs/DEPLOYMENT.md`, "Email for contact@weblytech.in".
3. **Domain and launch authorisation.** The canonical address is `https://www.weblytech.in` (approved, OD-01). Set `NEXT_PUBLIC_SITE_URL`,
   make the apex `weblytech.in` redirect to www with a permanent redirect in Vercel Domains, and keep `SITE_INDEXING` **unset** until the
   owner authorises public launch (`docs/DEPLOYMENT.md`, "Indexing gate"). The currently deployed site was built before this gate existed.
4. **Portfolio corrections and media.** Resolve the PDF inconsistencies and supply original media with approvals
   (`docs/PORTFOLIO_INVENTORY.md`).
5. **Privacy notice.** Fill in `site.legal` and get a qualified legal review (`docs/PRIVACY-DATA-INVENTORY.md`).
6. **3D models.** The studio uses procedural stand-ins and is not photorealistic (`docs/STUDIO-ASSET-INVENTORY.md`).
7. **Remote repository.** Provide a private repository URL before anything is pushed.

## Known limitations

- **Real-device performance unmeasured.** All 3D testing used a software renderer, and GPU and frame rate on real
  phones and laptops have not been measured. The scene adapts its quality tier and stops rendering when idle.
- **Rate limiting is per instance.** On serverless hosts it is a speed bump; use platform rate limiting or a shared store.
  Inquiry duplicates are additionally prevented in the database (idempotency key + merge), and CRM logins also lock the
  account after 5 failures (stored in the database).
- **Unknown /work slugs** stream a not-found page with status 200 and `noindex` on the very first request, then 404.
- **Scheduled retries are daily on Vercel Hobby.** Most emails are sent immediately; failed ones wait for the daily job
  or a manual "Retry".
- **CSP allows inline scripts.** Next.js's inline bootstrap needs `'unsafe-inline'` unless pages move to nonce-based CSP,
  which forces dynamic rendering. Other sources are locked to the site's own origin.
- **Library warnings.** In the browser console, React Three Fiber 9.8 logs a `THREE.Clock` deprecation notice, and
  Windows graphics drivers may log a shader precision note. Neither affects behaviour.
- **Shared baseline weight.** About 180 KB gzipped of React and Next.js runtime is on every page.
- **Sound unheard.** Sound was verified for state and counts only, not by listening.
