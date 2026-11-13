# Environment setup

This guide covers how to run Webly Tech locally and configure each external service. For the step-by-step preview
deployment, with settings per environment, see `docs/PREVIEW-DEPLOYMENT.md`. Every variable is listed in
`.env.example`.

The public site works with **no configuration**. Without a database, the portfolio renders the records transcribed from the
company PDF, and inquiries are delivered directly by email or webhook, or reported honestly as not sent. The CRM needs a
PostgreSQL database.

## 1. Local development

Requirements: Node 22.12 or newer (`.nvmrc`). Docker and a local PostgreSQL install are **not** needed.

```bash
npm install                 # also runs `prisma generate`
cp .env.example .env.local  # then edit .env.local
# `npm run dev` starts the embedded PostgreSQL (PGlite, data in ./.pglite) automatically when DATABASE_URL
# points at 127.0.0.1 and nothing is running there, and applies pending migrations. `npm run db:dev` starts it alone.
```

Set this in `.env.local`:

```bash
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable
```

Then, in a second terminal:

```bash
npm run db:migrate          # apply migrations
npm run db:seed             # import the PDF portfolio records, the service list and the contact settings
npm run crm:create-admin -- --email you@your-domain.example --name "Your Name"   # prompts for a password
npm run dev                 # http://localhost:3000, CRM at /crm
```

`npm run db:dev` is for development and tests only. It is PostgreSQL compiled to WebAssembly and is not a production database.

## 2. Production database (PostgreSQL)

1. Create a managed PostgreSQL database. Neon, Supabase, AWS RDS and Railway all work. Choose a region close to your hosting
   region and to your users (for example Mumbai, `ap-south-1`).
2. Use the provider's **pooled** connection string for `DATABASE_URL`, with `sslmode=require`. Serverless functions open
   many short connections, and the pooler protects the database.
3. Apply migrations on every deploy before the new code serves traffic. Either:
   - set the build command to `npm run db:migrate && npm run build` (the migration runs during the build), or
   - run `npm run db:migrate` from a trusted machine or CI with the production `DATABASE_URL`.
4. Run `npm run db:seed` once. It is idempotent and never overwrites CRM edits.
5. Create the first admin. There is **no default password**:
   ```bash
   DATABASE_URL="<production url>" npm run crm:create-admin -- --email you@your-domain.example --name "Your Name"
   ```
   The password is typed into a hidden prompt. It must be at least 12 characters and not a common word or your email name.
   On Windows, use PowerShell: Git Bash has no real terminal for the hidden prompt. The script prints the target database
   host first, and refuses to change an existing account unless you add `--reset`.
   Other users are added from CRM → Settings → Users. Each receives a one-time temporary password, which they change under
   Settings → Your account.
6. Turn on the provider's automated backups and point-in-time recovery.

**Schema changes:** edit `prisma/schema.prisma`, run `npm run db:migrate:create` against a development database, review the
generated SQL in `prisma/migrations/`, commit it, then deploy as in step 3.

## 3. Email (Resend)

Emails are sent from a durable outbox (`EmailLog` table). Each lead's page shows every message's status, attempts and the
provider's error. Failed messages retry automatically with backoff and can be retried by hand.

1. Create a Resend account and add your **sending domain**. A subdomain such as `mail.your-domain.example` keeps marketing
   and transactional reputations separate.
2. Add the DNS records Resend shows at your DNS host, then wait until Resend marks the domain **Verified**:

   | Type | Purpose |
   |---|---|
   | TXT (SPF) | Authorises Resend to send for the domain |
   | TXT / CNAME (DKIM) | Signs messages so they are not spoofed |
   | MX (return path) | Bounce handling |
   | TXT `_dmarc` (recommended) | Start with `v=DMARC1; p=none; rua=mailto:<you>` and tighten to `quarantine` later |

3. Create an API key with **sending access only** and set:
   ```bash
   RESEND_API_KEY=re_...
   INQUIRY_EMAIL_FROM="Webly Tech <hello@mail.your-domain.example>"
   ```
4. Set where notifications go, either in CRM → Settings ("Send new-inquiry notifications to") or with `INQUIRY_EMAIL_TO`.
5. Verify end to end on the deployed site:
   ```bash
   npm run inquiry:test -- https://www.your-domain.example your-inbox@example.com
   ```
   Then confirm that both emails arrived, that the lead appears in the CRM, and that its Notifications panel shows **Sent**
   with a provider id. Email is live only after this check passes.

Without email configured, leads are still saved, and their notifications are recorded as **Skipped** with the reason. After
you configure email, open the lead and press **Retry now**.

## 4. Scheduled jobs

| Endpoint | Purpose | Schedule in `vercel.json` |
|---|---|---|
| `/api/cron/outbox` | Retries failed or stuck outbound messages | daily 03:30 UTC (09:00 IST) |
| `/api/cron/digest` | Emails each user their due and overdue follow-ups | daily 03:30 UTC (09:00 IST) |

1. Set `CRON_SECRET` to a random string of 32 or more characters (`openssl rand -hex 32`). The endpoints reject every request
   without it.
2. On Vercel, `vercel.json` registers both jobs and Vercel sends the secret automatically. The Hobby plan allows daily jobs
   only. For faster email retries, use the Pro plan with an `*/10 * * * *` schedule, or an external scheduler calling
   `GET /api/cron/outbox` with `Authorization: Bearer <CRON_SECRET>`.
