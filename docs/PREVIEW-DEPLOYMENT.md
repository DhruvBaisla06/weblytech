# Preview deployment checklist

**Goal:** a protected Vercel **preview** deployment with a real PostgreSQL database and working Resend email, used to
verify the full inquiry flow before anything goes public. Nothing in this checklist connects the production domain.

Status on 2026-10-29: the code is ready and verified locally (see "Verified locally" at the end). Nothing is deployed, and
no external service is configured. Every step marked **owner** needs your account or your approval.

## 0. Blockers to clear first (owner)

| # | Blocker | Action |
|---|---|---|
| 1 | The work since the initial commit is not committed | Approve a commit; nothing is pushed without a repository URL |
| 2 | There is no remote repository | Create a **private** GitHub repository and share the URL |
| 3 | There is no Vercel project | Create one and import the repository (Hobby is fine for a preview) |
| 4 | There is no preview database | Create a PostgreSQL database **separate from production** (a Neon branch works well) |
| 5 | There is no Resend sending domain | Add and verify a sending domain (DNS records in `ENVIRONMENT_SETUP.md` §3) |
| 6 | Previews are publicly reachable by default | Keep **Deployment Protection** (Vercel Authentication) on for previews |

## 1. Environment variables per environment

In Vercel, add each variable with the scope shown. **Never** give preview and production the same database or secrets.

