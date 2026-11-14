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
| `NEXT_PUBLIC_SITE_URL` | **Yes, in production** | Canonical origin for canonical tags, Open Graph, sitemap and robots. Approved value: `https://www.weblytech.in`. Required for indexing: Vercel's automatic URL is not accepted |
| `SITE_INDEXING` | **Leave unset until launch is authorised** | Search-engine launch switch. Only the exact value `enabled` allows indexing (with the production deployment and `NEXT_PUBLIC_SITE_URL`). See "Indexing gate" |
| `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONES` | Leave unset | Overrides for the published contact details. The confirmed defaults are in `src/content/site.ts`; CRM → Settings can change them. See "Contact details and CRM Settings" |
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
5. Deploy. Previews are automatically `noindex, nofollow` with an empty sitemap (indexing is never enabled outside production). Protect a shared preview with a password, because `noindex` only asks crawlers not to index it.
6. Connect the domain (see "Configuring the domain" below), then redeploy.
7. `vercel.json` schedules two **daily** cron routes (`/api/cron/outbox`, `/api/cron/digest`), authenticated by `CRON_SECRET`.
   The CRM plan moves time-critical scheduling to a separately deployed worker; these routes then remain as a manual trigger.

**Private staging preview (owner decision OC-2).** A preview of the website may be shared only if it is password-protected, `noindex`,
uses its own environment (no production database, email or storage credentials), and shows no confidential client information.
The checks are listed in the roadmap, section 0.2 (PV-1 to PV-7). Vercel previews are `noindex` automatically but are not
password-protected by default; the protection mechanism is chosen and verified during roadmap stage W2.

### Configuring the domain

The owner approved **`https://www.weblytech.in`** as the canonical address (OD-01), with the apex `weblytech.in` redirecting to it.
The canonical origin comes from **one** variable, `NEXT_PUBLIC_SITE_URL`, read in `src/lib/seo.ts`. It is used for canonical tags,
Open Graph and Twitter URLs, `metadataBase`, `sitemap.xml`, `robots.txt` and the inquiry same-origin check.

1. In Vercel, open **Settings → Domains** and make sure both `www.weblytech.in` and `weblytech.in` are added to the project. Create the DNS records Vercel shows at the DNS host.
2. In **Settings → Environment Variables**, set `NEXT_PUBLIC_SITE_URL=https://www.weblytech.in`, **Production** scope only. It must be an absolute `https://` URL; the build fails on an invalid value. `NEXT_PUBLIC_*` values are inlined at build time, so **redeploy** after changing it.
3. Set up the apex redirect (next section).
4. Verify with the checklist in section 6. Setting the domain does **not** make the site indexable (see "Indexing gate").

#### Redirect from `weblytech.in` to `www.weblytech.in`

Do this in **Vercel Domains, not in application code**. A host-level redirect cannot loop with the app, while a second redirect in `next.config.ts`
pointing the other way could.

1. **Settings → Domains → `weblytech.in` → Edit**, choose **Redirect to Another Domain**, target `www.weblytech.in`, status **308 Permanent Redirect**.
2. Leave `www.weblytech.in` as the domain that serves the project (no redirect on it).
3. Check, from any terminal (the first two lines must show a 308 and `Location: https://www.weblytech.in/...`, and the last must be 200 with no further redirect):
   ```bash
   curl -sI http://weblytech.in/about | head -5
   curl -sI https://weblytech.in/about | head -5
   curl -sI https://www.weblytech.in/about | head -5
   ```
4. Observed on 2026-11-12, before any change: `https://weblytech.in/` answered **307 (temporary)** to `https://www.weblytech.in/`, and `http://weblytech.in/` answered 308 to
   `https://weblytech.in/` (a two-step chain). Changing the 307 to a 308 and keeping the single hop is the fix. The apex also had three A records, two of them outside
   Vercel's documented addresses; the DNS administrator should confirm they are intended.

How the site decides whether to be indexed:

