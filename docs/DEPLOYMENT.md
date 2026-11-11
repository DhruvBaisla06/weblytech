# Deployment guide

Webly Tech is a standard Next.js 16 App Router application. The **public website needs no database**: almost every public
page is prerendered as static HTML, and the public server code is `POST /api/inquiry`. A **PostgreSQL database is optional**;
when `DATABASE_URL` is set it enables the private CRM (`/crm`), stored inquiries, the email outbox, the shared rate limiter
and the cron routes (`/api/cron/*`). Database setup is in `docs/ENVIRONMENT_SETUP.md`; the combined website and CRM launch
plan, gates and decisions are in `docs/COMBINED_WEBSITE_CRM_EXECUTION_ROADMAP.md`.

## 1. Requirements

| Item | Value |
|---|---|
| Node.js | 22.12 or newer (`.nvmrc` = 22; Node 20 reached end of life in April 2026) |
| Package manager | npm (lockfile: `package-lock.json`) |
| Host | Vercel, or any host that runs `next start` on Node 22+ |

## 2. Commands

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Development | `npm run dev`, then open http://localhost:3000 |
| Unit and integration tests | `npm run test` |
| Full quality gate | `npm run check` (typecheck, lint, test, build) |
| Browser suites (need a production build, a browser; `playwright-core` is a pinned devDependency; see section 6A) | `npm run test:e2e` |
| Read-only smoke test of a deployed site (staging preview or production) | `E2E_BASE_URL=https://<host> npm run test:e2e:smoke` |
| Local CRM database (embedded PostgreSQL) | `npm run db:dev`, then `npm run db:migrate`, `npm run db:seed`, `npm run crm:create-admin` |
| Production build | `npm run build` |
| Run the production build | `npm run start` |

## 3. Environment variables

All variables are listed with comments in `.env.example`. Only variables starting with `NEXT_PUBLIC_` reach the browser.

| Variable | Required? | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | **Yes, in production** | Canonical origin for canonical tags, Open Graph, sitemap and robots. Example: `https://www.your-domain.example` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Recommended | Public inbox shown in the footer, privacy notice and demo-mode message |
| `RESEND_API_KEY`, `INQUIRY_EMAIL_TO`, `INQUIRY_EMAIL_FROM` | One delivery channel is needed to receive inquiries | Email delivery through Resend |
| `INQUIRY_WEBHOOK_URL`, `INQUIRY_WEBHOOK_SECRET` | As above | CRM or automation webhook, HMAC-signed |
| `INQUIRY_ALLOWED_ORIGINS` | Optional | Extra origins allowed to post inquiries, e.g. a staging domain |
| `NEXT_PUBLIC_ANALYTICS_PROVIDER` | Optional | `datalayer` or `console`. Analytics is off when unset |
| `NEXT_PUBLIC_ANALYTICS_REQUIRE_CONSENT` | Optional | Defaults to consent required. Set `false` only where the law allows |
| `DATABASE_URL` | Optional | PostgreSQL connection string. Enables the CRM, stored inquiries and the outbox. Without it the site still works in its no-database mode |
| `CRON_SECRET` | Required if the cron routes are used | Bearer secret for `/api/cron/outbox` and `/api/cron/digest` (at least 16 characters). Without it those routes answer 401 |
| `TRUST_PROXY_HOPS` | Self-hosted only | Number of trusted reverse proxies in front of the app, so the client IP is read from the right of `X-Forwarded-For`. On Vercel it is not needed (the platform header is used). Unset elsewhere, all visitors share one rate-limit bucket |
| `INQUIRY_CONFIRMATION_DAILY_CAP`, `INQUIRY_NOTIFICATION_DAILY_CAP`, `INQUIRY_EMAIL_MX_CHECK` | Optional | Daily email caps (defaults 60 and 200) and the recipient DNS check (default on) |
| `STORAGE_*` | Optional | S3-compatible storage for portfolio media uploads (see `.env.example`) |

Every variable, with comments, is in `.env.example`; database and CRM setup is in `docs/ENVIRONMENT_SETUP.md`.

`NEXT_PUBLIC_*` values are inlined at **build time**, so rebuild after changing them. Server variables are read at runtime.

Without any delivery channel the site works fully, and the form says plainly that the brief was **not sent**.

## 4. Deploying to Vercel

These steps need your Vercel account. Nothing has been deployed, and no domain has been registered.

1. **Push the repository.** It is already a local git repository on `main` with no remote. Create an empty **private**
   repository on GitHub, then:
   ```bash
   git remote add origin <your-repository-url>
   git push -u origin main
   ```
   `.gitignore` excludes `.env*` (except `.env.example`), `.next`, `node_modules` and local tool settings.
