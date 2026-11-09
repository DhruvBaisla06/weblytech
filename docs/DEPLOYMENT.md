# Deployment guide

Webly Tech is a standard Next.js 16 App Router application. It has no database, CMS or external build services.
Almost every page is prerendered as static HTML. The only server code is `POST /api/inquiry`.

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

## 6. Post-deployment checklist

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
- [ ] Run Lighthouse or PageSpeed Insights on the live URL and record real scores; none have been measured yet

## 7. Known limitations

See `docs/PRODUCTION-READINESS.md`.