| Situation | Canonical origin | Indexing |
|---|---|---|
| `SITE_INDEXING` not `enabled` (the default), any host, including Vercel production with the domain set | As configured | **Not indexed**: `noindex, nofollow` on every page, empty sitemap, no sitemap or host in `robots.txt`. Crawling stays allowed so search engines can read the tag |
| Vercel preview deployments, even with everything else set | As configured | **Not indexed** (same as above) |
| `SITE_INDEXING=enabled`, production, but no `NEXT_PUBLIC_SITE_URL` (only Vercel's automatic URL, or the localhost fallback) | `*.vercel.app` or `http://localhost:3000` | **Not indexed** (the domain must be explicit) |
| `SITE_INDEXING=enabled`, production, `NEXT_PUBLIC_SITE_URL` set | That domain | Allowed |

### Indexing gate

The owner has **not** authorised public launch. Indexing is a deliberate, separate switch, not a side effect of setting the domain.

- **Variable:** `SITE_INDEXING`. Default: unset, which means OFF everywhere, including Vercel production. The only value that turns it on is `enabled` (surrounding spaces and capitals are ignored). `true`, `1`, `yes` and any other value keep it off.
- **One decision, three outputs** (`indexingStatus()` in `src/lib/seo.ts`): the robots meta tag, `robots.txt` and `sitemap.xml` all follow it, so they cannot contradict each other.
  OFF gives `noindex, nofollow` on every page and an empty sitemap, with `robots.txt` allowing crawling (`Allow: /`, only `/api/` excluded) and advertising no sitemap or host. ON gives `index, follow`, the same crawl rules, plus the sitemap and the canonical host.
- **Build time:** robots and metadata are fixed when the site is built, so changing the variable needs a **redeploy**.
- **To authorise launch (owner decision, later):** in Vercel set `SITE_INDEXING=enabled` for **Production only** (never Preview), confirm `NEXT_PUBLIC_SITE_URL=https://www.weblytech.in`, redeploy, then check `view-source:` on a page for `<meta name="robots" content="index, follow">`, plus `/robots.txt` and `/sitemap.xml`.
- **Nothing here switches the live site.** The website currently served at `www.weblytech.in` was built **before** this gate existed. When last observed (2026-11-12) it served `index, follow`, an `Allow: /` robots.txt and a 26-URL sitemap, with the old About page and the old footer email. It stays live and indexable until a build that contains this gate is deployed.
- **Why `robots.txt` does not block the site.** The live site is already indexed. For search engines to drop it, they must be able to fetch each page and read its `noindex, nofollow` tag. A `Disallow: /` rule would hide that tag, so already-indexed pages could linger as bare links. `robots.txt` therefore stays open (only `/api/` is excluded) and carries no sitemap or host while indexing is off.
- **Removal from search results is not immediate.** It depends on each search engine recrawling the pages, which can take days or weeks and is outside this project's control. Do not describe the site as "de-indexed" until the search engines show it. The owner may speed this up with the search engines' own removal tools (for example Google Search Console), which needs the owner's account and is not done here.
### Contact details and CRM Settings

Published contact details are resolved in this order (`src/lib/server/settings.ts`): `NEXT_PUBLIC_CONTACT_EMAIL` / `NEXT_PUBLIC_CONTACT_PHONES` (environment), then **CRM → Settings (database)**, then the defaults in `src/content/site.ts`.

The defaults now hold the approved details (OD-02, OD-03): `contact@weblytech.in`; primary **+91 80767 53004**; secondary **+91 93110 84846**; both on WhatsApp; Monday–Saturday, 10 AM–7 PM IST.
The footer, the contact page, the "not sent" message, the privacy notice and the confirmation email all read the same resolved values. Labels (Primary, Secondary) and WhatsApp links are looked up by number, so a reordered list is never mislabelled.

**Changing the defaults does not update an existing database.** The seed only creates the settings row if it is missing (`prisma/seed.ts`), so any database seeded earlier (including a local development database) still holds `contact@webly.in` and the old phone order until it is edited.
**Owner action, in each environment that has a database:** sign in to the CRM as an admin, open **Settings**, and set the contact email to `contact@weblytech.in`, the phones to `+91 80767 53004, +91 93110 84846`, and the notification inbox to `contact@weblytech.in`; save. Also make sure no `NEXT_PUBLIC_CONTACT_*` variable still holds an old value.
Business hours are a code constant (`businessHours` in `src/content/site.ts`), not a CRM setting, because that would need a database schema change.

### Email for contact@weblytech.in

**Status: documented only. Nothing below has been configured, verified or tested, and no email has ever been sent from this project.** Do not tell anyone that delivery works until `npm run inquiry:test` succeeds **and** the message is seen in the inbox.

- **How email is sent.** The application sends through the **Resend HTTPS API**, not SMTP. There are no SMTP host, port, user or password settings, and none should be invented. (Using Google SMTP instead would be new code.)
- **What visitors see until delivery exists.** `/contact` offers the eight-step brief only when a brief would be stored (`DATABASE_URL`) or forwarded (a webhook, or `RESEND_API_KEY` + `INQUIRY_EMAIL_FROM` + `INQUIRY_EMAIL_TO` together). With none of those, it shows "Online project briefs are not open yet" with the email, both numbers, WhatsApp links and the hours instead. This is decided per request, so it follows the environment after a redeploy; nothing else needs switching. The privacy notice's wording about where a brief goes follows the same configuration; review it again when delivery is turned on.
- **Variables (names only; never commit values):** `RESEND_API_KEY` (secret, starts with `re_`), `INQUIRY_EMAIL_FROM`, `INQUIRY_EMAIL_TO`, `DATABASE_URL` (so leads are stored and the retry outbox works), `CRON_SECRET` (32+ random characters; protects the daily retry route).
- **Approved recipient:** `INQUIRY_EMAIL_TO=contact@weblytech.in`, or set the same address as the notification inbox in CRM → Settings.
- **Proposed sender:** `INQUIRY_EMAIL_FROM="Webly Tech <contact@weblytech.in>"`. This is a proposal and is **conditional on Resend showing `weblytech.in` as Verified**. Until then, no sender on that domain will deliver.
- **Verifying the domain.** In the Resend dashboard add `weblytech.in`. Resend then shows the exact DNS records to publish (SPF and DKIM). Copy them exactly from the dashboard; they are not in this repository and must not be guessed. Wait until Resend reports Verified.
- **DMARC.** Publish a `_dmarc` TXT record for `weblytech.in`. Start in monitoring mode and choose the report address; the policy and address are the owner's decision.
- **Existing mail DNS: do not break it.** On 2026-11-12 public DNS showed `weblytech.in` MX pointing at Google (`smtp.google.com`), and no SPF or DMARC TXT record at the apex. Do not change or remove the MX records. SPF must remain a **single** record that covers every sender (Google and Resend); how Resend's return-path is arranged is shown in its dashboard. This repository does not change any mail DNS.
- **`webly.in`.** Ownership is **unknown**. The site no longer publishes `contact@webly.in`, no forwarding has been created, and nothing here claims the old address receives mail. Public DNS on 2026-11-12 showed `webly.in` with MX `localhost` and SPF `-all`, which means it does not accept mail, so anything printed with that address (such as the old PDF) goes nowhere. The owner must confirm ownership and decide how to handle it.
- **Test (after the above).** `npm run inquiry:test -- https://www.weblytech.in <an inbox you control>` against a Preview first. Success means the server answered `delivered: true`; then confirm the notification arrived at `contact@weblytech.in` and that the shared inbox is actually being read.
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
