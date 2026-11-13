# W2 preparation: production infrastructure and hosting (planning only)

Prepared 2026-11-10 under the owner's "Website W2 preparation" authorization. **Planning and non-destructive preparation
only.** Nothing here was deployed, provisioned, connected, configured or sent. No provider is selected: the owner chooses
(roadmap decisions U5, U9, WI-1, WI-2). Facts about the application come from this repository; anything about a provider
or a protocol that could have changed is marked **VERIFY** and must be confirmed against the provider's current
documentation before it is relied on.

Related: `docs/DEPLOYMENT.md` (how to deploy), `docs/ENVIRONMENT_SETUP.md` (variables and database),
`docs/PREVIEW-DEPLOYMENT.md` (private preview checklist), `docs/PRODUCTION-READINESS.md`,
`docs/COMBINED_WEBSITE_CRM_EXECUTION_ROADMAP.md` (gates LG-W1 to LG-W12, LG-X5, LG-X6).

---

## 1. What the application needs from a host (derived from the code)

| Requirement | Evidence in the repository | Consequence for host choice |
|---|---|---|
| Node.js 22 server runtime for Next.js 16 (App Router, Cache Components) | `.nvmrc` = 22; `next.config.ts` | Host must run a Node server or a platform that supports Next 16 features natively. A static export is **not** possible (CRM, API routes, Server Actions). |
| Server-side routes with a database connection | `src/app/api/inquiry`, `src/app/crm/**`, `src/lib/server/db` (Prisma 7 + `@prisma/adapter-pg`) | Outbound TCP to PostgreSQL over TLS. Pooled connection string for serverless, direct for long-lived servers. |
| Migrations before new code serves traffic | `npm run db:migrate` (prisma migrate deploy); `docs/ENVIRONMENT_SETUP.md` section 2 | A deploy step that can run with the production `DATABASE_URL` and fails the deploy on error. |
| Build needs the canonical origin | `src/lib/seo.ts` fails the build if `NEXT_PUBLIC_SITE_URL` is invalid or not https | The domain must be decided (WI-1) before the production build. Preview builds derive a hostname automatically. |
| Real client IP for rate limiting | `src/lib/server/client-ip.ts`: uses `x-vercel-forwarded-for` when `VERCEL` is set, else `TRUST_PROXY_HOPS` | On any other host the number of trusted proxy hops must be set and **verified with a live request** (a wrong value lets a client spoof its IP and bypass limits). **VERIFY** per host. |
| Scheduled calls to two routes | `vercel.json` (daily 03:30 UTC), `/api/cron/outbox`, `/api/cron/digest`, Bearer `CRON_SECRET` | Host scheduler, or an external scheduler that can send an Authorization header. Daily frequency only on some free tiers (**VERIFY** the plan's limits). |
| Security headers and CSP set by the app | `next.config.ts` (CSP, HSTS 2 years with `includeSubDomains`, frame denial, permissions policy) | The host or CDN must not strip or override them. Re-check on the live domain (LG-W2). |
| WebGL and large static assets | `public/models` (about 1.7 MB), HDRI 1.6 MB, textures | Long-lived caching on static assets (the app sets immutable cache headers for hashed files); gzip or brotli; a CDN is helpful but not required. |
| Outbound HTTPS to the email provider (and optional webhook) | `src/lib/server/email/provider`, `delivery.ts` | No inbound requirement; egress allowed. |
| Optional S3-compatible storage for portfolio media | `src/lib/server/storage` (presigned URLs) | A bucket with a public read URL for approved media only; CORS for presigned PUT from the CRM origin. Not needed for launch if media are added as `/public` files. |

### Environments to provision (all separate; none exist today)

| Environment | Purpose | Data | Indexing | Access |
|---|---|---|---|---|
| Local | Development and tests | PGlite, throwaway | n/a | Developer |
| Private staging preview (OC-2) | Review the website in a production-like host | Its own database and credentials, **never production data**, no confidential client information | `noindex, nofollow`; no sitemap | Password protected (the real access control) |
| Production | Final domain | Production database | Off until launch (L5) | Public after launch; CRM behind login |

Preview behaviour is already built in: `robots.txt` blocks non-production deployments and metadata uses the preview host
(`src/lib/seo.ts`, `src/app/robots.ts`, checked by `docs/PREVIEW-DEPLOYMENT.md`). What is **not** built: password
protection. That must come from the host (platform-level deployment protection, or a proxy in front). Do not add
application-level basic auth without approval. **VERIFY** which protection the chosen host offers and on which plan.

### Decision inputs the owner must supply for W2 (nothing can be provisioned without them)

| ID | Input | Needed for |
|---|---|---|
| U9 | Hosting provider and plan (and whether a second project or environment is available for the preview) | Everything in this document |
| WI-1 | Production domain, registrar and DNS access | TLS, canonical URL, email DNS |
| U5 | Managed PostgreSQL provider, region, plan, staging and production databases | Inquiry storage, CRM, backups |
| WI-2 | Monitored inbox (decided: `contact@weblytech.in`, OD-02), sending-domain verification in Resend, notification recipients | Email, privacy notice |
| WI-9 | A private remote repository | CI, deploy-from-repository |
| WI-11 | Independent security reviewer engaged (see `docs/SECURITY_REVIEW_REQUIREMENTS.md`) | LG-C14 and security gates |

---

## 2. PostgreSQL requirements (U5)

Minimum requirements the owner should demand of any provider (each a yes/no to record, with the provider's documentation link):

| # | Requirement | Why |
|---|---|---|
| D1 | PostgreSQL major version supported by Prisma 7 and the migrations (currently developed against PGlite; confirm the provider's version against the project's `prisma/migrations`) | Migration compatibility. **VERIFY** before choosing. |
| D2 | TLS enforced (`sslmode=require` or stronger) | Credentials and personal data in transit |
| D3 | Automated backups **and point-in-time recovery**, with a retention window the owner states | Restore after error or incident; plan 15B.7 and LG-W11, LG-C13 |
| D4 | A separate staging database (and for the preview, its own) | Migration rehearsal (milestone 1.1) and OC-2 |
| D5 | A pooled endpoint for the web app **and** a direct or session-mode endpoint for the future worker | Plan 3A.6 (`SKIP LOCKED` and advisory locks do not work reliably through transaction pooling) |
| D6 | Region near users and the host (for example Mumbai) | Latency and data-residency preference (legal to confirm, U4) |
| D7 | Least-privilege roles: one for migrations, one for the app at runtime | Limits damage from an application compromise |
| D8 | Encryption at rest; access audit or log availability | Security review scope |
| D9 | Connection limits compatible with `DATABASE_POOL_MAX` (default 5 per instance) times the number of instances | Avoid exhausting connections |
| D10 | Export and exit: standard `pg_dump`-compatible export | No lock-in; restore drills in a different environment |

Candidate categories already named in `docs/ENVIRONMENT_SETUP.md` (not evaluated, not selected): managed serverless
PostgreSQL, managed PostgreSQL platforms, cloud-provider managed PostgreSQL. A comparison table is in
`docs/CRM_PHASE0_DECISION_OPTIONS.md` (U5).

Operational sequence once chosen (to run **only after the owner approves**): create staging database, apply
migrations, run `npm run db:seed`, create the first admin with the hidden-prompt script, enable backups and PITR, then
do a **restore test** into a scratch database and record the result (LG-W11).

---

## 3. Email, DNS and TLS dependencies

### 3.1 Email (WI-2, E4)

Current design: Resend (`RESEND_API_KEY`, `INQUIRY_EMAIL_FROM`, `INQUIRY_EMAIL_TO`). **No email has ever been sent for real.**
Rows are marked SENT only when the provider accepted them; unconfigured channels are SKIPPED with a reason.

| Step | Detail | Status |
|---|---|---|
| Decide the sending domain and monitored inbox | Decided (OD-02): `contact@weblytech.in`, shared-monitored. `webly.in` ownership is unknown and it is not used. Resend verification of `weblytech.in` is still outstanding | Decided; verification open |
| Create the provider account and add the domain | **VERIFY** the provider's current domain-verification flow | Not started |
| Publish SPF and DKIM records for the sending domain | Records are supplied by the provider; **VERIFY** exact names and values at setup time | Not started |
| Publish a DMARC record | Start in monitoring mode (`p=none`) with a report address, tighten later; policy is the owner's call | Not started |
| Decide a bounce and complaint process | Who watches provider bounce notices; suppression handling | Not started |
| Inbound mailbox for replies | The sending address must be answerable (a monitored mailbox, not a dead address) | Open (WI-2) |
| Test | `npm run inquiry:test` against the **preview** with a test recipient; then LG-W3 on production | Blocked on the above |

Constraint: tests must use addresses the owner controls. No real prospect or client address is ever used.

### 3.2 DNS (WI-1)

| Record | Purpose | Notes |
|---|---|---|
| Apex and `www` to the host | Serve the site | Canonical form decided (OD-01): `www.weblytech.in`; redirect the apex to it with a permanent (308) redirect in Vercel Domains (`docs/DEPLOYMENT.md`). `NEXT_PUBLIC_SITE_URL` must match the canonical form exactly. Host-specific target values: **VERIFY** at setup. |
| Preview subdomain (for example `preview.<domain>`) | Private staging (OC-2) | Separate project or environment, password protected, `noindex`. |
| SPF, DKIM, DMARC | Email authentication | Section 3.1. |
| CAA (optional) | Restrict which authorities may issue certificates | Only after the certificate authority used by the host is known (**VERIFY**). |
| Portal address (U7) | `/portal` path versus a `portal.` subdomain | Decide before CRM milestone 1.6; a subdomain needs DNS access and its own TLS. |
| TTL plan | Lower TTL a day before cutover; restore afterwards | Part of the launch script. |

### 3.3 TLS and HSTS

- Use the host's managed certificate for the apex, `www` and any subdomains (automatic issuance and renewal; **VERIFY** and record the renewal monitoring).
- The app already sends `Strict-Transport-Security: max-age=63072000; includeSubDomains`. **Risk to record:** `includeSubDomains` applies to every subdomain, including any future portal, preview or internal tool, so every one must serve valid HTTPS **before** it is created. Do **not** add the domain to a browser HSTS preload list without a deliberate owner decision, because removal takes months.
- Check after go-live (LG-W2): certificate chain and expiry, TLS version, HSTS and CSP present, no mixed content, redirect from `http` to `https`.

---

## 4. Backup, restoration and monitoring requirements

All numbers below are **proposals for the owner to accept or change**; they are not commitments.

### 4.1 Backup and restore

| Item | Proposal | Evidence required (gates LG-W11, LG-C13) |
|---|---|---|
| Recovery point objective (RPO) | Not more than 15 minutes of data loss (needs PITR) | PITR confirmed enabled; provider's retention window recorded |
| Recovery time objective (RTO) | Restore and serve within 4 hours | Timed restore drill |
| Backup retention | At least 7 days PITR plus daily snapshots for 30 days (owner and legal, U4 15A.4 item 7, decide the real figures; backup versus erasure policy applies) | Provider settings capture |
| Restore drill | Before the pilot (PG-3) and again in the dress rehearsal (L3): restore into a **scratch database**, run the migration state check and `npm run test`-style smoke queries, record elapsed time and any problem | Dated drill record with the commands used |
| Backup of non-database assets | Portfolio media bucket versioning or a copy; the repository is the source of truth for code and static assets | Bucket settings capture |
| Secrets backup | Environment variables are re-creatable from the owner's password manager; no secret lives only in the host dashboard | Written list of every secret and where its master copy lives (names only) |

### 4.2 Monitoring and alerting (LG-W10, LG-X5)

| Signal | How | Alert to |
|---|---|---|
| Site up (public routes) | External uptime monitor on `/` and a lightweight health route if added later | Named recipients (decision pending) |
| Inquiry endpoint health | Synthetic check that does **not** create a real lead (read-only), plus alert on rising `FAILED` or `SKIPPED` email logs and a growing outbox backlog | Named recipients |
| Error rate | Host logs and, if the owner chooses, an error tracker (a new third-party script or SDK needs CSP and privacy review; none is installed) | Named recipients |
| Database | Provider alerts for storage, connections, CPU, failed backups | Named recipients |
| Certificate and domain expiry | Provider and registrar notices plus a calendar reminder | Owner |
| Scheduled jobs | `/api/cron/outbox` and `/api/cron/digest` last-success check | Named recipients |
| Alert delivery test | Induce one failure and show the alert arriving (gate evidence) | n/a |

Who receives alerts and who is on call is an owner decision (shared with U1). **No monitoring is configured.**

---

## 5. Deployment checklist (to be executed only after the owner authorizes W2 implementation)

### 5.1 Before the first deployment

- [ ] U9, U5, WI-1, WI-2, WI-9 decided and recorded (names, plans, regions)
- [ ] Private repository exists; CI (`.github/workflows/ci.yml`) runs `npm run check` green on the default branch
- [ ] Environment variables prepared per environment (`.env.example`); secrets stored in the owner's password manager; **no value in the repository**
- [ ] `CRON_SECRET` generated (32+ characters), unique per environment
- [ ] Preview and production use **different** databases, secrets and sending credentials
- [ ] Preview is password protected and `noindex` (verify with a request, not by assumption)
- [ ] Rollback plan section 6 read and accepted

### 5.2 Preview deployment (OC-2)

- [ ] Deploy the current commit to the preview environment
- [ ] `npm run db:migrate` against the **preview** database succeeded; `db:seed` run
- [ ] pages carry `noindex, nofollow` and the sitemap is empty; unauthenticated visitors cannot view the preview
- [ ] `E2E_BASE_URL=<preview> npm run test:e2e:smoke` passes (the smoke suite is read-only; if the preview is password protected the suite needs a way through, **VERIFY** the host's bypass mechanism; do not weaken the protection)
- [ ] `npm run inquiry:test` with a test inbox the owner controls; reference number returned; email arrives
- [ ] Break the delivery on purpose (preview only): the form shows "not sent", never success
- [ ] Record results in `docs/PREVIEW-DEPLOYMENT.md`

### 5.3 Production deployment (not before the gates in the roadmap allow it)

- [ ] Dress rehearsal (L3) complete; security review final assessment closed; owner go decision recorded (L4)
- [ ] Production database backed up (PITR on) immediately before; backup identifier noted in the release record
- [ ] Migrations applied with the production URL (expand/contract; reversible by redeploy)
- [ ] Deploy; verify `/` and every route (LG-W1), headers and TLS (LG-W2)
- [ ] Real inquiry end to end (LG-W3) with the owner's own address
- [ ] Switch indexing on **only at cutover (L5)**: `NEXT_PUBLIC_SITE_URL`, sitemap, robots; submit the sitemap
- [ ] Monitoring and an induced test alert (LG-W10)
- [ ] `E2E_BASE_URL=https://<domain> npm run test:e2e:smoke` output kept (LG-W12)
- [ ] Lighthouse and real-device runs recorded (section 7)

---

## 6. Rollback checklist

| Situation | Action | Verify |
|---|---|---|
| Bad deploy, no data change | Redeploy the previous release (keep the last known good deployment pinned) | Smoke suite passes; version identifier matches |
| Bad deploy with an applied migration | Migrations follow expand/contract, so the previous version runs on the new schema; roll the **code** back first, do not reverse the schema | Previous release serves; no errors in logs |
| Data damage or bad migration | Point-in-time restore to just before the release **into a new database**, validate, then switch `DATABASE_URL` (last resort; record data loss window) | Row counts and spot checks; inquiry flow works |
| Wrong content or accidental indexing | Revert, set `noindex` via `NEXT_PUBLIC_SITE_URL`/robots, request removal if needed | `robots.txt` and meta robots captured |
| Email misconfiguration | Disable the channel (unset provider key): rows become SKIPPED with a reason and nothing false is reported; fix and use "Retry due messages" | Outbox statuses correct |
| Secret exposed | Rotate (database password, `CRON_SECRET`, provider key, webhook secret), redeploy, review audit log | Old secret rejected |
| DNS or certificate problem | Revert the DNS record (TTL lowered beforehand); check certificate status at the host | `https` valid from two networks |

**Incident procedure (R10):** who declares an incident, who communicates, where the timeline is kept, a post-incident review
template. Not yet written; this document supplies the technical rollback steps only. Rehearse in L3 (LG-X5, LG-X6).

---

## 7. Test preparation (protocols; none of these has been run)

**Not performed and not claimed:** Lighthouse, real-device testing, assistive-technology review, sound-by-ear. The following
are the prepared protocols and evidence formats. Run them only after the owner authorizes W3.

### 7.1 Lighthouse and field performance (F2, F4, LG-W5)

- **Targets to agree with the owner first** (no budget has been approved): LCP, CLS, INP/TBT and total transfer on `/`, one service page, `/work`, `/contact`.
- **Method:** Lighthouse (the version, device preset and throttling recorded) against the **preview or production URL**, not localhost, mobile and desktop, three runs each, median reported; save the JSON and HTML reports with the commit hash.
- **Known lab baseline (local, one laptop, W1 closure):** homepage main-thread blocking about 0.7 to 1.6 s cold, longest task about 0.5 to 0.7 s. These are not Lighthouse scores.
- **Field data:** only after real traffic exists (real-user metrics need a consented collection method; none is configured, so F4 stays open until the owner decides).
- Any added tool (for example the Lighthouse CLI) is a new dependency or an external tool: ask first.

### 7.2 Real-device matrix (I9, I12, LG-W4)

| Device class | Examples to cover (owner supplies the real devices) | Check |
|---|---|---|
| Recent iPhone, Safari | one current, one two years old | Lightweight studio, menu focus and scroll lock, form, safe areas, no overflow |
| Mid-range Android, Chrome | one common budget model | Same; touch targets; performance of the lightweight studio |
| Tablet, touch | iPad or Android tablet | First tap focuses, second tap enters (tested in emulation only so far); orientation change |
| Laptop with integrated graphics, Chrome and Edge | the owner's or a typical office laptop | 3D studio tier chosen, frame rate by eye and measured, console errors |
| Laptop with discrete GPU, Chrome, Safari or Firefox | one | High tier, hover focus, sound |
| Desktop external monitor / high DPI | one | Text sharpness, label placement (the W1 closure label fix) |

Record per device: model, OS and browser version, screenshots of home, a department focus and a service page, console
output, any visual or interaction fault, frame-rate impression and, if measurable, a performance recording.

### 7.3 Accessibility (A4, LG-W6)

- **Automated:** an audit tool (axe-based or equivalent) on every public route at 390, 768, 1440 px; zero critical issues; list the rest with justification. Tool installation needs approval.
- **Keyboard:** full tab order through header, menu (modal), studio switcher, each service page demo, contact form and footer; visible focus; no trap; Escape behaviours. (Automated checks of parts of this exist in `tests/e2e`; a human pass is still required.)
- **Screen readers (manual):** at least one Windows reader (for example NVDA with Firefox or Chrome) and one Apple reader (VoiceOver on iPhone). Script: landmarks and headings navigation, the studio (what is announced when focus changes), the demos (controls named, state announced), form errors announced, the error screen.
- **Visual:** colour contrast of all text on the dark theme, focus ring contrast, zoom to 200% and 400% reflow, reduced-motion and high-contrast settings, text spacing override.
- **Evidence:** a dated report naming tools and versions, who tested, issues with severity and fix status. Do not claim conformance to a standard level without an accessibility specialist's review; state exactly what was tested.

### 7.4 Sound by ear (I9)

Sound is muted by default and starts only after enabling it and a user gesture (`lib/sound/controller.ts`). Protocol:

1. Headphones and laptop speakers, a quiet room; note device and browser.
2. Enable sound, then exercise each trigger in order: studio ambience, hover focus, focus lock/shutter, department entry, UI toggles (list taken from `src/components/studio/useStudioSoundscape.ts`).
3. Judge per effect: audible but not startling, no clipping or clicks, no overlapping stacks when moving quickly across zones (cooldowns and voice limits), ambience loop seam inaudible, volume consistent.
4. Check mute persistence rules, that nothing plays before enabling, and that reduced-motion or a muted setting behaves as intended.
5. Record the result per effect (pass, fix, remove) with the reviewer's name and date. Licensing note (verified): sound is synthesised in code with Web Audio oscillators and buffers (`src/lib/sound/controller.ts`); the repository ships **no audio files** and the controller fetches none, so there is no third-party audio licence to record.

---

## 8. Website launch blockers (current, verified at 2026-11-10)

Blockers are things the owner or an external party must supply, or work that cannot start without authorization.

| # | Blocker | Needs | Gate |
|---|---|---|---|
| B1 | No hosting chosen or provisioned | U9 | LG-W1, LG-W2 |
| B2 | No production database, backups or restore test | U5 | LG-W11 |
| B3 | No domain or DNS access decided | WI-1 | LG-W1, LG-W7 |
| B4 | No verified sending domain; monitored inbox undecided; **no real email ever sent** | WI-2 | LG-W3 |
| B5 | Privacy notice contains "to be confirmed" legal entity details and is unreviewed | WI-6 | LG-W9 |
| B6 | Portfolio media: 0 approved items; PDF inconsistencies unresolved | WI-3, WI-4 | LG-W8 |
| B7 | 3D asset licences: catalogue records found but **no owner download record** and one texture does not match its code comment | WI-8 (owner confirmation) | Production release (licence compliance) |
| B8 | No monitoring or alert destination | Owner + provider | LG-W10 |
| B9 | No rollback or incident procedure rehearsed | Owner + W3 | LG-X5, LG-X6 |
| B10 | CI never run (no remote repository) | WI-9 | LG-W12 |
| B11 | No performance budget approved; no Lighthouse, real-device, assistive-technology or sound review | Owner + W3 | LG-W5, LG-W6, LG-W4 |
| B12 | Independent security reviewer not engaged | WI-11 | LG-C14 and security gates |
| B13 | Structured data and share images (S4, S5) not built | Authorization of that engineering item | LG-W7 |

Items that are **not** blockers but are open: analytics provider (WI-7, optional), W monogram and own Instagram profile (WI-5, polish).