2. In Vercel: **Add New → Project**, import the repository. The framework preset (Next.js) and the default commands are correct.
3. Create the production database and set it up as described in `docs/ENVIRONMENT_SETUP.md` §2 (migrations, seed, first admin). Set the build command to `npm run db:migrate && npm run build` if you want migrations applied on every deploy.
   Under **Settings → Environment Variables**, add the variables from section 3. Use the **Production** scope for real
   credentials. Preview deployments can use a test inbox or webhook.
4. Under **Settings → General → Node.js Version**, choose 22.x or newer.
5. Deploy. Previews are automatically `noindex`: `robots.txt` blocks everything unless `VERCEL_ENV=production`.
6. Connect the domain (see "Configuring the domain" below), then redeploy.
7. `vercel.json` schedules two **daily** cron routes (`/api/cron/outbox`, `/api/cron/digest`), authenticated by `CRON_SECRET`.
   The CRM plan moves time-critical scheduling to a separately deployed worker; these routes then remain as a manual trigger.

**Private staging preview (owner decision OC-2).** A preview of the website may be shared only if it is password-protected, `noindex`,
uses its own environment (no production database, email or storage credentials), and shows no confidential client information.
The checks are listed in the roadmap, section 0.2 (PV-1 to PV-7). Vercel previews are `noindex` automatically but are not
password-protected by default; the protection mechanism is chosen and verified during roadmap stage W2.

### Configuring the domain

No domain has been chosen or registered. The canonical origin comes from **one** variable, `NEXT_PUBLIC_SITE_URL`,
read in `src/lib/seo.ts`. It is used for canonical tags, Open Graph and Twitter URLs, `metadataBase`, `sitemap.xml`,
`robots.txt` and the inquiry same-origin check.

1. Buy or choose the domain at a registrar. This is a paid step, so it is your decision.
2. In Vercel, open **Settings → Domains** and add both the apex domain and `www`. Choose one as primary and redirect
   the other. Create the DNS records Vercel shows at your registrar.
3. In **Settings → Environment Variables**, set `NEXT_PUBLIC_SITE_URL=https://www.<your-domain>` (or the apex domain
   if that is primary). Use the **Production** scope only. It must be an absolute `https://` URL; the build fails on
   an invalid value. `NEXT_PUBLIC_*` values are inlined at build time, so **redeploy** after changing it.
4. Verify that `/robots.txt` and `/sitemap.xml` show the domain, as in the checklist in section 6.

How the site behaves before then:

| Situation | Canonical origin | Indexing |
|---|---|---|
| Vercel production, no `NEXT_PUBLIC_SITE_URL` | The project's `*.vercel.app` production URL | Allowed |
| Vercel preview deployments | As above | **Blocked** (`noindex` and `Disallow: /`) |
| Any other host without `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000`, with a build warning | **Blocked**, so a localhost canonical is never published |
| `NEXT_PUBLIC_SITE_URL` set, production | That domain | Allowed |

### Verifying inquiry delivery on a live deployment
After setting the delivery variables (section 3), send a clearly labelled test brief:

```bash
npm run inquiry:test -- https://www.<your-domain> you@your-inbox.example
```

The script exits successfully only when the server answers `delivered: true`. Then confirm the email or webhook
actually arrived. Only after both checks pass is email delivery live.

### Other hosts
Run `npm ci && npm run build && npm run start` on Node 22+ behind HTTPS. The security headers, including CSP and
HSTS, come from `next.config.ts`, so no proxy configuration is needed. Set `NEXT_PUBLIC_SITE_URL`, because only Vercel
provides the fallback.

## 5. External accounts still required

| Account | Needed for | Cost note |
|---|---|---|
| Hosting (e.g. Vercel) | Running the site | Has a free tier. Check the plan terms for commercial use |
| Domain registrar | Your domain | Paid |
| Resend (or another email provider) | Receiving inquiries by email | Has a free tier |
| CRM / Zapier / Make (optional) | Inquiries into your pipeline | Varies |
| Tag manager or analytics (optional) | Usage analytics | Varies. Add its domains to the CSP in `next.config.ts` |
| Managed PostgreSQL | CRM, stored inquiries, outbox, shared rate limiter | Needs point-in-time recovery. Provider and region are an open owner decision (U5) |
| S3-compatible object storage (optional) | Portfolio media uploads; private client files later | Varies |
| Always-on worker host (planned, CRM milestone 1.5) | Publishing, reminders, outbox, syncs | Open owner decision (U1); not needed for the public website |

## 6. Post-deployment checklist

Planning documents for the first real deployment (requirements, preview and production checklists, rollback table, test protocols, blockers): `docs/W2_PREPARATION.md`. They are preparation only; nothing in them has been executed.