| Variable | Local (`.env.local`) | Preview (Vercel scope: Preview) | Production (scope: Production, later) |
|---|---|---|---|
| `DATABASE_URL` | `postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable` (`npm run db:dev`) | Preview database, **pooled** URL, `sslmode=require` | Production database, pooled URL, `sslmode=require` |
| `RESEND_API_KEY` | leave empty | Resend key, *sending access* only | A **separate** production key |
| `INQUIRY_EMAIL_FROM` | leave empty | `Webly Tech <hello@mail.<verified-domain>>` | same verified domain |
| `INQUIRY_EMAIL_TO` | leave empty | **your own** test inbox (not the team inbox) | the real team inbox, or set it in CRM → Settings |
| `CRON_SECRET` | leave empty | random, 32+ characters (`openssl rand -hex 32`) | a **different** random value |
| `NEXT_PUBLIC_SITE_URL` | leave empty | **leave empty** (previews are `noindex`; email links use the preview's own URL) | `https://www.weblytech.in` (approved, OD-01) |
| `SITE_INDEXING` | leave empty | **never set** (previews are never indexed) | **leave empty until the owner authorises launch**, then `enabled` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | optional | optional | the confirmed, monitored inbox |
| `STORAGE_*` | optional | optional | optional |
| `RESEND_API_BASE` | testing only (local mock) | **never set** (ignored on Vercel) | **never set** |
| `CRM_ADMIN_PASSWORD` | never keep set | **never set** | **never set** |

- `NEXT_PUBLIC_*` values are built into the bundle, so **redeploy** after changing them. Server variables apply on the
  next deployment too.
- Node.js version: Project → Settings → General → **22.x**. Build command: the default (`npm run build`, which runs
  `prisma generate`).

## 2. Prepare the preview database (from your machine)

Run these in **PowerShell**: the admin password prompt needs a real terminal, which Git Bash does not provide. Paste the
preview connection string only into the current session, never into a file that is committed.

```powershell
$env:DATABASE_URL = "<preview pooled connection string>"
npm run db:migrate                     # creates the tables; safe to repeat (no destructive statements)
npm run db:seed                        # PDF portfolio (19 records, ALT.F as an unpublished draft), services, contact settings
npm run crm:create-admin -- --email <your-email> --name "<Your Name>"   # prints the target host, then a hidden password prompt
Remove-Item Env:DATABASE_URL
```

- The seed creates **no users, leads or emails**, and nothing from your local `.pglite` database is copied.
- The admin script refuses to overwrite an existing account unless you add `--reset`.

## 3. Deploy the preview (owner)

1. Push a branch, for example `preview/crm`, to the private repository. Vercel builds a preview for it.
2. Open the preview URL: you sign in to Vercel first, because of Deployment Protection.
3. Sign in at `/crm/login` with the admin you created. In CRM → Settings → Integrations, everything should be **Ready**,
   except the optional webhook and storage, and the "Configuration problems" box must not appear.

## 4. Verify the inquiry flow on the preview

```powershell
$env:DATABASE_URL = "<preview pooled connection string>"
$env:VERCEL_AUTOMATION_BYPASS_SECRET = "<Project → Deployment Protection → Protection Bypass for Automation>"
npm run verify:inquiry -- https://<preview-url> <your-test-inbox>
Remove-Item Env:DATABASE_URL, Env:VERCEL_AUTOMATION_BYPASS_SECRET
```

The script checks submission, persistence, attribution, replay idempotency, repeat-inquiry merging, and that every email
reached **SENT**, which means Resend accepted it and returned an id. Then check by hand:

- [ ] The team notification arrived in `INQUIRY_EMAIL_TO`, and replying goes to the visitor's address.
- [ ] The visitor confirmation arrived in the test inbox, with the reference in the subject. Check the spam folder too.
- [ ] `/crm/leads` lists the test lead. Its Notifications panel shows **Accepted by provider** for each message.
- [ ] Submitting the contact form in the browser shows the success screen with a reference.

**Email failure recovery** (deliberate, on the preview only):

1. Change `INQUIRY_EMAIL_FROM` (Preview scope) to an address on a domain that is **not** verified in Resend, and redeploy.
2. Submit one test brief. The lead must still be saved, and its Notifications should show **Failed** with Resend's error.
3. Restore `INQUIRY_EMAIL_FROM` and redeploy. Open the lead and press **Retry now**: it should change to
   **Accepted by provider**, and the email should arrive.

## 5. Scheduled retries on a preview

**Vercel runs cron jobs only for production deployments.** On a preview, failed emails are retried by:
- **Retry now** on the lead, or **Retry due messages** in CRM → Settings, or
- calling the endpoint yourself:
  ```powershell
  curl.exe -H "Authorization: Bearer <preview CRON_SECRET>" https://<preview-url>/api/cron/outbox
  ```
  Without the header the endpoint returns **401**, which was verified locally. With Deployment Protection on, also send
  `x-vercel-protection-bypass`.

In production, `vercel.json` runs `/api/cron/outbox` and `/api/cron/digest` **daily at 03:30 UTC (09:00 IST)**. Daily is the
most the Hobby plan allows. On Pro, change the outbox schedule to `*/10 * * * *` for faster retries.

## 6. Before production (not part of this milestone)

- A separate production database: migrate, seed and create the admin.
- Separate Resend key, notification inbox and `CRON_SECRET`.
- Domain approval, then `NEXT_PUBLIC_SITE_URL` and the domain added in Vercel.
- The privacy notice reviewed (`PRIVACY-DATA-INVENTORY.md`).
- Delete the preview's test leads from the CRM, or simply never promote the preview database.

## Verified locally on 2026-10-29

These checks ran on the production build, against a throwaway in-memory PostgreSQL database and a **local mock of the
Resend API**. They prove the application logic, not Resend or Vercel:

- The migration applies cleanly to an empty database, has no drift from the schema, and contains no destructive statements.
  Migrate and seed are idempotent, and the seed creates 0 users and 0 leads.
- `verify:inquiry` passed all checks. One lead with 2 submissions; the replay was not duplicated. Team and visitor emails
  were accepted, with idempotency keys and correct reply-to addresses.
- A 503 outage produced **Failed, will retry** with backoff. The cron endpoint returned 401 without, or with the wrong,
  secret, and skipped work before the backoff elapsed. After the backoff, both emails were accepted.
- A 403 rejection gave up immediately. After the cause was fixed, **Retry now** in the CRM delivered both emails.