3. Most messages never need the scheduler: they are sent right after the inquiry is saved. Admins can also press
   **Retry due messages** in CRM → Settings.

## 5. Portfolio media storage (optional)

Original photos and videos are not in the PDF. They are added per project in CRM → Portfolio. Two options:

- **Without storage:** commit files to `public/work/<slug>/` and enter the path, for example `/work/omaxe-ltd/hero.webp`.
- **With S3-compatible storage** (Cloudflare R2 recommended: no egress fees), uploads go directly from the browser to the
  bucket.
  1. Create a bucket and make it publicly readable through a custom domain or R2.dev URL. Set that URL as
     `STORAGE_PUBLIC_URL`.
  2. Create an access key limited to that bucket, then set `STORAGE_ENDPOINT`, `STORAGE_REGION` (`auto` for R2),
     `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY_ID` and `STORAGE_SECRET_ACCESS_KEY`.
  3. Add a CORS rule on the bucket:
     ```json
     [{ "AllowedOrigins": ["https://www.your-domain.example"], "AllowedMethods": ["PUT"], "AllowedHeaders": ["content-type"], "MaxAgeSeconds": 3600 }]
     ```
  4. Redeploy. `next.config.ts` adds the storage origins to the Content Security Policy and to `next/image` automatically.

Uploads are limited to JPEG, PNG, WebP or AVIF images up to 10 MB, and MP4 or WebM video up to 250 MB. Only media marked
**approved** appears on the site.

## 6. Domain and site URL

See `docs/DEPLOYMENT.md`, sections "Configuring the domain", "Indexing gate" and "Contact details and CRM Settings".

The owner approved `https://www.weblytech.in` as the canonical address (OD-01). Setting `NEXT_PUBLIC_SITE_URL` alone does **not**
make the site indexable: search engines are also blocked until `SITE_INDEXING=enabled` is set, which only the owner authorises.

## 7. Production checklist

- [ ] `DATABASE_URL` uses the pooled URL with SSL. Migrations are applied and the seed has run.
- [ ] The first admin is created and has signed in. `CRM_ADMIN_PASSWORD` is **not** set in the host environment.
- [ ] Resend domain verified, `RESEND_API_KEY` and `INQUIRY_EMAIL_FROM` set, notification inbox set, and the `inquiry:test` check
      passed.
- [ ] `CRON_SECRET` is set and the cron jobs appear in the host's dashboard.
- [ ] `NEXT_PUBLIC_SITE_URL` is set to the live domain.
- [ ] Database backups are enabled.
- [ ] The privacy notice is reviewed (`docs/PRIVACY-DATA-INVENTORY.md`).


## Abuse protection and rate limiting (Phase 0.1)

The public inquiry form can store leads and trigger a confirmation email to an address the visitor typed, so it is protected in layers:

| Layer | Where | Scope |
|---|---|---|
| Trusted client IP | `src/lib/server/client-ip.ts` | On Vercel: `x-vercel-forwarded-for` (set by the edge; clients cannot forge it). Self-hosted: `TRUST_PROXY_HOPS=N` reads the Nth entry from the right of `X-Forwarded-For`. Otherwise one shared "unknown" bucket. The leftmost `X-Forwarded-For` entry is never trusted. IPv6 is keyed by /64. |
| First gate (per instance) | `rate-limit.ts` `rateLimit` | In-memory, cheap, runs before validation: 5 requests / 10 min per client. |
| Shared limiter (all instances) | `rate-limit.ts` `sharedRateLimit` | PostgreSQL table `RateLimit` (atomic upsert, DB clock). Runs only after validation: 5 stored inquiries / 10 min and 25 / day per client, 3 / hour per email. Needs `DATABASE_URL` and migration `20261109000000_rate_limit`. Without a database it falls back to per-instance memory. |
| Recipient checks | `email/recipient.ts` | Prospect confirmation is skipped (lead still stored, team still notified) for malformed, reserved (`.invalid`, `example.com`, ...) and well-known disposable domains, and for domains with no MX/address record (fails open on DNS errors). |
| Per-recipient and daily caps | `email/outbox.ts` | One confirmation per address per rolling 24 h; `INQUIRY_CONFIRMATION_DAILY_CAP` (default 60) and `INQUIRY_NOTIFICATION_DAILY_CAP` (default 200). Enforced on first send, cron retry and manual "Retry". Skipped rows show the reason in CRM -> lead -> Notifications. |

Infrastructure requirements:
- **Vercel:** no extra variables. Confirm in your project's Vercel docs/dashboard that `x-vercel-forwarded-for` is delivered (it is documented for Vercel deployments). Consider also enabling Vercel's WAF rate limiting on `/api/inquiry` as an outer layer.
- **Self-hosted:** put the app behind a reverse proxy that APPENDS the connecting address to `X-Forwarded-For`, and set `TRUST_PROXY_HOPS` to the number of proxies you control. Do not expose the Node server directly.
- **Email provider limits:** keep the two daily caps at or below your Resend plan's daily quota.
- The remaining gap is a determined botnet with many real IPs and many real mailboxes; add Cloudflare Turnstile on the form if abuse appears.