Run these against the real production URL:

- [ ] `/`, all three `/services/*`, `/work`, a `/work/<slug>`, `/about`, `/contact`, `/privacy` load and refresh correctly
- [ ] `/robots.txt` lists the sitemap; `/sitemap.xml` shows your domain, not `localhost`
- [ ] View source on a service page: `<link rel="canonical">` and `og:image` use your domain
- [ ] Paste a page URL into a social share debugger and confirm the preview card renders
- [ ] Response headers include `Content-Security-Policy` and `Strict-Transport-Security`
- [ ] Submit a real brief: a reference number appears and the email or webhook arrives
- [ ] Temporarily break the webhook URL: the form shows "Your brief was not sent", not a success
- [ ] Studio on a desktop with a GPU: intro, hover focus, click into a department, sound toggle
- [ ] Studio on a real phone: the lightweight studio appears, tap to focus works
- [ ] If analytics is enabled: no events before consent, and events after "Allow"
- [ ] `/crm` redirects to the sign-in page and every CRM response carries `noindex`
- [ ] Run `E2E_BASE_URL=https://<your-domain> npm run test:e2e:smoke` and keep the output
- [ ] Run Lighthouse or PageSpeed Insights on the live URL and record real scores. Lab measurements from a local production build exist (W1 report); no Lighthouse run or field data exists yet
- [ ] There is no documented rollback or incident procedure yet (roadmap item R10, stage W3): write and rehearse one before launch

## 6A. Browser test suites and continuous integration

`tests/e2e/*.e2e.mjs` drive a real Google Chrome through `playwright-core` with Node's built-in test runner. They are read-only:
they never log in, submit a form, send email or write data, so they are safe against a staging preview or production.

| Suite | Covers |
|---|---|
| `smoke.e2e.mjs` | Every public route at 1440, 768 and 390 px: status, title, description, canonical, Open Graph, one h1, no heading skips, alt text, accessible names, no overflow, no console errors; 404; CRM gate; security headers and CSP; robots and sitemap |
| `navigation.e2e.mjs` | Desktop header links; skip link; the modal mobile menu (focus in, Tab contained, page inert, Escape restores focus); footer |
| `studio.e2e.mjs` | 3D studio: hover and lock for all three departments, switcher and keyboard, click-through (including the Growth zone from a fast pointer path), touch tap-to-focus, phone and no-WebGL fallbacks, reduced motion, start-up responsiveness |
| `errors.e2e.mjs` | The error boundary in a real browser: a real component throws, the recovery screen shows with the site frame intact and no error text, Try again recovers, Back to the studio leaves (the throw is injected by rewriting one built chunk in the browser; no test hook ships in production code) |
| `demos.e2e.mjs` | The interactive demos on the three service pages (stage tabs, previews, filters, toggles) |
| `targets.e2e.mjs` | Effective pointer-target size of every control: 24 px minimum everywhere, 44 px on touch and phone widths |

```bash
npm run build && npm run test:e2e                      # all suites against a local production server
E2E_BASE_URL=https://<host> npm run test:e2e:smoke     # read-only smoke against a deployment
```

Environment variables are documented in `tests/e2e/helpers.mjs` (`E2E_BASE_URL`, `E2E_BROWSER_CHANNEL`, `E2E_CHROME_PATH`,
`E2E_SOFTWARE_GL`, `E2E_MAX_LONG_TASK_MS`, `PLAYWRIGHT_CORE_DIR`).

**Dependency and browser provisioning.** `playwright-core` is a pinned devDependency (`1.56.1`, exact version; Node 18 or newer, the
project uses Node 22), so `npm ci` installs it. It ships **no browser**. Provide one of:

- **Google Chrome installed on the machine** (default, `E2E_BROWSER_CHANNEL=chrome`); nothing to download.
- **Playwright's Chromium**: `npx playwright-core install chromium` (on Linux add `--with-deps` for system libraries), then run with
  `E2E_BROWSER_CHANNEL=chromium`. The download matches the pinned version, which keeps CI reproducible.

To raise the version, change it deliberately, rerun all suites and commit the lockfile with it.
The studio tests need WebGL: a real GPU, or `E2E_SOFTWARE_GL=1` on a machine without one (much slower).

`.github/workflows/ci.yml` is prepared but **inert**: the repository has no remote. When a remote exists, the `check` job runs
`npm run check` on every push and pull request; the `e2e` job runs only when the repository variable `ENABLE_E2E` is `true`
and installs Playwright's Chromium (`playwright-core` is a pinned devDependency). CI has never run, so the workflow itself is unverified.

## 7. Known limitations

See `docs/PRODUCTION-READINESS.md`.
