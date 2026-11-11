# Webly Tech Agency CRM and Client Portal: implementation plan

Status: **PLAN ONLY. Nothing in this document has been built.** **Revision 3.1: the owner's decisions (revisions 2 and 3, section 0) are incorporated, and revision 3.1 corrects internal inconsistencies found in review; it changes no decision (see Appendix A).** Awaiting review and approval.
Date: 2026-11-09 · Basis: the actual repository at commit `2c05e18` (inspected for this plan) plus the product brief.

## How to read this plan

- **Verified** means I read it in this repository.
- **Third-party API statements** (Meta, YouTube, etc.) come from my own knowledge of those platforms, which may be out of date. Platform APIs change often. Every such statement is marked **VERIFY** and must be re-checked against the current official documentation before the matching phase starts. No integration is assumed to work until it has been exercised against a real (test) account.
- Effort figures are rough orders of magnitude for planning, not commitments. They assume one senior full-stack developer working with AI assistance, and should be re-estimated at the end of Phase 1, when the foundations exist.
- Decisions that need you are collected in section 19.

---

## 0. Approved decisions (revisions 2 and 3)

The owner approved the following (rows 1-7 in revision 2, rows 8-12 in revision 3). They override anything earlier in this document that disagrees; the affected sections have been rewritten accordingly.

| # | Decision | Where it is applied |
|---|---|---|
| 1 | **Always-on background worker**, deployed separately from the web app, for minute-level publishing, shoot reminders, follow-ups and scheduled jobs. Durable queue, retries, idempotency, timezone-aware scheduling, execution history, monitoring and alerting, no duplicate publishing or notifications. | Section 3A (new), 9, 10, 16, 17, 18 |
| 2 | **No credential vault in the CRM.** Store secure *references* to an approved external password manager or secrets vault. Never store production credentials in ordinary fields, notes, files or logs. | Section 4.8 (rewritten), 7 |
| 3 | **Publishing priority: Instagram, then Facebook Pages, then YouTube, others later.** Manual publishing always available. API publishing enabled per platform, account and format only after verification. | Section 10 (rewritten), 18 |
| 4 | **Finance:** basic quotations, invoices and payments, with configurable numbering, tax fields, currency, payment status, partial payments and due dates. **No hard-coded tax rates, legal requirements or numbering rules. Tax configuration requires recorded accountant approval before production invoicing.** | Section 13 (rewritten) |
| 5 | **Configurable retention policies and export permissions**; exports restricted by role and client permission and audited; approved deletion workflows; no permanent deletion where retention obligations apply; **no invented legal retention periods**; legal and operational decisions that need owner or legal approval are listed. | Section 15A (new), 6.1 |
| 6 | **Phase 1 is the first usable internal release**: agency workspace, client organizations, invitations and account management, client memberships, role-based and custom permissions, tenant isolation, client-portal authentication, client profiles, service assignments, tasks and activity history. Extensible for all three divisions. | Section 18 (rewritten), 20.4 |
| 7 | **Pre-implementation security review documented**: Lead migration, ADMIN/MEMBER migration, tenant-aware jobs and webhooks, foreign-key isolation, authorization inventory, cross-client tests, migration rehearsal and rollback, invitation / reset / MFA roadmap. | Section 15B (new) |
| 8 | **Meta connections: both methods approved, per client.** Agency-managed connection (partner access, Webly-held credentials) and client-authorized connection through the portal (OAuth, client-owned token). Each client may use either, or both for different assets. | Section 11 (rewritten), 4.5, 6.3, 18 (Phase 7) |
| 9 | **Admin MFA (TOTP):** mandatory for **Super Admin from the start of Phase 1**; mandatory for **Agency Admin before internal go-live (milestone 1.7)**; client-user MFA stays configurable with the policy finalised before real client invitations (milestone 1.8). | Section 15B.8, 18.1, 19, 20 |
| 10 | **Tenant security is not delegated to a Prisma extension.** The data model (composite foreign keys), explicit repositories with a tripwire, the authorization engine and the isolation tests work together; the required test catalogue is explicit. | Sections 5, 15B.9, 20.3 |
| 11 | **External vault references are validated:** approved hosts and locator formats per tool, and references containing embedded credentials, tokens, or suspicious query or fragment values are rejected. The CRM still never stores production engineering credentials. | Section 4.8 |
| 12 | **Tenancy architecture approved:** workspace (agency) plus client; one live workspace on day one (formerly U8). | Sections 5, 19.1 |

**Still unresolved** (each with its implementation gate): see section 19.2. **Resolved in revision 3:** the Meta connection method (formerly U10), the tenancy architecture (formerly U8) and admin MFA timing (part of U13).

---

## 1. Existing architecture assessment

### 1.1 What exists (verified)

| Area | Current state |
|---|---|
| Framework | Next.js 16.4.3 App Router, **Cache Components enabled**, React 19.3 with the React Compiler lint rules, TypeScript strict, Tailwind v4 tokens. |
| Database | PostgreSQL via Prisma 7.10 (`prisma-client` generator, `@prisma/adapter-pg`). One schema file, **15 models**, 2 migrations. Local dev uses embedded PGlite. **No managed production database exists yet.** |
| Tenancy | **None.** No tenant or workspace column anywhere. `db()` is a global singleton, and every query is unscoped. |
| Identity | `User` with `Role` of `ADMIN` or `MEMBER` only. DB-stored sessions (SHA-256 of a 256-bit token), scrypt passwords (N=2^15), 12-character minimum, lockout after repeated failures, `__Host-` cookie in production. **No password reset, no email verification, no invite email (a temporary password is shown once), no MFA, no client accounts.** |
| Authorization | `lib/server/auth/dal.ts`: 11 coarse permissions mapped from the 2 roles. `requireUser(permission)` on pages, `assertUser(permission)` on all **33** Server Action exports and route handlers, re-asserted in `crm/queries.ts`. `proxy.ts` is only an optimistic cookie gate. Enforcement is consistent but **role-only: no resource-level or per-user policy**. |
| Domain data | `Lead` (the agency's own sales enquiries, from the website form), `InquirySubmission`, `LeadActivity`, `FollowUpTask`, `Proposal`, `PortfolioProject/Media/Result`, `Service`, `SiteSettings`. |
| Email | Durable outbox (`EmailLog`) with claim-first processing, backoff retries, idempotency keys, recipient gates and daily caps (Phase 0.1). Resend over `fetch`, **plain text only**. Webhook channel with HMAC signing. |
| Jobs | Two Vercel Cron routes (`/api/cron/outbox`, `/api/cron/digest`), Bearer secret, **once daily**. **No generic job queue.** |
| Files | `lib/server/storage.ts`: SigV4 presigned **PUT** for S3-compatible storage, images and videos only, for **public portfolio media**. The presigner already supports GET. There is **no private file model, no file records, no access logging, no virus scanning**. |
| Rate limiting | Shared PostgreSQL limiter plus trusted client IP (Phase 0.1). Reusable as-is. |
| Audit | `AuditLog` plus `audit()` helper. Reusable. |
| UI | `components/crm` is about 520 lines (nav, forms, list primitives). Responsive only at a basic level; the Phase 0.1 report found clipped tables and small tap targets on mobile. No table, dialog, calendar, kanban or file-uploader components. |
| Tests | Vitest 5 with a PGlite integration harness (`tests/support/pg.ts`) that applies the real migrations. 89 tests. No browser E2E in the repository (Playwright was run ad hoc from a scratch folder). |
| Public site | Public pages, three service pages, portfolio and configurator. **Must not be disturbed.** |
| Docs and git | Local git repo, 2 commits, no remote. |

### 1.2 Gaps the brief exposes

1. **Tenancy:** the whole schema is single-tenant, so tenant isolation must be introduced **under** existing data.
2. **Two user populations:** staff and client users need different login surfaces, session audiences and policy rules.
3. **Policy engine:** role to permission is too coarse for presets, per-user overrides, client-scoped access and service entitlements.
4. **Time-driven work:** publishing, reminders, syncs and webhooks need minute-level scheduling and a durable job queue. Daily cron is not enough.
5. **Private files** with per-client access control.
6. **Secrets handling:** there is currently no encrypted storage for third-party tokens.
7. **Account lifecycle:** password reset, invites, MFA.
8. **UI toolkit** for dense operational screens, with real mobile behavior.
9. **Caching rule:** the repo uses `"use cache"` with global tags for portfolio and settings. **Tenant data must never be cached under a global key.**

---

## 2. Reusable existing functionality

| Reuse as-is | Extend | Replace or retire |
|---|---|---|
| Sessions, scrypt hashing, lockout, `__Host-` cookie | Session gets an `audience` (STAFF or CLIENT) and a workspace context | `Role { ADMIN, MEMBER }` enum becomes memberships + capabilities (migrated, not dropped until the end) |
| Email outbox, retries, gates, caps, idempotency keys | Add `workspaceId`, new `EmailKind`s, HTML templates, notification preferences | `dal.ts` permission map becomes the new capability engine (same call sites) |
| Shared rate limiter, trusted IP, recipient assessment | Per-tenant keys, new endpoints (portal login, webhooks, invites) | Daily-only cron for time-sensitive work |
| `AuditLog` | Add `workspaceId`, `clientId`, `actorType`, request id | |
| Presigned S3 upload | Private bucket, multipart for large video, signed GET download route, file records | |
| Portfolio CMS, public site, inquiry form | Inquiry form keeps writing to `Lead` (now "Enquiry") for the default workspace | |
| PGlite integration test harness | Add tenant-isolation suites, mock Meta server | |
| Lead pipeline, follow-ups, proposals | Become the **Sales CRM** module (enquiries to opportunities, quotations) | |
| Lockout, validation patterns (zod), `ActionForm` | Reuse for all new forms | |

**Naming rule to avoid confusion.** The existing `Lead` table keeps its name and data (mapped in code as **Enquiry**: Webly Tech's own prospects). Meta and form leads that belong to Webly's *clients* are a different entity, **ClientLead**. They never share a table.

---

## 3. Proposed application structure

One Next.js application and one database, organised as domain modules. **Not three CRMs.**

```
src/
  app/
    (site)/                      public website: unchanged
    crm/                         staff app (existing URLs preserved)
      (app)/ dashboard, enquiries (=leads), clients, projects, content, shoots,
             campaigns, client-leads, files, finance, tasks, reports, team, settings
    portal/                      client portal (new, separate layout, session audience CLIENT)
    api/
      inquiry/                   existing
      cron/                      existing outbox and digest routes, kept only as an authenticated manual trigger and the worker-health watchdog (section 17)
      webhooks/meta|youtube/     signature-verified, idempotent
      files/                     authenticated download + upload-intent
      oauth/meta|google/         connect callbacks
  modules/                       domain code (no React)
    core/        workspace, membership, authz (engine), audit, notifications, jobs, files, activity, comments
    sales/       enquiries, opportunities, quotations (builds on existing lead code)
    clients/     organizations, contacts, services, onboarding, assignments
    tasks/       tasks, subtasks, dependencies, recurrence
    engineering/ projects, milestones, workflow, bugs, deployments, support, maintenance
    content/     accounts, calendar, shoots, production, approvals, publishing, analytics
    growth/      ad accounts, campaigns, insights, lead ingestion, client-leads, conversion
    finance/     tax, quotations, invoices, payments, PDFs
    integrations/ meta/, google/ (YouTube now, Ads later), instagram/, facebook/, registry
    reports/
    jobs/        job types: zod payload schema + handler, imported by BOTH the web app and the worker
  lib/server/                    existing infrastructure (db, email, rate-limit, client-ip, storage)
  components/ui/ crm/ portal/    shared design-system components
```

Rules:
- Modules expose **repositories and services** that always take an `ActorContext`; route handlers and Server Actions are thin.
- **A separate worker** (`worker/index.ts`, plain Node, no Next.js runtime) runs all time-driven work and is deployed independently of the web app (section 3A).
- Only `modules/core` may touch the unscoped Prisma client. Everything else uses the **tenant repositories** built on `scoped(ctx)`, the explicit-predicate, tripwire-guarded layer defined in section 5 (it is *not* a client trusted to inject filters). A lint rule enforces this.
- Prisma moves to a **multi-file schema** (one file per domain) so about 70 models stay reviewable. **VERIFY** the Prisma 7 config for a schema folder before relying on it; fallback is one large file.
- New navigation is **entitlement-driven**: the same shell shows only the modules a user's role and the client's purchased services allow.

---

## 3A. Background worker and job architecture

**Decision:** a small, always-on worker process, deployed separately from the web application, runs everything that is time-driven: publishing, shoot and follow-up reminders, task-overdue scans, token refresh checks, integration syncs, webhook processing, outbox delivery, scheduled reports, retention and export jobs. The web app only *enqueues* work and serves UI. Vercel cron is no longer the scheduling mechanism (section 17).

### 3A.1 Shape

- **Same repository, same domain code.** `worker/index.ts` is a plain Node entrypoint (no Next.js runtime) that imports handlers from `modules/*/jobs`. A job type's schema (zod) and handler live next to the domain code, so web and worker can never disagree about payloads.
- **Queue in PostgreSQL** (no new infrastructure to start). Tables:
  - `Job`: `id`, `workspaceId`, `clientId?`, `type`, `payloadVersion`, `payload` (JSON, validated per type; **never contains secrets**, only entity ids), `status` (QUEUED, RUNNING, SUCCEEDED, FAILED, DEAD, CANCELLED), `runAt` (UTC), `priority`, `attempts`, `maxAttempts`, `backoff` policy, `lockedBy`, `leaseExpiresAt`, `idempotencyKey`, `dedupeKey`, `createdBy`, `lastError` (sanitised), `createdAt`.
  - `JobRun`: one row per attempt: `jobId`, `attempt`, `workerId`, `startedAt`, `finishedAt`, `outcome`, `errorClass`, `durationMs`, and a short sanitised result summary. This is the **execution history** shown in the admin UI.
  - `Schedule`: recurring definitions (workspace, type, cron-style rule, **IANA timezone**, `nextRunAt`, enabled) that materialise `Job` rows.
  - `WorkerHeartbeat`: `workerId`, `version`, `lastSeenAt`, `inFlight`.
- **Uniqueness:** `(workspaceId, type, idempotencyKey)` is unique, so enqueueing the same logical work twice is a no-op. `dedupeKey` lets a newer job replace a pending one (for example rescheduling a reminder).

### 3A.2 Execution semantics

- **Claiming:** `SELECT ... FOR UPDATE SKIP LOCKED` on due `QUEUED` jobs, setting `status=RUNNING`, `lockedBy`, and a **lease**. The worker heartbeats to extend the lease; a reaper returns jobs with expired leases to `QUEUED` (counting the attempt). Several worker replicas are safe; the first deployment runs one.
- **At-least-once delivery + idempotent handlers = effectively once.** Every handler must be safe to run twice. Rules:
  1. Compare-and-set state transitions (`UPDATE ... WHERE status='QUEUED'`), never read-then-write.
  2. Record **intent before a side effect** (for example `ContentTarget` to `PUBLISHING` with its idempotency key) and **reconcile after an unknown outcome** (after a timeout, ask the platform whether the post exists before retrying).
  3. Outbound email keeps its existing idempotency keys; notifications use a unique `(recipient, eventKey, channel)` delivery row so a retry cannot create a second notification.
- **Retry and failure handling:** classified errors. *Transient* (network, 5xx, rate limit) retry with exponential backoff and jitter up to `maxAttempts`; *permanent* (validation, revoked permission, policy rejection) go straight to `FAILED` with a human-readable reason; exhausted retries become **`DEAD`** (the dead-letter view) and alert. Dead and failed jobs can be retried or cancelled by an authorised admin from the UI (audited).
- **Concurrency and rate limits:** per-type concurrency caps and per-connection buckets (for example one Meta app/account at a time) so a sync cannot starve publishing. Priority classes: publishing and reminders above syncs above reports. **Pause switches** per job type and per client (and a global kill switch) for incidents.
- **Graceful shutdown:** on SIGTERM stop claiming, finish or release in-flight jobs, mark the heartbeat stopped.

### 3A.3 Timezone-aware scheduling

- User-facing schedules (publish time, shoot reminders, follow-ups, recurring tasks, invoice due dates) store **the local wall-clock time and the IANA zone** *and* the computed UTC `runAt`. UTC drives execution; the local time and zone are the source of truth for display and for recomputation when an event is edited.
- Reminders are offsets from the event start (configurable, for example 24 h and 2 h). Editing or rescheduling the event **replaces** its pending reminder jobs through `dedupeKey`, so no stale reminder fires.
- Recurring rules are evaluated in the rule's zone. Behaviour at daylight-saving boundaries (a local time that does not exist, or occurs twice) is defined once and tested, even though the first deployment's zone (`Asia/Kolkata`) has no DST, because the platform is meant to become multi-agency.
- "End of day" for due dates and overdue status uses the workspace's zone.

### 3A.4 No duplicate publishing or notifications

| Risk | Control |
|---|---|
| Two workers pick the same job | `SKIP LOCKED` claim + lease; unique idempotency key on enqueue. |
| Worker dies mid-publish | Lease expiry requeues; handler sees `PUBLISHING` with an idempotency key, **checks the platform first**, and only publishes if the post does not exist; if it cannot tell, it marks `NEEDS_REVIEW` for a human instead of guessing. |
| Retry after timeout | Platform idempotency/dedupe where offered, otherwise the reconcile step above. |
| Edited event after reminders were queued | `dedupeKey` replacement; reminder handler re-reads the event and **no-ops if the time or recipient set no longer matches**. |
| Duplicate notification | Unique delivery row per `(recipient, eventKey, channel)`. |
| Duplicate webhook delivery | `WebhookEvent` unique external id (section 11). |

### 3A.5 Monitoring and alerting

- **Health:** the worker writes `WorkerHeartbeat` every few seconds. The web app exposes an authenticated health summary (worker alive, version, queue lag, dead jobs, last successful run per job type) and an admin **System health / Jobs** page (capability `jobs:manage`) with job list, runs, retry, cancel and pause controls.
- **Alert conditions (initial set):** heartbeat stale for more than 2 minutes; oldest due job older than N minutes (queue lag); any job in `DEAD`; failure rate per job type above a threshold; publishing failure; connection entering `NEEDS_REAUTH`; sync lag per connection; webhook ingestion failures above a threshold; disk/DB errors in the worker.
- **Alert delivery must not depend on the queue it monitors:** alerts are sent by a small direct path (email via the existing provider and an optional chat webhook), **plus an independent watchdog** (a daily web-side check, and an external uptime monitor pinging the health endpoint) so a dead worker is noticed even if it cannot alert about itself. Who receives alerts and who is on call are decisions for you (section 19).
- **Logging:** structured JSON logs with `jobId`, `type`, `workspaceId`, `clientId`, `attempt`, duration; **no personal data and no tokens**.

### 3A.6 Deployment and release coordination

- The worker and the web app deploy independently and use the **same PostgreSQL database through different connection strings**: the web app uses `DATABASE_URL` (the pooled connection) and the worker uses `WORKER_DATABASE_URL`, a **direct or session-mode** connection, because `SKIP LOCKED` claims, leases, advisory locks and long transactions do not work reliably through a transaction-mode pooler. Secrets that both processes need (encryption key ring, integration credentials, email provider) are configured separately on each host; the per-process list is in 3A.7 and the full variable table is in section 16.
- **Version skew:** migrations follow expand/contract so version N and N+1 of both processes can run at once. Jobs carry `payloadVersion`; a worker that does not understand a job type or newer payload version **leaves it queued and raises an alert** instead of failing it.
- **Local development and tests:** `npm run worker` runs it locally; handlers are unit-tested in-process against PGlite with an **injectable clock**, so scheduling, DST and retry behaviour are tested without waiting.
- **Tenant safety:** the worker builds its `ActorContext` from the job row (workspace and client), re-fetches every entity through the tenant repositories (section 5, layer 2), and refuses a job whose payload references an entity outside that tenant (section 15B.3).
- **Host choice, sizing and region are unresolved** (section 19, U1). Requirements for the host: always-on process, restart on crash, secrets injection, log retention, deploy from the repository, and network access to PostgreSQL, object storage and the platform APIs.

### 3A.7 Worker configuration (environment variables)

Names only; values are never committed. The authoritative table of every variable, with which process uses it, is in **section 16**; this subsection lists what the worker needs.

**Worker-specific variables**

| Variable | Required | Purpose |
|---|---|---|
| `WORKER_DATABASE_URL` | Yes | Direct or session-mode connection to the PostgreSQL database (3A.6). The web app does **not** use it. |
| `WORKER_ID` | No | Stable name used in heartbeats and job locks; defaults to host name plus process id. |
| `WORKER_CONCURRENCY` | No | Maximum jobs the process runs at once; the per-type and per-connection caps in 3A.2 still apply. |
| `JOB_PAUSE_TYPES` | No | Comma-separated job types this worker will not claim. An emergency pause applied by restarting the worker when the admin pause switches (stored in the database, 3A.2) are not reachable. |
| `ALERT_EMAIL_TO` | Yes in production (at least one alert channel: this or the webhook) | Recipients of operational alerts (3A.5). **Who these are is decision U1.** |
| `ALERT_WEBHOOK_URL` | No | Optional chat or incident webhook for alerts. |

**Variables the worker also needs, documented in section 16:** `APP_ENCRYPTION_KEYS`, `APP_ENCRYPTION_ACTIVE_KEY_ID` (decrypt integration tokens); `META_APP_ID`, `META_APP_SECRET`, `META_GRAPH_VERSION`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (syncs, token refresh, publishing); `RESEND_API_KEY`, `INQUIRY_EMAIL_FROM`, `INQUIRY_EMAIL_TO`, `INQUIRY_WEBHOOK_URL`, `INQUIRY_WEBHOOK_SECRET`, `INQUIRY_CONFIRMATION_DAILY_CAP`, `INQUIRY_NOTIFICATION_DAILY_CAP`, `INQUIRY_EMAIL_MX_CHECK` (outbox, reminders, alerts); the `STORAGE_*` settings including `STORAGE_PRIVATE_BUCKET` and `STORAGE_PRIVATE_REGION` (export files, quarantine and purge); `NEXT_PUBLIC_SITE_URL`, `PORTAL_BASE_URL` (links in emails); `INVITE_TTL_HOURS` (invitation expiry); `SENTRY_DSN` (optional).

**Variables the worker does not need:** `DATABASE_URL`, `CRON_SECRET`, `TRUST_PROXY_HOPS`, `MFA_ISSUER`, `FILE_SIGNED_URL_TTL_SECONDS`, `FILE_MAX_BYTES_*`, `META_WEBHOOK_VERIFY_TOKEN`, `META_OAUTH_REDIRECT_URI`, `META_DEAUTHORIZE_URL`, `META_DATA_DELETION_URL`, `GOOGLE_OAUTH_REDIRECT_URI` (web-only endpoints and settings).

**Removed from earlier drafts:** `JOB_RUNNER_SECRET` and `JOB_CONCURRENCY` are **not** required. The worker is not triggered over HTTP, so it has no runner secret (the retained cron routes authenticate with the existing `CRON_SECRET`), and concurrency is `WORKER_CONCURRENCY` plus the per-type caps.

---

## 4. Database schema and relationships

Conventions for **every** table:
- `id` cuid · `workspaceId` NOT NULL · `createdAt` / `updatedAt` · soft delete via `deletedAt` where the business needs recovery.
- Client-owned tables also carry `clientId` NOT NULL and a **composite foreign key `(workspaceId, clientId)`** to `Client(workspaceId, id)`. This makes a cross-tenant reference impossible at the database level, not just in code.
- Money is `Int` minor units + `currency` (never floats). Timestamps are `timestamptz`; the business timezone defaults to `Asia/Kolkata` and each schedule stores its own IANA zone.
- Status columns are enums backed by a `StatusHistory` row per transition (who, when, from, to, reason).
- Existing tables are **extended additively** (new nullable `workspaceId` first, backfilled, then NOT NULL). Nothing is dropped or renamed in the database (`@@map` is used if code names change).

### 4.1 Core / identity

| Entity | Key fields and relationships |
|---|---|
| `Workspace` | The agency tenant. Webly Tech = workspace #1 (the SaaS seam). name, slug, timezone, currency, branding, settings. |
| `User` (existing) | Identity only: email, name, password hash, lockout fields, `mfaSecretEnc?`. Gains `kind` (STAFF or CLIENT) later via memberships. |
| `WorkspaceMembership` | user, workspace, `role`, `clientScope` (ALL or ASSIGNED), active, invitedBy. Staff. |
| `ClientMembership` | user, client, preset, active. Client users. |
| `Role` / `RoleCapability` | System roles seeded (section 6); per-workspace custom roles later. |
| `CapabilityOverride` | membership, capability, effect (GRANT or DENY). The "configurable access policies". |
| `ClientUserPermission` | client membership, capability (used by the Custom preset). |
| `Invitation` | email, target (workspace role or client + preset), tokenHash, expiresAt, acceptedAt. |
| `PasswordResetToken`, `MfaRecoveryCode` | hashed, single-use, expiring. |
| `Session` (existing) | + `audience`, `workspaceId`, `clientId?`, `mfaVerifiedAt?`. |
| `AuditLog` (existing) | + `workspaceId`, `clientId?`, `actorType`, `requestId`, `ip` (hashed). |

### 4.2 Clients, sales, team, tasks, communication

| Entity | Notes |
|---|---|
| `Client` | organisation, status (ACTIVE, INACTIVE, ARCHIVED), accountManagerId, onboardingStatus, internal notes. Unique `(workspaceId, id)` for composite FKs. |
| `ClientContact` | multiple per client; may link to a `ClientMembership`. |
| `ClientService` | `client`, `service` (ENGINEERING, CONTENT, GROWTH), status, start/end, plan notes. **Drives portal entitlements.** |
| `Lead` (existing; the Enquiry) | + `workspaceId`; `clientId?` set on conversion; stage set unchanged for existing data. |
| `Opportunity` | enquiry or client, value, stage, expected close, won/lost reason, owner. |
| `Quotation` / `Proposal` (existing) | see finance. Existing `Proposal` rows are preserved and linked. |
| `TeamDepartment`, `StaffClientAssignment` | membership to client assignments; `workload` is derived. |
| `Task` | **shared** by all modules: client?, project?, parentId (subtasks), assignee, priority, due, status, progress, recurrence rule, `subjectType/subjectId`. Existing `FollowUpTask` stays for enquiries; new work uses `Task`. |
| `TaskDependency` | blocker to blocked. |
| `Comment` | `subjectType/subjectId`, body, `visibility` (INTERNAL or CLIENT), author. |
| `ActivityEvent` | append-only timeline: subject, verb, actor, `visibility`, meta (no secrets). |
| `ApprovalRequest` + `ApprovalResponse` | **generic**: subject (content item, design preview, shoot, quotation, launch), version, requested from, status, comments, history. |
| `Notification`, `NotificationPreference` | in-app items and per-user, per-event, per-channel preferences. |
| `SupportTicket` | shared; engineering support requests and portal "Support". |

Polymorphic references (`subjectType/subjectId`) have no database foreign key. They are validated in code **including the tenant check**, and covered by tests. Where integrity matters most (approvals, files), typed join tables are used instead.

### 4.3 Digital Engineering

`Project` (client, manager, stage, dates, budget, brief JSON, scope, tech requirements) · `ProjectStage` enum for the workflow (DISCOVERY, REQUIREMENTS, UI_UX, DEVELOPMENT, INTERNAL_TESTING, CLIENT_REVIEW, REVISIONS, DEPLOYMENT, MAINTENANCE) · `Milestone` · `ProjectMember` (developer, designer, PM) · `DesignPreview` (file/link + version + approval) · `Bug` (severity, priority, assignee, status, steps, environment, resolution, testing result) · `BugEvent` · `Environment` (STAGING/PRODUCTION: URL, status, last deploy) · `DeploymentChecklistItem` · `LaunchApproval` (approval request subtype) · `HandoverDocument` (file link) · `MaintenancePlan` (cadence, renewal date) · `RenewalReminder`.
**Credentials:** only references to an external vault (4.8). No credential value exists on any of these tables.

### 4.4 Content Studio

| Entity | Notes |
|---|---|
| `SocialAccount` | client, platform, handle, external id, `connectionId`, status, **`capabilities` JSON recorded when connected** (what this account can actually do: publish feed, reel, story, carousel; read insights), tokenExpiresAt, syncStatus. |
| `ContentCampaign`, `ContentTopic` | grouping. |
| `ContentItem` | client, type (REEL, POST, CAROUSEL, STORY, VIDEO), stage (the production workflow), owner, caption, hashtags, scheduledAt + tz, shootId?, approval status. |
| `ContentTarget` | one row **per platform per item**: state (DRAFT, QUEUED, PUBLISHING, PUBLISHED, FAILED, MANUAL_REQUIRED), mode (API or MANUAL), `idempotencyKey`, externalPostId, url, publishedAt, attempts, lastError. |
| `ContentVersion` | file links per version (raw, edit v1/v2, final, thumbnail). |
| `Shoot` | client, title, date, start/end (`timestamptz`), location, brief, status, client instructions, internal notes, script, references. |
| `ShootCrew` | shoot, user, role (PHOTOGRAPHER, VIDEOGRAPHER, EDITOR), plus `ShootParticipant` for models/talent. |
| `EquipmentItem`, `ShootEquipment` | inventory and bookings. |
| `ShotListItem`, `ShootChecklistItem` | ordered, with completion state. |
| `ShootRescheduleEvent` | history of date/time/location changes with reason and who. |
| `ContentMetricSnapshot` | per target per fetch: metrics as **nullable** columns plus `availability` JSON, so "unavailable" is never stored as 0. |
| `MonthlyContentReport` | generated snapshot. |

### 4.5 Growth Lab

| Entity | Notes |
|---|---|
| `IntegrationConnection` | workspace, client?, provider (META, GOOGLE), **`mode` (AGENCY or CLIENT; set per connection, so a client can use either or both)**, `tokenOwner` (AGENCY or CLIENT), `credentialId?` (agency mode: points at a workspace-level `IntegrationCredential`), `authorizedByUserId?` and `authorizedExternalUserId?` (client mode), external account id, scopes **granted and declined**, status (`CONNECTING`, `ACTIVE`, `NEEDS_REAUTH`, `ACCESS_REVOKED`, `PERMISSION_DEGRADED`, `DISCONNECTED`, `ERROR`), `isPrimary`, `tokenCiphertext` and `tokenKeyId` (client mode only), `tokenExpiresAt`, `lastSyncAt`, `lastError`. `UNIQUE (provider, externalAccountId)` across all workspaces. Shared by Content (Instagram/Facebook/YouTube) and Growth (Meta Ads). See section 11. |
| `IntegrationCredential` | workspace-level agency credential (for example a system-user token): owner AGENCY, `tokenCiphertext`, `tokenKeyId`, `tokenExpiresAt?`, status, rotation metadata. Never shown, never in logs. Agency-mode connections reference it. |
| `ConnectLink` | signed, single-use, expiring prompts the agency can send to a named client contact; opening one still requires portal sign-in as a user of that client (section 11.2). |
| `OAuthState` | single-use, short-lived `state` (and PKCE verifier if used) bound to portal session, user and client; deleted on use. |
| `AdAccount` | connection, platform, external id, currency, timezone, status, client. |
| `AdCampaign`, `AdSet`, `Ad` | synced mirrors with external ids, status, budgets, objective. Platform-specific tables are separate from a thin platform-agnostic `AdPlatform` enum so Google Ads adds without redesign. |
| `AdInsightDaily` | entity level, entity id, date, spend, impressions, reach, clicks, leads (**nullable**), currency, attribution setting, `fetchedAt`; unique per (entity, date, attribution). |
| `MetaPage`, `LeadForm` | pages and instant forms linked to a client. |
| `WebhookEvent` | provider, external event id **unique**, signature valid, payload, status, attempts, processedAt, error. |
| `ClientLead` | client, source (META_INSTANT_FORM, MANUAL, IMPORT...), `externalLeadId` **unique per client**, name, phone, email, form responses JSON, campaign/adset/ad ids, status (NEW, CONTACTED, INTERESTED, FOLLOW_UP, QUALIFIED, CONVERTED, LOST), priority, assignee, nextFollowUpAt, conversionValue, lostReason, `attribution` (imported) kept apart from **manual outcome fields**. |
| `ClientLeadActivity` | notes, status changes, follow-ups. |
| `SalesOutcome` | manually entered: qualified date, converted date, revenue, entered by. Distinct from platform attribution. |

### 4.6 Files

`FileAsset` (client?, project?, shoot?, content item?, folder, kind, storageKey, size, mime (**sniffed**, not trusted), sha256, uploadedBy, status UPLOADING/READY/QUARANTINED/DELETED, visibility INTERNAL/CLIENT, retention) · `Folder` (typed: CLIENT, PROJECT, SHOOT, RAW_FOOTAGE, EDITED, FINAL, CAMPAIGN_CREATIVE, DOCUMENT, REPORT) · `ExternalLink` (Google Drive etc.; allow-listed hosts) · `FileAccessLog` (who, when, action, ip hash).

### 4.7 Finance

`TaxProfile` (workspace: legal name, tax ids, address) · `TaxRate` (named, percent, configurable) · `NumberSequence` (per workspace, document type, period) · `Quotation` (+`QuotationLine`: description, qty, unit price, discount, tax rate; validity date, approval status, PDF file) · `Invoice` (+`InvoiceLine`; number, dates, status DRAFT/ISSUED/PARTIAL/PAID/OVERDUE/VOID, totals, **outstanding derived from payments**) · `Payment` (invoice, amount, date, method, reference, recorded by; partial payments allowed) · `FinanceSettings`.

### 4.8 Credential references (Digital Engineering and infrastructure)

**Decision:** the CRM does **not** contain a credential vault. It stores *references* to secrets that live in an approved external password manager or secrets vault.

- **`SecretReference`** (internal-only; never visible to client users, never in portal serialisers, reports or exports by default): `workspaceId`, `clientId?`, `projectId?`, `environment` (STAGING, PRODUCTION, OTHER), `label` (for example "Production hosting login"), `provider` (the approved tool, chosen from a workspace-level allow-list), `locator` (a link or item identifier that is meaningful only inside that tool), `ownerId`, `accessNotes` (who to ask, rotation date; **never the secret**), `lastVerifiedAt`, `status`.
- **Allow-list of tools** is a workspace setting. A locator must pass the host, format, credential and query/fragment validation in **4.8.1**; references containing embedded credentials, tokens or suspicious values are rejected. Which tool is approved is **your decision** (section 19, U2).
- **Guardrails against secrets entering ordinary fields** (best-effort, because no filter is perfect):
  - Free-text fields (notes, comments, descriptions, task bodies, support tickets) run through a **secret-pattern detector** on save (private-key blocks, common API-key prefixes, high-entropy tokens, `password:`-style assignments, connection strings with credentials). A hit **blocks the save** for internal staff with a clear message pointing to `SecretReference`; for client users it also blocks and shows guidance. Detection events are audited **without** logging the matched text.
  - The same detector runs over **file uploads of text-like types** (`.env`, `.txt`, `.json`, `.yaml`, `.pem`, `.key`) and rejects or quarantines matches; certain extensions (`.pem`, `.key`, `.p12`, `.env`) are blocked outright.
  - **Log scrubbing:** a shared redaction utility is applied to structured logs, `ActivityEvent.meta`, `AuditLog.meta`, error messages and job results; tests assert that known fake secrets never appear in any of them.
- **Access:** capability `secretrefs:read` (named roles, for example Project Manager and Developer on assigned projects). Opening a reference writes an audit entry. The CRM never fetches the secret itself.
- **Hygiene:** reminders (via the worker) when a reference's `lastVerifiedAt` is old or a project is archived, so references to retired credentials are cleaned up.
- **Third-party integration tokens** (Meta, Google) are a different case: they are required for the system to function, so they are stored **encrypted** (section 15.1) in `IntegrationConnection`, never shown, and never in logs. They are not entered by users and are never presented as project credentials.
- **Limits of this approach, stated plainly:** detection can miss novel formats, and a determined person can paste a secret in an unusual form. The control reduces accidents; the policy (training and an approved vault) is what prevents the practice.

#### 4.8.1 Validation of vault references

The CRM **never stores production engineering credentials** (unchanged). A `SecretReference` locator is accepted only if it passes **all** of these checks, at save time and again whenever the tool template changes (a worker job re-validates stored references and flags failures).

**Tool templates (no provider is assumed).** The workspace registers one or more *tool templates*; the system ships **none**, because the approved tool is the owner's decision (section 19, U2). A template defines:
- one or more **exact approved hosts** (compared after normalisation, see below),
- an allowed **path pattern** (regular expression anchored at both ends),
- an **allow-list of query-parameter names** (default: none), each with a value pattern,
- an allowed **fragment pattern** (default: none),
- or, for tools that use plain identifiers instead of links, an **identifier pattern** (for example a UUID).

**Rules enforced for every locator:**
1. **Scheme:** `https` only. `http`, `javascript`, `data`, `file`, `blob`, `ftp` and anything else are rejected.
2. **Host:** must **exactly** equal a registered host after normalisation (lower-case, IDN converted to punycode and compared in punycode). Suffix tricks such as `vault.example.evil.com` or `evil-vault.example.com` fail because comparison is exact (or a registered suffix match at a dot boundary, if the template explicitly allows subdomains). IP-literal hosts, `localhost`, internal hostnames and non-default ports are rejected unless the template registers them.
3. **No embedded credentials:** a URL containing userinfo (`user:pass@host`) is rejected.
4. **Query string:** rejected if it contains any parameter **not** on the template's allow-list. Even allow-listed parameters must match their value pattern. Independently of the template, any parameter name or value that **looks like a credential or signature** is rejected: names such as `token`, `access_token`, `auth`, `key`, `apikey`, `secret`, `password`, `pwd`, `sig`, `signature`, `X-Amz-*`, `code`, `session`, `jwt`, `bearer`; values with a known token prefix, a JWT shape, or **high entropy** above a threshold and length above a limit.
5. **Fragment:** rejected unless the template allows a fragment and the value matches its pattern. A fragment is rejected if it looks like a credential (fragments are a common place for tokens that never reach the server logs).
6. **Path:** must match the template pattern; path segments that look like secrets (long high-entropy segments not matching the allowed identifier shape) are rejected.
7. **Length and characters:** a maximum length; control characters, whitespace and encoded line breaks rejected.
8. **Share links with embedded access** (links that grant access to anyone holding them) are rejected where the template can identify them; because the system cannot know every tool's link formats, the template's **strict allow-list is the real control** and an unrecognised shape is rejected by default, not accepted.
9. **Other fields:** `label` and `accessNotes` run through the secret-pattern detector described above.

**Handling:** the canonical (normalised) locator is stored; the **host is displayed**; the CRM **never fetches** the locator server-side (no SSRF, no preview, no metadata scraping); it opens in a new tab with `rel="noopener noreferrer"` after an "external link" notice; create, update and open events are audited **without logging the locator query or fragment**.

**Tests (unit, with a table of fixtures):** accepted canonical examples for a sample template; rejected cases for each rule above (userinfo, `javascript:`, wrong scheme, look-alike and suffix hosts, IDN homographs, IP hosts, unregistered ports, unknown query parameters, credential-like parameter names and values, JWT-shaped values, high-entropy fragments, over-long values, encoded newlines); a regression test that no rejected value is ever echoed into logs or audit metadata.

### 4.9 ERD (core relationships)

```mermaid
erDiagram
  Workspace ||--o{ WorkspaceMembership : has
  Workspace ||--o{ Client : owns
  User ||--o{ WorkspaceMembership : staff
  User ||--o{ ClientMembership : client_user
  Client ||--o{ ClientMembership : has
  Client ||--o{ ClientService : purchases
  Client ||--o{ Project : has
  Client ||--o{ SocialAccount : has
  Client ||--o{ ContentItem : has
  Client ||--o{ Shoot : has
  Client ||--o{ AdAccount : has
  Client ||--o{ ClientLead : has
  Client ||--o{ FileAsset : has
  Client ||--o{ Invoice : billed
  ContentItem ||--o{ ContentTarget : publishes_to
  ContentItem ||--o{ ContentVersion : versions
  Shoot ||--o{ ShootCrew : staffed_by
  AdAccount ||--o{ AdCampaign : syncs
  AdCampaign ||--o{ AdSet : has
  AdSet ||--o{ Ad : has
  Invoice ||--o{ Payment : receives
  Lead ||--o| Client : converts_to
```

Estimated size: about 70 models. Prisma migrations are written by hand where needed (partial indexes, composite FKs, optional exclusion constraints) and reviewed as SQL.

---

### 4.10 Additional tables introduced by the approved decisions (revision 2)

| Entity | Purpose |
|---|---|
| `Job`, `JobRun`, `Schedule`, `WorkerHeartbeat` | Durable queue, execution history, recurring schedules, worker liveness (section 3A). |
| `SecretReference` | Pointer to an item in the approved external vault; never a secret value (4.8). |
| `RetentionPolicy`, `LegalHold`, `DeletionRequest` | Configurable retention (periods unset until approved), holds, approved deletion workflow (15A). |
| `ExportRequest` | Audited, permission-scoped export jobs and their short-lived files (15A.3). |
| `FinanceSettings`, `TaxRate`, `NumberSequence` (extended) | Configurable numbering, tax, currency, and the accountant-approval record (13). |
| `PlatformEnablement` | Per workspace, platform, account and format: gate evidence, `verifiedAt`, and the API-publishing flag (10.2). |
| `NotificationDelivery` | Unique `(recipient, eventKey, channel)` rows that prevent duplicate notifications (3A.4). |
| `Invitation`, `PasswordResetToken`, `MfaRecoveryCode` | Account lifecycle (15B.8; also listed in 4.1). |

---

## 5. Multi-tenant architecture

**Two levels, deliberately.**
1. **Workspace** = the agency (the SaaS tenant). Webly Tech is workspace #1. Day one has exactly one workspace; the column exists everywhere so a second agency is a data question, not a rewrite.
2. **Client** = a customer organisation inside a workspace. Client users can only ever see their own client.

**Defence in depth: five layers that must work together.** **No single layer, and specifically not a Prisma client extension, is the tenant security boundary.** Prisma extensions intercept model operations; they do not reliably cover raw SQL, nested relation writes, every aggregate form, or a transaction client unless each is explicitly handled, and a bug or an unwrapped client silently removes the protection. Each layer below is designed to catch what the others cannot, and the isolation tests (layer 4) are what prove the combination holds.

| Layer | Mechanism | What it catches | What it does **not** catch |
|---|---|---|---|
| 1. Data model | `workspaceId` on every row; **composite foreign keys** `(workspaceId, clientId)` make a cross-tenant *link* a database error, including links created through nested writes or relation connects. | A row attached to another tenant's parent, from any code path, even raw SQL. | A query that reads or updates another tenant's rows by id, or forgets its filter. |
| 2. Repositories with a tripwire | Modules never receive raw Prisma delegates. They call **repository functions in `modules/core`** whose queries contain **explicit tenant predicates** built by one helper (`tenantWhere(ctx)`), including compound `where` on writes (`{ id, workspaceId, clientId }`) and a row-count check on `updateMany`/`deleteMany`. A Prisma extension runs as a **tripwire that asserts and throws** when an operation arrives without the expected tenant predicates (it does **not** silently inject them). Raw SQL is permitted only in a short, reviewed allow-list of files, always through a helper that requires `ctx`, each covered by isolation tests; a lint rule forbids `$queryRaw`, `$executeRaw` and unscoped delegates elsewhere. | Forgotten filters, accidental unscoped queries, cross-tenant ids passed to writes. | Anything that bypasses the repositories (hence layers 3 to 5). |
| 3. Authorization engine | `authorize(ctx, capability, resource)` at every page, Server Action, route, export, download, job and webhook; resources are loaded through the repositories, and **uniform 404** hides foreign ids. | Missing capability, wrong role or preset, client outside scope, deactivated service, direct Server Action calls. | A repository bug that returns another tenant's row (hence layers 1, 2, 4, 5). |
| 4. Isolation tests | The catalogue in **15B.9**, build-blocking, including a **mutation canary** that proves the suite fails when scoping is removed. | Regressions in any layer, new code paths, new models without scoping. | Paths nobody tested (the catalogue is generated from the schema and route registries to keep coverage honest). |
| 5. PostgreSQL row-level security | Policies keyed to `current_setting('app.workspace_id')`, set with `SET LOCAL` inside the request transaction (Phase 10; see note). | The final database-level backstop for reads and writes, even for raw SQL or a missed repository. | Misconfigured pooling that fails to set the variable (tested). |

*Terminology:* wherever this document says `scoped(ctx)` or "the tenant repositories" it means **layer 2** above (explicit tenant predicates built by `tenantWhere(ctx)`, compound `where` and row-count checks on writes, and the asserting tripwire). It never means "a Prisma client that fixes up queries so they are safe".

*Note on RLS timing:* RLS interacts with connection pooling (transaction-mode pooled connections need the setting applied per transaction) and with PGlite behaviour in tests, so it is scheduled for Phase 10 after the model stabilises. To de-risk it, **a short spike on two or three tables is done in Phase 1** to confirm feasibility with the chosen database and pooling mode (decision U5). Until layer 5 ships, layers 1 to 4 and their tests carry the full load, which is why the test catalogue is strict.

**Surfaces that must be tenant-checked, each with a named test:**
- Queries, Server Actions, route handlers → via the tenant repositories (layer 2) and `authorize()` (layer 3).
- Exports and reports → built from scoped queries only; CSV/PDF endpoints re-check the capability.
- File downloads → authenticated route resolves `FileAsset` through the tenant repositories (section 5, layer 2), checks capability and visibility, writes `FileAccessLog`, then issues a short-lived signed URL. No permanent or guessable URLs, and storage keys are never returned to browsers.
- Background jobs → every `Job` stores `workspaceId` (and `clientId`); the runner builds the context from the job, never from ambient state.
- Webhooks → resolve the tenant from the verified external identifier (page id, ad account) through `IntegrationConnection`; an unknown id is dropped and logged, never defaulted to a tenant.
- Notifications → recipients are resolved inside the tenant; a notification never embeds data the recipient cannot read.
- **Caching:** tenant data is never placed under `"use cache"` with a global tag. Any cached tenant data keys on `workspaceId`/`clientId`, or is simply not cached.

**Isolation test strategy:** a generated test matrix runs every repository function and every route as actor A and actor B (different clients, different workspaces) and asserts zero cross-reads and zero cross-writes; see 15B.9.

---

## 6. Roles and permission architecture

### 6.1 Model

- **Capabilities** are strings `domain:action`, for example `enquiries:read`, `projects:update`, `content:approve`, `shoots:schedule`, `files:download`, `clientleads:update_status`, `clientleads:export`, `finance:invoice:view`, `integrations:connect`, `secretrefs:read`, `jobs:manage`, `exports:enquiries`, `exports:clientleads`, `exports:finance`, `exports:files`, `exports:reports`, `exports:audit`, `data:erase_request`, `data:erase_approve`, `finance:tax:approve`.
- **Decision** = (role defaults for the membership) ∪ (client preset or custom set) ∪ (explicit GRANT overrides) − (explicit DENY overrides), then a **scope check**:
  - Staff: `clientScope = ALL` or `ASSIGNED` (only clients they are assigned to; Account Managers, designers and developers typically `ASSIGNED`).
  - Client users: hard-limited to their own `clientId`, and only to modules the client has **purchased and active** (`ClientService`).
  - DENY always wins. A missing capability is a denial.
- A single entry point, `authorize(ctx, capability, resource?)`, is used by **every** page, Server Action, route handler, job and webhook. The existing `requireUser` and `assertUser` become thin wrappers so current call sites migrate without behavior change.
- A **route registry test** enumerates every Server Action and route handler and fails the build if one does not call `authorize`.

### 6.2 Roles (system-seeded, defaults editable by Super Admin)

| Role | Default intent |
|---|---|
| Super Admin | Platform owner: workspaces, billing of the SaaS itself (future), everything. At least one (a second is recommended, U6). **TOTP MFA is mandatory from the start of Phase 1.** |
| Agency Admin | Everything in the workspace, including users, permissions, exports, deletions, finance, integrations. |
| Account Manager | Assigned clients across all modules; client comms, approvals, quotations; no user admin. |
| Project Manager | Engineering projects, tasks, milestones, deployments, bugs; assigned clients. |
| Developer | Assigned projects and tasks, bugs, environments; no finance, no client contact data beyond the project. |
| Content Manager | Content calendar, approvals, shoots, publishing, social accounts. |
| Photographer / Videographer | Assigned shoots, shot lists, uploads. |
| Editor / Designer | Assigned content items, versions, files. |
| Performance Marketer | Ad accounts, campaigns, insights, client leads. |
| Sales Executive | Enquiries, opportunities, quotations; client leads only if assigned. |
| Finance Staff | Quotations, invoices, payments, finance reports; read-only on clients. |
| Client Admin | The client's own users and permitted settings, plus whatever the preset allows. |
| Client Member | Per preset or custom set. |
| Legacy Member | Migration role (15B.2): exactly the five capabilities today's MEMBER has, via their aliases; every new capability denied. It is **not** the Sales Executive role. |

### 6.3 Client presets (configurable by Webly administrators)

| Preset | Capabilities (summary) |
|---|---|
| View Only | View projects, calendar, shoots, campaigns, reports, files, invoices. |
| Lead Management | View, create, edit, update status, assign, add notes on **ClientLeads**; no export unless granted. |
| Content Approver | View calendar and shoots; approve or request changes on content and shoots; download files. |
| Full Authorized Access | Everything the client's purchased services expose, including lead export and invoice view. |
| Custom Permissions | Any combination of the 14 client capabilities in the brief (view/create/edit/update-status/assign/note/export leads, view campaigns, view reports, approve content, review shoots, download files, view invoices, manage permitted settings). |

Client-side integration capabilities (`integrations:connect`, `integrations:view`, `integrations:disconnect`) are **not** part of View Only, Lead Management or Content Approver; Full Authorized Access includes them for the Client Admin; Custom Permissions can grant them (section 11.4). Presets are data (rows), so changing one is an admin action, audited, and takes effect on the next request (permissions are evaluated per request, not baked into tokens).

### 6.4 Migration of the current users

Existing `ADMIN` becomes `Agency Admin`; existing `MEMBER` becomes the seeded **`Legacy Member`** role, which holds exactly today's five MEMBER capabilities (`leads:read`, `leads:write`, `tasks:write`, `proposals:write`, `portfolio:write`, through their aliases) and **denies every new capability**, so nobody gains or loses access on the day of migration. This is the same mapping as 15B.2. Administrators may later move people to any of the roles above deliberately, and the old `Role` column stays until all code reads memberships.

---

## 7. Digital Engineering workflows

- **Pipeline:** `Discovery, Requirements, UI/UX, Development, Internal Testing, Client Review, Revisions, Deployment, Maintenance`. Defined as a transition table (allowed next stages, who may move, required checks). `Revisions` may loop back to `Development` or `Client Review`. Every move writes `StatusHistory` and an `ActivityEvent`.
- **Onboarding:** a won opportunity (or accepted quotation) creates a `Project` via a guided flow (brief, requirements, scope, technical needs, budget, timeline, PM), generating milestones from a template.
- **Tasks:** shared `Task` with subtasks, dependencies (a blocked task cannot start), assignees, priority, progress and recurrence (maintenance chores). Overdue detection runs in the job runner.
- **Design and approval:** `DesignPreview` versions with link or file; the client approves or requests revision through the generic `ApprovalRequest`; the history is immutable.
- **QA and bugs:** reporter, severity, priority, assignee, status, repro steps, environment, fix and verification results, resolution history. Client-visible vs internal bugs are an explicit flag.
- **Deployment and handover:** per-environment status, checklist, launch approval (requires client approval + internal sign-off), handover documents as files/links, maintenance plan with renewal reminders and support tickets.
- **Credentials:** per section 4.8, the CRM stores only **references** to an approved external password manager or vault, never credential values, and blocks secret-looking text in ordinary fields, notes, files and logs.

---

## 8. Content Studio workflows

**Production workflow** (stage machine on `ContentItem`):
`Idea → Concept Approval → Shoot Scheduled → Shoot Completed → Raw Footage Uploaded → Editing → Internal Review → Client Approval → Scheduled → Published → Performance Review`.
Items that need no shoot (graphics, text posts) skip the shoot stages by type rule. Approvals use `ApprovalRequest`; rejection returns to Editing or Concept with the client's comment attached and visible in the timeline.

**Editing and design management:** assignment of editing tasks, versioned uploads (raw, edit, final, thumbnail), revision counter, internal quality-check checklist before Client Approval, final exports stored in the FINAL folder.

**Analytics:** per target snapshots of views, reach, engagement, likes, comments, shares, saves; publishing consistency (planned vs published); top content; monthly report. Each metric is **nullable with an availability flag**: "platform does not provide this" is shown as "n/a", never as 0.

---

## 9. Shoot calendar and production scheduling

- **Entities:** `Shoot`, `ShootCrew`, `ShootParticipant`, `EquipmentItem` + `ShootEquipment`, `ShotListItem`, `ShootChecklistItem`, `ShootRescheduleEvent` (section 4.4).
- **Views:** month, week, day (daily production schedule), and a **team-availability** view (people and equipment as rows). Built as responsive components: calendar grid on tablet/desktop, **agenda list on phones** (a shrunken grid is not acceptable).
- **Conflict detection:** a booking (person or equipment) conflicts when time ranges overlap. Checked **inside a transaction with an advisory lock on the resource** so concurrent bookings cannot both succeed, and surfaced as a warning with override permission for Content Manager and above. An optional PostgreSQL exclusion constraint (`btree_gist`) can be added for production as a backstop; whether PGlite supports it must be **VERIFIED** before relying on it in tests, otherwise it stays application-level.
- **Rescheduling:** any change to date, time or location writes `ShootRescheduleEvent`, notifies crew and, if client-visible, the client contact, and re-runs conflict checks.
- **Reminders:** worker jobs (section 3A) create notifications and emails at configurable offsets (for example 24 h and 2 h before). Idempotent per (shoot, recipient, offset).
- **Client view:** the portal shows the client's shoots (title, date, location, client instructions, status) and lets permitted users review or comment; internal notes and crew-only data are never serialised to the portal.
- **Optional:** an iCalendar (ICS) feed per staff member with an unguessable revocable token.

---

## 10. Social publishing: priority, capabilities and limitations

**Approved order:** (1) **Instagram**, (2) **Facebook Pages**, (3) **YouTube**, (4) other platforms later. **Manual publishing remains available for every platform and every format, always.** API publishing is a capability that is *earned per platform, per account and per format* by passing the enablement gate below; it is never assumed.

### 10.1 Platform notes (all **VERIFY** against current official documentation before the matching sub-phase; this is my knowledge and may be stale)

| Platform | Likely API path | Conditions and limits to verify |
|---|---|---|
| **1. Instagram** | Instagram Graph API content publishing | Professional (Business/Creator) accounts only, not personal accounts; connection through Meta login; a publishing permission (for example `instagram_content_publish`) normally needs **App Review / Advanced Access** for accounts you do not own; formats (feed image, carousel, Reel, Story) have different support, aspect-ratio, duration and size rules; per-account daily publishing limit; the API publishes **immediately**, so **scheduling is done by our worker**; media must be fetchable from a URL during creation (a short-lived signed URL from private storage). Insights availability and metric names change over time. |
| **2. Facebook Pages** | Pages API | Page permission (for example `pages_manage_posts`) with App Review for non-owned Pages; native scheduled posting exists with minimum and maximum lead times; photo/video/Reel support and limits differ. |
| **3. YouTube** | YouTube Data API v3 `videos.insert` | Google OAuth; **daily quota units** with an expensive upload call; videos uploaded through an **unaudited API project may be restricted to private** until the project passes Google's compliance audit; scheduled release via privacy + publish-at fields. |
| **Later** | LinkedIn, TikTok, X, others | Typically need partner approval or an audit and have format limits. **Manual only** until separately approved. |

### 10.2 Platform enablement gate (all must be true, per platform → per account → per format)

1. **Docs reviewed:** the official documentation was read, the date and version recorded in `docs/integrations/<platform>.md` (what we rely on, limits, error codes).
2. **Access granted:** the app has the required permission and access level (App Review completed where required), recorded with evidence.
3. **Account eligible:** the connected account type is supported (for example a professional Instagram account linked as required).
4. **Capability probe at connect time:** an API call verifies the account and permissions; the result is stored in `SocialAccount.capabilities` with `verifiedAt`, per format (feed, Reel, carousel, Story, video).
5. **Per-item format check before queueing:** media type, aspect ratio, duration, file size, caption length and hashtag limits are validated against the recorded capability; failures explain exactly why and offer manual publishing.
6. **End-to-end test:** a successful publish on a designated **test account**, with evidence recorded, for that platform and format, before the flag can be turned on.
7. **Feature flag, default OFF**, per platform per workspace, switched on only by an authorised admin after steps 1-6.
8. **Continuous re-verification:** a worker job re-probes on a schedule and on any token or permission change. Any failure **automatically demotes the account or format to MANUAL**, notifies the owner, and never silently drops scheduled items (they move to the manual queue).

### 10.3 Publishing design (provider-agnostic)

- `ContentTarget` per platform with a `mode` of `API` or `MANUAL`. `API` is allowed only when the gate passes for that account and format; otherwise it is `MANUAL`. A user can always switch a target to `MANUAL`.
- The worker (section 3A) picks due targets each minute using the idempotency and reconcile rules in 3A.4, records `PUBLISHING` before any API call, and re-checks capability and permission **immediately before** publishing.
- Failure handling: expired token → connection `NEEDS_REAUTH`, alert, items move to the manual queue; rate limit → backoff; policy rejection or unsupported media → `FAILED` with the platform's reason; unknown outcome → `NEEDS_REVIEW` (never guess). A **publishing queue** UI offers retry, convert-to-manual and failure logs.
- **Manual workflow:** a checklist (download final file, copy caption and hashtags, post, paste the URL, confirm the time) recording `publishedAt`, `url` and who did it. It counts for reporting like any post and is labelled "manual".
- Scheduled time is stored with an IANA zone (section 3A.3) and shown in the client's and the team's zones.
- The UI never says "will publish automatically" unless the target is `API` mode with a currently verified capability.

---

## 11. Growth Lab and Meta integration

**Connection methods: both approved, supported per client (and per asset).** A client may use the agency-managed method, the client-authorized method, or a mix (for example, ads managed by the agency and an Instagram account authorized by the client). The two methods differ in who authorizes, who owns the token, what permissions exist, and how revocation and reconnection work. These differences are explicit in the model and the UI.

### 11.1 Comparison

| | **Agency-managed** | **Client-authorized (through the portal)** |
|---|---|---|
| **Who authorizes** | The client grants Webly **partner access** to their assets inside Meta's own business tools (the client acts in Meta, not in our app). Webly staff then verify and link the assets in the CRM. | An authorised **portal user** of the client (Client Admin, or a user holding `integrations:connect`) runs **OAuth** from the portal and picks the assets on Meta's consent screen. |
| **Who can start it** | Staff with `integrations:connect` for that client. | The client's authorised portal user. **Staff cannot complete client authorization on a client's behalf**; an agency can only send the client a prompt or a signed connect link, which still requires the client user to sign in to the portal and approve. |
| **Credential and owner** | A credential **held by Webly** (a Meta system-user token is the intended mechanism; a staff member's personal login token is **not** used, so a staff departure cannot break connections). Stored at **workspace level** (`IntegrationCredential`, owner = AGENCY), encrypted; many clients' assets can hang off it. **VERIFY** the system-user mechanism and its limits against current Meta documentation. | A token issued to **the client's authorizing Meta user**, stored encrypted on **that client's** connection (`tokenOwner = CLIENT`, with the authorizing portal user id, Meta user id and date). It is never shared with another client and never shown to anyone. |
| **Permissions** | Whatever access the client's partner grant gives Webly on each asset (we ask for the least level that supports reporting and lead retrieval) plus the permissions our Meta app has been approved for. | The scopes the client accepts on the consent screen. We **record granted and declined scopes**; a declined scope degrades the feature (for example no lead retrieval) and shows why, rather than failing the whole connection. |
| **What the client sees** | Read-only status: "Managed by Webly Tech", linked assets, last sync. No token controls. | Status, authorizer (name and date), linked assets, **Disconnect**, **Reconnect**. No token values. |
| **Blast radius if the credential leaks** | **Larger** (one credential spans clients). Mitigations: encryption, least privilege, per-client or per-group system users where Meta's limits allow (**VERIFY**), rotation procedure, alerting on unusual API activity, audited access. | Limited to that client. |
| **Revocation** | The client removes Webly's partner access in Meta, or Webly disconnects. | The client revokes the app in Meta, clicks Disconnect in the portal, or the authorizing user's access ends. |
| **Reconnection** | Client re-shares the asset in Meta; an agency user clicks **Re-verify**; no portal action by the client. | Client user clicks **Reconnect** and repeats OAuth; the portal shows who must do it. If the original authorizer has left the client, another permitted user authorizes (history kept). |

### 11.2 Authorization flows

**Agency-managed**
1. Staff create the connection record for the client (mode AGENCY) and show the client instructions (which Webly business identifier to share which assets with, and at which access level).
2. The client shares the assets in Meta.
3. Staff press **Verify**: the worker uses the agency credential to list the assets visible for that client's grant. Only assets actually returned can be linked; the staff member selects which to link to this client.
4. Linking is audited and notifies the client's admins. Sync begins.

**Client-authorized**
1. A permitted portal user presses **Connect Meta** (requires `integrations:connect`; step-up MFA when the client policy requires it).
2. The server creates a **single-use, short-lived `state`** bound to the portal session, user and client, and redirects to Meta's authorization page with only the scopes needed for the enabled features (PKCE if Meta supports it, **VERIFY**).
3. On callback the server validates `state` (single use, unexpired, same session, same client), exchanges the code, exchanges for a long-lived token where applicable, **encrypts** it, records granted scopes, and stores the connection against **that client** (never inferred from request parameters).
4. The user selects, in the portal, which of the assets that Meta returned for them to link. Only those links are created.
5. The agency is notified; sync begins.
- **Agency prompts:** staff may send a **signed connect link** tied to a client and a named contact; opening it requires portal sign-in as a user of that client, so a forwarded link cannot connect the wrong tenant.

### 11.3 Token lifecycle, health and notifications

- **States:** `CONNECTING`, `ACTIVE`, `NEEDS_REAUTH` (token expired or invalid), `ACCESS_REVOKED` (client withdrew access), `PERMISSION_DEGRADED` (a needed scope or role is missing), `DISCONNECTED`, `ERROR`. Per-asset link status is tracked separately, so one lost asset does not take down the rest.
- **Expiry:** the worker tracks `tokenExpiresAt` where a token expires (long-lived user tokens expire on a schedule; system-user tokens may not, **VERIFY both**) and raises a configurable early warning.
- **Failures and alerts:** a revoked or expired connection stops syncing and publishing for the affected assets, **notifies** agency staff and, for client-authorized connections, the client's authorizing user and admins, and surfaces on the system health page. Scheduled publishing for that asset moves to the manual queue (section 10).
- **Platform callbacks:** Meta's **deauthorize** and **data-deletion** callbacks (**VERIFY** the current requirements) are handled by signature-verified endpoints that mark the connection `ACCESS_REVOKED` and open a `DeletionRequest` governed by the retention policy (section 15A), not an immediate hard delete.
- **Audit:** connect, link, unlink, disconnect, reconnect, scope change, refresh failure and mode change are all audited (identifiers and scopes, **never token values**).

### 11.4 Mixing methods for one client

- Each external asset is linked through **exactly one *primary* connection**; a second connection to the same asset may exist as **standby** (for example while moving a client from one method to the other). Only the primary syncs and ingests leads; lead ingestion is also deduplicated by external lead id.
- **Switching a client between methods:** the new connection is verified first, made primary (audited), then the old one is disconnected. Historical data hangs off the asset (`AdAccount`, `MetaPage`), not off the connection, so history is preserved.
- A given external account can belong to **only one workspace** at a time (global uniqueness on provider plus external account id, 15B.3), so two agencies can never claim the same asset.
- Capabilities: `integrations:connect` (staff for agency mode, client users for client mode), `integrations:view`, and `integrations:disconnect`. Presets in 6.3 decide which client users receive them; **the Custom preset can grant them, the other presets do not by default.**
- **Meta app review scope (VERIFY):** which permissions need Advanced Access and Business Verification may differ between the two methods. This is tracked in the Phase 0 external track for both.

### 11.5 Permissions, sync, lead ingestion and conversion

**Permissions (VERIFY):** the minimum set for reporting is read-only ads access (`ads_read`) plus business/page permissions needed to list assets. Lead retrieval needs `leads_retrieval` and page webhook subscription permissions. `ads_management` is **not requested in phase one** (we read, we do not create or edit campaigns). Serving accounts you do not own generally requires **Business Verification and App Review (Advanced Access)**, which can take weeks and must be started early (the Phase 0 external track, section 18). Use a pinned Graph API version and plan for version migrations.

**Sync:**
- Job types: `meta.syncAssets` (accounts, campaigns, ad sets, ads), `meta.syncInsights` (daily facts per level), `meta.refreshToken` check, `meta.backfill`.
- Insights are requested in date windows, respect rate limits with backoff, store the account's currency and timezone, and record the attribution setting used. Re-syncing recent days is **idempotent** (upsert on entity+date+attribution). Large ranges use asynchronous reports.
- Metrics: spend, impressions, reach, clicks, leads, cost per lead. Conversion metrics only where the account actually reports them; otherwise `null` with an availability flag.
- Date-range comparison and campaign-level/client-level dashboards are computed from `AdInsightDaily`, never from live API calls at page load.

**Lead ingestion (Instant Forms):**
1. Subscribe the page to the lead event; handle the verification handshake.
2. On webhook: verify the **HMAC signature** with the app secret **before** parsing; reject otherwise; persist a `WebhookEvent` keyed by the event/lead id.
3. A job fetches the full lead from the platform (the webhook carries identifiers, not the full data), maps form fields, resolves the client from the verified page/form, and creates `ClientLead` with `externalLeadId` unique per client (**duplicate protection**) plus campaign/ad set/ad ids for attribution.
4. Failures stay in `WebhookEvent` with attempts and error, retried with backoff, visible to admins ("failed ingestion log"), and trigger a notification after N failures.
5. Platform data retention limits for leads (**VERIFY**) mean a periodic reconciliation job should re-pull recent leads to cover missed webhooks.

**Lead CRM (client leads):** pipeline `New → Contacted → Interested → Follow-up → Qualified → Converted / Lost` with all fields from the brief, assignment, next follow-up, conversion value and lost reason. Client users act on leads only through the client capabilities in section 6.3.

**Conversion tracking:** `SalesOutcome` holds manually entered qualified/converted dates and revenue. Cost per qualified lead and acquisition cost are computed only when both spend and outcomes exist for the period, and labelled with their basis. **Imported platform attribution and manual outcomes are shown separately and never merged.**

**Other platforms:** `AdPlatform` is an enum and the integration layer is an interface (`connect`, `listAccounts`, `syncStructure`, `syncInsights`, `health`), so Google Ads is a new provider implementation with its own connection, permissions and metric mapping. Metrics are never summed across platforms without an explicit, labelled "all platforms" view.

---

## 12. File storage architecture

- **Two buckets (or two prefixes with separate policies):** `public-media` (existing portfolio assets) and `private-files` (all client files). Private objects have **no public ACL**.
- **Upload flow:** the browser requests an upload intent (`POST /api/files/intent`) with name, size, claimed type, and target folder; the server authorises (`files:upload`, client scope), validates against a per-kind allow-list and limits, creates a `FileAsset` in `UPLOADING`, and returns a presigned **PUT** (single) or **multipart** URLs (large raw footage, with resumable parts). The browser uploads directly to storage.
- **Completion:** the browser calls `complete`; the server `HEAD`s the object to confirm size, **sniffs the real type by magic bytes** (the client-claimed `Content-Type` is never trusted), computes or records a checksum, and flips the record to `READY`. Mismatches are `QUARANTINED` and deleted by a job. Optional malware scanning hook (provider choice is a decision, section 19).
- **Download flow:** an authenticated route loads the asset **through the tenant repositories (section 5, layer 2)**, checks capability and `visibility`, writes `FileAccessLog`, and redirects to a **short-lived signed GET URL** (minutes). Responses use `Content-Disposition` and `X-Content-Type-Options: nosniff`. Storage keys and bucket URLs are never serialised to the browser or to other clients.
- **Organisation:** typed folders (client, project, shoot, raw footage, edited, final, campaign creative, documents, reports) created automatically with the entity; files link to the entity they belong to.
- **External links:** `ExternalLink` accepts only allow-listed hosts (for example `drive.google.com`), shows a "external link" badge, and is never fetched server-side.
- **Limits:** per-kind max size and per-client quota; video and RAW formats have their own limits; extension and MIME allow-lists; filenames sanitised; keys are random (`workspace/client/uuid`), not user-supplied.
- **Existing CSP:** `connect-src` already allows the configured storage host; the private download host and `media-src` for in-app video preview need explicit review when this phase starts.
- **Mobile:** `<input type="file" accept capture>` for camera uploads, resumable multipart, retry on flaky networks, progress UI.
- **Lifecycle:** soft delete, a purge job after the retention period, bucket versioning for recovery, and egress/cost monitoring (video is the expensive part).

---

## 13. Basic finance module

**Scope:** quotations, invoices and manual payment tracking. **No payment gateway, no card processing, no full accounting or ledger.**

### 13.1 Everything that varies is configuration, not code

Nothing below is hard-coded: **no tax rates, no statutory requirements, no numbering rules, no default currency assumption beyond a workspace setting.**

| Configurable item | How |
|---|---|
| **Invoice (and quotation) numbering** | `NumberSequence` per workspace and document type with an editable **format template** (prefix, separator, year token, zero-padded counter, suffix), a **reset rule** (never, yearly, or a configurable financial-year start month) and a starting value. The settings screen shows a live preview. Numbers are allocated **when a document is issued, not when it is drafted**, inside a transaction, so issued numbers are unique and gap-free; voided numbers stay recorded. Whether your rules require something additional (for example a mandated format or series) is an **accountant decision**. |
| **Tax** | `TaxRate` rows created by an admin (name, percentage, applies-to, active); **the system ships with none**. Per-line tax rate; mode exclusive or inclusive; free-form labelled tax identifiers on the workspace and on clients (for example "Tax ID" with a label you choose); configurable document wording. Multiple taxes per line are supported by naming rates (the system does not know what any rate means legally). |
| **Currency** | Workspace default plus per-document currency; configurable decimals and rounding rule; amounts stored as integer minor units. Reports show **per-currency totals**; the system performs **no currency conversion** unless you later add explicit rates. |
| **Due dates** | Payment terms in days (default per client, override per invoice); due date is end of day in the workspace timezone. |
| **Payment status** | `DRAFT, ISSUED, PARTIALLY_PAID, PAID, OVERDUE, VOID`. `PAID`, `PARTIALLY_PAID` and `OVERDUE` are **derived** from payments and the due date by the worker (section 3A), never typed in. |
| **Partial payments** | Any number of `Payment` rows per invoice (amount, date, method, reference, recorded by); outstanding = total minus payments; overpayment is rejected unless an admin records it explicitly as a credit. |

### 13.2 Tax configuration approval gate (accountant)

- `FinanceSettings.taxConfigStatus`: `DRAFT → SUBMITTED → APPROVED`. **Approval records the accountant's name, date and a reference or document link**, entered by an Agency Admin holding `finance:tax:approve`. It is an *attestation record*, not a legal validation by the software.
- Until `APPROVED` **in the production environment**:
  - invoices can be drafted and previewed but **cannot be issued**, and PDFs carry a "DRAFT: tax configuration not approved" marker;
  - the issue button is disabled with the reason shown.
- **Any change** to tax rates, tax identifiers, numbering rules or document wording after approval **resets the status to `DRAFT`** and requires re-approval. Issued invoices keep a snapshot of the settings they were issued under.
- Non-production environments may issue test invoices, visibly watermarked "TEST".
- **This requires accountant approval before production invoicing** (section 19, U3). I will not decide what your invoices legally require.

### 13.3 Documents

- **Quotations:** line items (service, description, quantity, unit price), discounts only with `finance:discount`, validity date, status (`DRAFT, SENT, ACCEPTED, DECLINED, EXPIRED`), client approval through the portal using the generic approval flow, PDF. Accepting can pre-create a project and an invoice draft.
- **Invoices:** client, dates, lines, tax, totals, status. **Issued invoices are immutable**; a correction is a void plus a new invoice (a credit-note workflow is out of scope until your accountant says it is needed).
- **PDFs:** generated server-side with a React-based renderer (no headless browser on serverless), stored as a `FileAsset` in the client's documents folder, branded from workspace settings.
- **Permissions:** Finance Staff and Agency Admin manage; Account Managers can draft quotations; client users see only their own documents and only with `finance:invoice:view`. Finance exports follow section 15A.

---

## 14. Client portal architecture

- **Separate surface** at `/portal` with its own layout, navigation and login (`/portal/login`). The same `User` identity table; the **session audience is CLIENT**. A client session cannot be used on `/crm`, and a staff session cannot silently act as a client (support "view as client" is a separate, audited, read-only impersonation with a visible banner; it is optional and off by default).
- **One login across services:** a client user has one account and one workspace; the services shown come from `ClientService` entitlements. A client buying only website development sees Overview, My Projects, Approvals, Files, Quotations and Invoices, Support, Account Settings, and **no** campaigns, leads, content calendar or shoot schedule until those services are activated.
- **Navigation (entitlement-gated):** Overview, My Projects, Content Calendar, Shoot Schedule, My Campaigns, My Leads, Approvals, Files and Deliverables, Reports, Quotations and Invoices, Support, Account Settings.
- **Onboarding of client users:** Client Admin or an agency admin sends an **invitation** (single-use hashed token, expiry), the user sets a password (policy reused), and enrols in MFA according to the client's MFA policy (configurable; the default is finalised before real client invitations, U13). Password reset uses the same token pattern.
- **Data exposure rules:** portal queries use dedicated read models/serializers that whitelist fields. Internal comments, internal notes, crew-only data, cost data, other clients' data and secrets are structurally absent from portal serializers (not filtered at render).
- **Approvals:** one unified inbox over `ApprovalRequest` (content, designs, shoots, quotations, launches); approving on mobile is a primary flow.
- **Notifications:** in-app bell and email; preferences per event.
- **Mobile-first components:** bottom navigation on phones, card lists instead of wide tables, large touch targets.

---

## 15. Security and testing strategy

### 15.1 Security controls

| Control | Plan |
|---|---|
| Tenant isolation | Five layers working together (section 5): composite FKs, repositories with a tripwire (a Prisma extension is **not** the boundary), the authorization engine, the isolation test catalogue T1-T12 (15B.9) and, later, row-level security. |
| Server-side authorization | `authorize()` everywhere; UI hiding is never the control. |
| Sessions and accounts | Existing DB sessions kept; add audience, rotation on privilege change, **TOTP MFA mandatory for Super Admin from the start of Phase 1 and for Agency Admin before internal go-live (1.7); client-user MFA configurable with the policy finalised before real client invitations (1.8)**, password reset, invitation tokens, login rate limiting (shared limiter), lockout. |
| Third-party tokens | **Envelope encryption (AES-256-GCM)** with a versioned key ring from environment/KMS; token columns store ciphertext + key id; decrypted only inside integration code, never logged, never returned. Key rotation procedure documented and tested. |
| Input validation | zod on every action and route (existing pattern); size limits; upload validation (section 12). |
| Rate limiting | Existing shared limiter extended to portal login, invites, webhooks, file intents, exports. |
| Webhooks | Signature verification before parsing, replay protection via unique event id, idempotent processing, dead-letter visibility. |
| Idempotency | Job keys, publish keys, webhook ids, email keys (already present). |
| Audit | Every create/update/delete/export/permission change/connection change/file download/secret reveal; actor, tenant, request id; append-only. |
| CSP and headers | Reviewed per phase (OAuth redirects, storage hosts, media preview). Meta/Google scripts are **not** loaded into the app; integrations are server-side only. |
| Privacy | Client leads are personal data of third parties; define purpose, retention and a processing agreement with clients; follow applicable law (India's DPDP Act is relevant to Indian users, **confirm with a lawyer**). Export and deletion workflows per client. |
| Backup and recovery | Managed PostgreSQL with automated backups + point-in-time recovery; object-storage versioning; **documented restore drill** (restore to a scratch database and run the integrity tests) before go-live and then regularly; targets proposed: RPO ≤ 1 h, RTO ≤ 4 h (to confirm with you). Encryption key backup is part of recovery. |
| Retention, exports and deletion | Configurable policies with **no invented periods**, legal hold, approved deletion workflow, role- and client-restricted audited exports: section 15A. |

### 15.2 Testing strategy

1. **Unit:** permission engine (decision table with hundreds of cases), state machines, money and numbering, capability detection, token encryption, signature verification.
2. **Integration (PGlite, real migrations):** every repository function under `scoped(ctx)`.
3. **Tenant isolation catalogue T1-T12 (build-blocking, section 15B.9):** nested writes and relation connections, upsert / updateMany / deleteMany, groupBy / counts / aggregates, transactions and raw SQL, cache isolation, direct Server Action invocation, worker and webhook tenant context, exports and serialisers, authorization decision tables, schema guards, a mutation canary and concurrency cases.
4. **Route and action registry test:** fails if any handler lacks `authorize`.
5. **Integration mocks:** a local mock Meta/Google server with fixture payloads, including signature failures, duplicates, token expiry, rate-limit and malformed data; publishing and sync jobs are tested against it. **Nothing is claimed to work against the real platform until a test account run is recorded.**
6. **Browser E2E (Playwright, committed to the repo and run in CI):** staff and portal flows at 1440 and 390 widths; approvals, shoot scheduling, uploads, lead handling.
7. **Accessibility and mobile checks:** keyboard, focus, tap-target size (≥ 44 px for primary controls), no horizontal page overflow.
8. **Security tests:** authz fuzzing on IDs, upload abuse, webhook replay, cross-tenant file URLs.
9. **Migration tests:** run each migration on a copy of realistic data and assert row counts, backfill correctness and rollback of the *application* (migrations are forward-only).
10. **Load tests:** insights sync volume, calendar queries, large lead lists.
11. `npm run check` stays the gate; E2E and isolation suites join it as they land.

---

## 15A. Data retention, exports and deletion

**Principle:** retention periods are **legal and business decisions that belong to you and your legal adviser or accountant. This plan does not invent any.** The system provides the *mechanism*; every period ships **unset**, and no automated deletion runs for a data class until an authorised person records an approved policy for it.

### 15A.1 Retention policies (configurable)

- **`RetentionPolicy`** per workspace and **data class**: `retentionPeriod` (**null until approved**), `basis` (LEGAL, CONTRACT, OPERATIONAL, NONE_DECIDED), `actionAfterPeriod` (ANONYMISE, ARCHIVE, DELETE), `legalReference` (free text: the law, contract or adviser's note relied on), `status` (DRAFT, ACTIVE), `approvedBy`, `approvedAt`, `requiresSecondApprover`.
- **Data classes** the policy covers: enquiries, client leads, client contacts and accounts, project and task records, comments and activity, files (by folder type), social content and metrics, shoot records, ad insights, quotations, **invoices and payments**, audit logs, email and job logs, sessions, exported files, backups.
- **Default behaviour with no approved policy: keep everything.** A retention sweep job (worker) only acts on `ACTIVE` policies, runs in **dry-run mode first** (producing a report of what *would* be affected, reviewed by an admin), and writes every action to the audit log.
- **Legal hold:** a client, contact or record can be placed on hold (reason, who, when). A hold blocks anonymisation, deletion and export-then-delete until an authorised person lifts it.
- **Financial records** (quotations, invoices, payments) are expected to carry statutory retention duties. The system therefore **never hard-deletes issued financial documents**; only your accountant can say how long they must be kept. Section 19, U3 and U4.

### 15A.2 Deletion and erasure workflow

- **`DeletionRequest`** (subject: client, contact, client lead, enquiry, file, user; type: ERASURE_REQUEST, OFFBOARDING, CORRECTION; reason; requester).
- Flow: `REQUESTED → IN_REVIEW → APPROVED → EXECUTING → COMPLETED | PARTIAL | REJECTED`.
  1. **Impact check** (automatic): lists everything the request touches and **what blocks it** (active retention period, legal hold, unpaid or retained invoices, open disputes, content still published).
  2. **Approval** needs capability `data:erase_approve` (default: Agency Admin only; client-erasure also needs a second approver, configurable). The requester cannot approve their own request.
  3. **Execution** (worker, audited): for data under a retention duty it **anonymises or restricts** (removes personal fields, keeps the minimum record required) instead of deleting; for other data it soft-deletes, then purges after a configurable grace period; stored files are deleted from object storage after any hold ends.
  4. **Receipt:** a completion record states what was deleted, anonymised or retained and **why**, so you can answer the data subject or client.
- **Audit entries keep identifiers, not personal details** (the existing `deleteLead` already follows this pattern).
- **Backups:** deleted data remains in backups until they rotate. This must be stated to clients and handled in your policy (section 19, U4); restored backups must re-apply completed deletion requests (a replay step in the restore runbook).
- **Existing behaviour that must change (verified in code):** `deleteLead` (ADMIN, `leads:delete`) performs a **hard delete in a transaction, and the schema uses `onDelete: Cascade` from `Lead` to `InquirySubmission`, `LeadActivity`, `FollowUpTask`, `Proposal` and `EmailLog`**, so deleting a lead also destroys its delivery log and proposal history. In the new design: retention-bound parents get `RESTRICT` (or soft delete), `deleteLead` becomes a `DeletionRequest` flow, and whether an admin may still hard-delete *test data* in non-production is a small decision (section 19, U4). Until policies are approved, deletion defaults to soft delete.

### 15A.3 Exports

- **Capabilities per data class:** `exports:enquiries`, `exports:clientleads`, `exports:finance`, `exports:files` (bulk), `exports:reports`, `exports:audit`. They are separate from read permissions: being able to *see* data does not allow *exporting* it.
- **Role and client restrictions:**
  - Staff: need the capability **and** client scope (ASSIGNED staff can export only their clients).
  - Client users: only if their preset or custom permissions include the export capability **and** a client-level switch "Allow this client to export" is on (set by an agency admin; **default off**).
  - Fields are whitelisted per audience: internal notes, costs, assignee private data and other clients' data are never in a client export.
- **Process:** small exports stream through an authorised route (as today). Large or recurring exports run as a **worker job**, write to **private storage** with an expiry, and are fetched through the authenticated, logged download route (section 12). Exported files are themselves retention-managed and deleted after their short expiry.
- **Controls:** rate limits and a daily export cap per user; **step-up authentication (recent MFA)** for exports once MFA exists (section 15B.8); CSV formula-injection neutralisation (already implemented in `csvCell`, to be kept and unit-tested for every format).
- **Audit:** every export writes `export.requested`, `export.completed` and `export.downloaded` with actor, tenant, client, data class, filters, **row count**, format and hashed IP; **never the exported content**. The current CSV export already records `lead.export` (verified); the new events are a superset.

### 15A.4 Decisions and documents that need owner or legal approval

| # | Needs approval | Owner |
|---|---|---|
| 1 | Retention period, basis and after-period action **for each data class** | Owner + legal adviser (accountant for financial records) |
| 2 | Who may request, approve and execute deletion; whether client erasure needs two approvers | Owner |
| 3 | Legal-hold procedure | Owner + legal |
| 4 | Client agreement / data-processing terms covering leads, personal data of the client's customers, subprocessors (hosting, storage, email, Meta, Google) and breach notification | Legal |
| 5 | Wording and consent basis for collecting leads through Meta forms and the website | Legal |
| 6 | Whether clients may export their data and in which formats | Owner |
| 7 | Backup retention versus erasure expectations and the restore-replay rule | Owner + legal |
| 8 | Offboarding: what the client receives, for how long data is kept after offboarding | Owner + legal |
| 9 | Whether admins may hard-delete test or erroneous data | Owner |

---

## 15B. Pre-implementation security review

This section is a **review of the current system and the proposed controls, to be approved before Phase 1 implementation starts.** Facts below were verified in the repository at commit `2c05e18`.

### 15B.1 Migrating the existing `Lead` data into the agency workspace

**Current state (verified):** `Lead` has no tenant column. Children (`InquirySubmission`, `LeadActivity`, `FollowUpTask`, `Proposal`, `EmailLog`) reference it with `onDelete: Cascade`. `Lead.reference` and `InquirySubmission.idempotencyKey` are globally unique. `storeInquiry` merges repeat inquiries by `emailNormalized` across the **whole table**. The public `/api/inquiry` route is unauthenticated.

**Plan (additive, expand → backfill → contract):**

1. **Migration A (expand):** create `Workspace`; insert the Webly Tech row with a **fixed, documented id**; add **nullable** `workspaceId` to `Lead`, `InquirySubmission`, `LeadActivity`, `FollowUpTask`, `Proposal`, `EmailLog`, `AuditLog`, `PortfolioProject/Media/Result`, `Service` and `SiteSettings`. (`User` is identity, not tenant-owned; it gets memberships. `RateLimit` stays global infrastructure.)
2. **Backfill** in batches with the fixed workspace id. **Verification script:** `count(*) WHERE workspaceId IS NULL = 0` per table; per-table row counts before and after are equal; an order-independent checksum of the ids before and after is equal.
3. **Migration B:** `SET NOT NULL`, with a **column default equal to the Webly workspace id kept during the transition** (so the *previous* application release, which does not know about `workspaceId`, can still insert rows during rollout or rollback; removed in the contract step). Add `UNIQUE (workspaceId, id)` on parents and **composite foreign keys** `(workspaceId, leadId) → Lead(workspaceId, id)` on children. Added as `NOT VALID` then `VALIDATE CONSTRAINT` to avoid long locks; the old single-column FKs are dropped only after validation.
4. **Code changes:** `storeInquiry` merge lookup becomes workspace-scoped; `/api/inquiry` resolves the workspace from a **single configured default intake workspace** (a flag on the workspace row, not from request input), because the public form must never let a visitor choose a tenant. Per-workspace intake endpoints are a future SaaS feature, not Phase 1.
5. **Contract (later release):** drop the transition default, drop `User.role` only after memberships are the sole source (15B.2).
6. **Cascade review:** keep existing cascades unchanged in Phase 1 to avoid behavior change, **but** record them as a defect against the retention design (15A.2) and change them in a dedicated, tested migration.

**Important honesty:** no production database exists yet. If Phase 1 ships before the first production database is created, production starts directly on the new schema and the "existing data" risk is limited to **local and development data**, which the rehearsal in 15B.7 still covers. If production is created first, the full rehearsal protocol is mandatory.

### 15B.2 Migrating the existing ADMIN and MEMBER permissions

**Current state (verified):** two roles, 11 permissions in `dal.ts`:

| Current permission | ADMIN | MEMBER |
|---|---|---|
| `leads:read`, `leads:write`, `tasks:write`, `proposals:write`, `portfolio:write` | yes | yes |
| `leads:delete`, `leads:export`, `portfolio:publish`, `settings:write`, `users:manage`, `audit:read` | yes | **no** |

**Plan:**

1. Each current permission gets a **1:1 alias** to a new capability (for example `leads:read` → `enquiries:read`), so call sites migrate without changing behavior.
2. Seed role **`Legacy Member`** with **exactly** the five MEMBER capabilities and role **`Agency Admin`** with exactly the ADMIN set. Existing users are mapped (`MEMBER → Legacy Member`, `ADMIN → Agency Admin`; the named owner additionally becomes `Super Admin` **only after completing TOTP enrolment, section 15B.8**). **Every new capability defaults to deny for both**, so nobody gains access on migration day.
3. **Equivalence test (build-blocking):** for every `(role, permission)` pair the old `can()` and the new `authorize()` return the same result for the aliased capability.
4. **Shadow mode:** during rollout both engines run; the **old one enforces**, the new one only logs disagreements (capability, actor, resource). Switch enforcement to the new engine only after a defined period with zero unexplained disagreements; keep a feature flag to revert instantly.
5. Preserve existing safeguards (verified present): a user cannot deactivate themselves; the last active admin cannot be deactivated or demoted; role and activation changes revoke sessions; password change revokes other sessions. These become tests.
6. **New rule:** a user may not grant capabilities they do not hold themselves, nor assign a role stronger than their own (prevents privilege escalation through user management).
7. `User.role` is read-only after backfill and dropped in the contract release.

### 15B.3 Tenant-aware background jobs and webhooks

- **Jobs:** every `Job` row has `workspaceId` (and `clientId` where relevant). The worker builds the `ActorContext` **from the job row, never from the payload or ambient state**, and re-fetches every entity through the tenant repositories (section 5, layer 2). If a payload names an entity that is not in that tenant (tampering or a bug), the job fails permanently and raises a security alert. Payloads hold ids only, never secrets or personal data.
- **Existing jobs** (`outbox`, `digest`): outbox rows gain `workspaceId` (15B.1); processing runs under the row's tenant; the digest runs per workspace.
- **Webhooks:** the **only unscoped read** (besides authentication) is a narrow `resolveTenantByExternalId(provider, externalId)` that maps a *verified* external id (Meta page id, ad account id) to `(workspaceId, clientId)` through `IntegrationConnection`. Rules:
  1. **Verify the signature before parsing** the body; reject otherwise.
  2. `UNIQUE (provider, externalAccountId)` **across all workspaces**, so two tenants can never claim the same external account (prevents one tenant receiving another's leads).
  3. An unknown or ambiguous id is **dropped, logged and alerted**, never defaulted to a tenant.
  4. Persist `WebhookEvent` with a unique external event id (replay-safe), then process in the worker under the resolved tenant.
- **Public intake** (`/api/inquiry`): default intake workspace only (15B.1).
- **Cron/health endpoints:** authenticated by secret; they enqueue or read, they do not act on tenant data directly.

### 15B.4 Database foreign-key isolation

- Every tenant-owned table carries `workspaceId`; client-owned tables also carry `clientId`.
- **Composite foreign keys** make a mismatched reference a **database error**, independent of application code. Example pattern:

```sql
ALTER TABLE "Client"  ADD CONSTRAINT client_ws_id_uq UNIQUE ("workspaceId", "id");
ALTER TABLE "Project" ADD CONSTRAINT project_client_fk
  FOREIGN KEY ("workspaceId", "clientId") REFERENCES "Client" ("workspaceId", "id");
-- A Project whose workspaceId differs from its Client's workspaceId cannot exist.
```

- For tables that reference two tenant-owned parents (for example a task assigned to a project *and* a client), **both** references are composite on the same `workspaceId`.
- **What this does and does not protect:** it prevents cross-tenant *links*. It does **not** stop a query that forgets its filter; that is the job of the tenant repositories and their tripwire (section 5, layer 2), the authorization engine, the lint rule and the isolation tests (15B.9).
- Polymorphic references (`subjectType/subjectId`) cannot carry a foreign key; they are validated in code with the tenant check and covered by tests, and are avoided for high-risk relations (files, approvals).
- **Automated schema guard:** a test parses the Prisma schema and **fails if any model lacks `workspaceId`** unless it is on a short, reviewed allow-list (`User`, `Session`, `RateLimit`, global lookup tables); and fails if a client-owned model lacks a composite FK to `Client`.
- **DB-level test:** using raw SQL (bypassing the application), assert that inserting a child with a workspace different from its parent's is rejected.
- Cascade rules follow 15A.2 (RESTRICT or soft delete for retention-bound data).

### 15B.5 Authorization inventory: every action, route, page and export

**Current entry points (verified by reading the code):**

| Kind | Entry points | Current protection | Gap for the multi-tenant design |
|---|---|---|---|
| Server Actions, auth (3) | `login`, `logout`, `changePassword` | login: zod + shared rate limit + lockout; others: session | Add audience and tenant to the session; MFA step-up for sensitive changes. |
| Server Actions, leads (11) | `updateStage`, `assignLead`, `setNextFollowUp`, `addActivity`, `updateLeadContact`, `retryEmail` (`leads:write`); `createTask`, `toggleTask` (`tasks:write`); `createProposal`, `updateProposalStatus` (`proposals:write`); `deleteLead` (`leads:delete`) | `assertUser(permission)` + zod | **No resource scoping** (any member can edit any lead by id). Add `workspaceId` scope, assignment scope, and a 404 for out-of-scope ids. `deleteLead` becomes the deletion workflow (15A.2). |
| Server Actions, portfolio (13) | 8 under `portfolio:write`, 5 under `portfolio:publish` | `assertUser` + zod | Add workspace scope; media upload authorisation re-checked per project. |
| Server Actions, settings (6) | `saveSettings`, `runOutboxNow` (`settings:write`); `createUser`, `resetUserPassword`, `setUserActive`, `setUserRole` (`users:manage`) | `assertUser`; last-admin and self-deactivation guards present | Add the no-escalation rule (15B.2), MFA step-up, invitation flow instead of showing a temporary password. |
| Route handlers (4) | `/api/inquiry` (public), `/api/cron/outbox`, `/api/cron/digest` (Bearer secret), `/crm/leads/export` (`leads:export`, audited) | Abuse gates / secret / permission | Cron routes are reduced to an authenticated manual trigger and the independent worker-health watchdog (3A.5, section 17); the worker does the work. Export joins the export framework (15A.3). |
| CRM pages (9 + login) | dashboard, leads, lead detail, tasks, proposals, portfolio (list, new, edit), settings | `requireUser(permission)` (`leads:read` on 5, `portfolio:write` on 3, `requireUser()` on 3); `crm/queries.ts` re-asserts | Every query goes through `scoped(ctx)`; pages use `authorize` with resource. |

**New-system rules:**

1. **No entry point without `authorize()`.** A **registry test** enumerates every `"use server"` export, every `route.ts` method and every page, and fails the build if one lacks an `authorize`/`requireUser` call or an explicit, reviewed `PUBLIC` marker (for example `/api/inquiry`, login, health, signed webhooks).
2. **Resource-level checks:** `authorize(ctx, capability, { clientId })` verifies the client is inside the actor's scope; the entity is then loaded **through the tenant repositories (section 5, layer 2)**, so an id from another tenant simply does not exist (**uniform 404**, never 403, to avoid confirming existence).
3. **Pages, actions, routes, exports, file downloads, jobs and webhooks use the same engine**; no surface has its own ad hoc check.
4. Portal pages use dedicated serialisers (field whitelists); internal fields are structurally absent.
5. Exports and downloads re-authorise at the moment of download, not only at creation.

### 15B.6 Cross-client access tests (build-blocking)

Two workspaces, each with two clients, each with users in several roles, seeded by a fixture. Automated cases (generated from the repository and route registries where possible):

1. **IDOR on every id parameter:** for each repository function and route taking an id, call it as an actor from another client and from another workspace; expect "not found" and zero side effects.
2. **Lists, search, filters, pagination, counts and aggregates** (dashboard totals, report sums) return only the actor's tenant.
3. **Writes:** `update`, `updateMany`, `delete`, `deleteMany`, `upsert`, nested creates and connects cannot touch or attach another tenant's rows (DB composite FK as the final backstop).
4. **Exports and CSV** contain no foreign rows; field whitelists hold for client audiences.
5. **File downloads and upload intents** reject other tenants' assets; storage keys and URLs never appear in responses.
6. **Portal serialisers:** snapshot tests assert exact field sets; internal comments and notes never appear.
7. **Comments, activity, notifications and approvals:** visibility (INTERNAL vs CLIENT) and recipients respected.
8. **Jobs and webhooks:** tampered payload referencing another tenant is rejected; unknown external ids dropped; bad signatures rejected; replay ignored.
9. **Caching:** warm every cache as tenant A, then request as tenant B; assert no leakage (`"use cache"` is never used on tenant data without a tenant key).
10. **Permission changes take effect on the next request** (revoked mid-session), deactivated users are cut off, a client's service deactivation hides its modules.
11. **Uniform responses** to avoid enumeration (404 for foreign ids; identical login failure messages).
12. **Mutation canary:** a test deliberately runs with scoping disabled and **asserts that the isolation suite fails**, proving the suite can detect a leak.
13. Raw SQL helpers refuse to run without tenant parameters.

An **external security review of tenant isolation** is required before any real client user is invited (section 18, milestone 1.8). The detailed, mandatory test catalogue (T1-T12) is in 15B.9, and the reviewer is expected to add cases of their own.

### 15B.7 Migration rehearsal and rollback strategy

**Rehearsal protocol (before every schema-changing release):**

1. Restore a copy of the target database (production backup when one exists; otherwise a copy of the current local/dev data plus synthetic volume).
2. Apply the migrations to the copy; **time them and observe locks**.
3. Run the **verification script** (null scans, row counts, id checksums, FK validation, constraint existence).
4. Run the application test suite and a **smoke script** against the migrated copy: submit an inquiry, sign in as admin and member, edit a lead, add a task, export CSV, run the outbox.
5. Run the migration a second time (must be a no-op) and run the **previous application release** against the migrated copy (must still work: expand/contract).
6. Write down the result, durations and the go/no-go.

**Rollback strategy (migrations are forward-only):**

- **Application rollback:** because every release is expand/contract compatible, redeploy the previous web and worker versions; the transition column default keeps the old code working.
- **Permission rollback:** the feature flag reverts enforcement to the old engine instantly (it is retained until the contract release).
- **Data rollback:** restore from the **point-in-time snapshot taken immediately before** the migration, used only for a failed or corrupting migration (this loses writes after the snapshot, so it is a last resort); the restore procedure is **rehearsed before relying on it**.
- **Stop-the-line criteria** are written in advance (any non-zero verification failure, any isolation test failure, lock time beyond the agreed window).
- Releases that change schema run in a low-traffic window, with the worker paused and webhooks queued (the queue is durable, so nothing is lost).
- Contract migrations (dropping old columns, removing defaults) ship **separately**, only after the new path has run cleanly.

### 15B.8 Account invitation, password reset and MFA roadmap

| Stage | Capability |
|---|---|
| **Phase 1 (core)** | **Invitations** (staff and client users): single-use token stored **hashed**, configurable lifetime, revocable and resendable, invite email through the outbox, acceptance sets the password under the existing policy (12+ characters, common-word checks), identical responses whether or not an account exists (no enumeration), shared rate limits, audited. **Password reset:** hashed single-use expiring token, revokes all sessions on success, notification email to the account. **Account management:** deactivate and reactivate, change role or preset, list and revoke sessions, change email only with verification of the new address. Separate session audiences and cookies for staff and portal (a staff cookie never works on `/portal` and vice versa). The temporary-password-shown-once flow is retired. |
| **Super Admin MFA: from the start of Phase 1 (milestone 1.1)** | **TOTP MFA (RFC 6238 authenticator apps) with hashed one-time recovery codes is built first, in milestone 1.1, and is mandatory for Super Admin.** The Super Admin role **cannot be assigned or used until the person has enrolled**: assignment requires a completed enrolment, and a Super Admin session without a recent MFA verification is limited to the enrolment and sign-in screens. The owner's migrated account becomes Super Admin only after enrolment (15B.2); until then it remains Agency Admin with unchanged capabilities. **Lockout risk:** with mandatory MFA a lost authenticator can lock the only Super Admin out. Mitigations required before enforcement: recovery codes stored offline by the owner, a **second Super Admin** (recommended; owner's decision), and a documented **break-glass procedure** with audited, out-of-band identity verification (decision U6). |
| **Agency Admin MFA: mandatory before internal go-live (milestone 1.7)** | Enrolment is available from milestone 1.1 and prompted from milestone 1.2. **Enforcement is switched on before the internal cut-over at 1.7**, and **go-live is blocked while any active Agency Admin has not enrolled.** After enforcement, an Agency Admin without MFA can sign in only to enrol. |
| **Step-up authentication (Phase 2)** | MFA re-verified within a short window for exports, user and permission management, integration connections and disconnections, deletion approvals, finance tax approval and invoice voiding. Window length is a proposed default (U6). |
| **Client-user MFA: configurable; policy finalised before real client invitations (milestone 1.8)** | The mechanism (TOTP plus recovery codes) is shared with staff. For client users it is **configurable, not forced by default**: an agency admin or Client Admin can set a per-client policy (off, optional, or required for the client's users), and individual users may enrol voluntarily. **What the default policy is, and whether any client types must be required, is decided and recorded before the first real client user is invited** (decision U13, gate 1.8). |
| **Later** | Optional MFA for all staff roles (policy), passkeys (WebAuthn), SSO/SAML or OIDC for larger clients and for a SaaS offering, device and session management UI, breached-password checking, suspicious-login alerts. |

Lifetimes (invitation, reset, session idle and absolute, step-up window) are **proposed defaults to be confirmed** (section 19, U6), not legal requirements.

---

### 15B.9 Tenant security test catalogue: how the layers are proved to work together

The tests below are **build-blocking** and run against real migrations on PostgreSQL (PGlite for speed, and a real PostgreSQL in CI for the cases flagged ★ where PGlite may differ). Fixture: **two workspaces × two clients × users in several roles**, plus a platform actor with no tenant. Every test asserts both "no data returned or changed" **and** "no side effects" (no audit entry for another tenant, no job enqueued, no notification created). Where a test names a *foreign* id, the expected result is the uniform "not found".

| ID | Area | Required cases |
|---|---|---|
| **T1** | **Nested writes and relation connections** | `create` with nested `create`, `connect`, `connectOrCreate`, `createMany`; `update` with nested `set`, `disconnect`, `connect`, `deleteMany`, `updateMany`, `upsert` pointing at **another tenant's** parent or child; many-to-many and implicit join tables; the DB **composite foreign key** must reject the link even if the application layer is bypassed (raw SQL insert test). Include a nested write that mixes an in-tenant and an out-of-tenant id. |
| **T2** | **`upsert`, `updateMany`, `deleteMany`** | Each with a `where` that matches rows in two tenants; with an empty or over-broad `where`; with a `where` on a non-unique field; with a unique-key collision across tenants (an `upsert` must not update the other tenant's row). Assert exact affected-row counts and that foreign rows are untouched. `deleteMany({})` must be refused by the tripwire. |
| **T3** | **`groupBy`, `count`, `aggregate`, `findMany` with `distinct`/pagination** | Dashboard counts, sums, averages, min/max, `groupBy` with `having`, cursor pagination across tenants, search and sort; totals must equal the tenant's own totals, and the tripwire must throw on an aggregate lacking tenant predicates. |
| **T4** | **Transactions and raw SQL** | Interactive and batch `$transaction` use the **scoped transaction client** (tripwire attached to the transaction client too); a callback that uses the unscoped client fails lint and a runtime guard; every allow-listed raw SQL function is tested as tenant A and B, with injection attempts (quotes, comments, stacked statements); the lint rule rejecting `$queryRaw`/`$executeRaw` elsewhere is itself tested; ★ rollback of a transaction that touched two tenants' ids leaves neither changed. |
| **T5** | **Cache isolation** | Warm every cache and memoisation path as tenant A, then request as tenant B and as an unauthenticated user: Next.js `"use cache"`, route and data caches, `React.cache`, any in-memory memo, CDN-cacheable responses (`Cache-Control: private, no-store` on authenticated pages and exports), tag-based invalidation keyed with tenant. A static check fails the build if `"use cache"` wraps a function that reads tenant data without a tenant argument. Assert response headers on every authenticated route. |
| **T6** | **Direct Server Action invocation** | Call each exported Server Action **directly as Next.js does** (and, in E2E, by a real POST with the `Next-Action` header against the running server), without ever rendering the UI, as: unauthenticated; wrong audience (staff action with a portal session and the reverse); a user lacking the capability; a user with the capability but a foreign client or entity id; a user whose permission was revoked or whose service was deactivated mid-session; forged `FormData` fields (foreign `clientId`, role escalation, extra fields); an expired session; and a stale action id. Expected: no effect and no foreign data in the response. The **registry test** additionally fails the build if any `"use server"` export does not call `authorize` before reading or writing data. |
| **T7** | **Worker and webhook tenant context** | Job whose payload names an entity of another tenant (tampering): job fails permanently, raises a security alert, changes nothing. Job enqueued by tenant A cannot run under tenant B's context. Handler never reads ambient tenant state. Webhook: bad signature rejected **before parsing**; replayed event ignored; unknown external id dropped and alerted; an external id registered to workspace A delivering a payload that references workspace B's lead form is rejected; the global uniqueness of `(provider, externalAccountId)` is enforced by the database; the outbox and notification jobs run under the owning tenant. Fake-clock tests for retries, leases and reaping keep the tenant context. |
| **T8** | **Exports, files and portal serialisers** | CSV and PDF exports, bulk exports, file downloads and upload intents as foreign actors; portal serialiser **snapshot tests** assert exact field sets; internal comments and notes never appear in any client response. |
| **T9** | **Authorization engine** | Decision-table tests for roles, presets, overrides, DENY precedence, staff scope ALL vs ASSIGNED, service entitlements; **equivalence test** old vs new permissions (15B.2); permission changes effective on the next request; escalation prevention in user management. |
| **T10** | **Schema and structure guards** | A test parses the Prisma schema: every tenant-owned model has `workspaceId`, every client-owned model has a composite FK to `Client`, new models fail the build unless classified; the lint rules and the route/action/page registry run in CI. |
| **T11** | **Mutation canary** | The suite is run once with the scoping layer deliberately disabled and **must fail**; this proves the tests can detect a leak. Run in CI on a schedule and on any change to the scoped data layer. |
| **T12** | **Concurrency and races** | Parallel requests from two tenants against shared resources (sequence numbers, caches, job claiming); a role downgrade racing a write; two workers claiming one job. |

**Pass criteria:** zero cross-tenant reads, writes, links, side effects or cache hits across the catalogue, in every run, before any real client user is invited and for every release afterwards. The external tenant-isolation review (milestone 1.8) receives this catalogue and its results as input and is expected to **add cases of its own**.

---

## 16. External services and environment variables

**New services:** managed PostgreSQL (pooled, PITR) · S3-compatible private object storage (+ public bucket for portfolio) · an **always-on worker host** (decision U1) with alerting and an external uptime monitor · optional error monitoring · optional malware scanning · Meta developer app (Business Verification, App Review) · Google Cloud project (YouTube Data API, OAuth consent; Google Ads developer token later) · Resend domain (already planned).

**Environment variables (names only; values are never committed):**

| Group | Variables | Used by |
|---|---|---|
| Web application (existing) | `DATABASE_URL` (pooled connection), `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET` (authenticates the manual-trigger and watchdog cron routes), `TRUST_PROXY_HOPS` | Web (`NEXT_PUBLIC_SITE_URL` also worker) |
| Email, outbox and webhook channel (existing) | `RESEND_API_KEY`, `INQUIRY_EMAIL_FROM`, `INQUIRY_EMAIL_TO`, `INQUIRY_WEBHOOK_URL`, `INQUIRY_WEBHOOK_SECRET`, `INQUIRY_CONFIRMATION_DAILY_CAP`, `INQUIRY_NOTIFICATION_DAILY_CAP`, `INQUIRY_EMAIL_MX_CHECK` | Web and worker |
| Storage | `STORAGE_*` (existing public-media settings), `STORAGE_PRIVATE_BUCKET`, `STORAGE_PRIVATE_REGION` | Web and worker |
| File limits | `FILE_SIGNED_URL_TTL_SECONDS`, `FILE_MAX_BYTES_*` | Web |
| Encryption | `APP_ENCRYPTION_KEYS` (versioned key ring), `APP_ENCRYPTION_ACTIVE_KEY_ID` | Web and worker |
| Portal and accounts | `PORTAL_BASE_URL`, `INVITE_TTL_HOURS`, `MFA_ISSUER` | `PORTAL_BASE_URL` and `INVITE_TTL_HOURS`: web and worker; `MFA_ISSUER`: web |
| Worker (3A.7) | `WORKER_DATABASE_URL`, `WORKER_ID`, `WORKER_CONCURRENCY`, `JOB_PAUSE_TYPES`, `ALERT_EMAIL_TO`, `ALERT_WEBHOOK_URL` | Worker |
| Meta | `META_APP_ID`, `META_APP_SECRET`, `META_GRAPH_VERSION`, `META_WEBHOOK_VERIFY_TOKEN`, `META_OAUTH_REDIRECT_URI`, `META_DEAUTHORIZE_URL`, `META_DATA_DELETION_URL` | `META_APP_ID`, `META_APP_SECRET`, `META_GRAPH_VERSION`: web and worker; the rest: web |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`, later `GOOGLE_ADS_DEVELOPER_TOKEN` | `GOOGLE_OAUTH_REDIRECT_URI`: web; the rest: web and worker |
| Observability (optional) | `SENTRY_DSN` | Web and worker |

Secrets are configured separately on the web host and the worker host (each needs its own copy of the ones it uses). The retired variables `JOB_RUNNER_SECRET` and `JOB_CONCURRENCY` from earlier drafts are intentionally absent (3A.7).

Existing `.env.example` and `docs/ENVIRONMENT_SETUP.md` are extended phase by phase.

---

## 17. Migration and deployment requirements

**Principles:** additive, expand → backfill → contract; **never reset or drop existing CRM data**; every migration is reviewed as SQL and rehearsed on a restored copy of production data; every phase is deployable on its own behind feature flags; the public site is unaffected.

**Phase-1 migration sketch (superseded in detail by sections 15B.1 to 15B.7):**
1. Create `Workspace` and insert Webly Tech.
2. Add nullable `workspaceId` to all existing tables; backfill with Webly's id; add NOT NULL, indexes and FKs.
3. Create memberships; backfill from `User.role`; keep `User.role` until code stops reading it.
4. Extend `Session`/`AuditLog`; backfill.
5. Switch code to the tenant repositories and `authorize()` behind a flag; run both permission paths in **shadow mode** (log disagreements, enforce the old path) until disagreements reach zero, then enforce the new one.
6. Contract (drop `User.role`) in a later release, only after verification.

**Deployment prerequisites (before real use):** production PostgreSQL with backups; migrations applied before code serves traffic (`npm run db:migrate` in the release step, as already documented); the always-on worker with heartbeat, alerting and an independent watchdog; private storage; encryption keys provisioned and backed up separately; Resend domain; monitoring and alerting for failed jobs, failed webhooks and failed publishes; a rollback procedure for the application (migrations stay forward-compatible so the previous release still runs).

**Hosting note (VERIFY):** the web application targets Vercel (confirm, decision U9). Minute-level work no longer depends on platform cron: it runs on the separately deployed worker (section 3A). The existing Vercel cron routes remain only as a manual trigger and as the independent worker-health watchdog. Function duration limits still mean long syncs run as worker jobs and uploads go directly to storage.

---

## 18. Phased implementation roadmap

Order: **foundations and the first usable internal release first; anything gated by third-party approval is built last, but its paperwork starts on day one.** Each phase ends with a demo, a green `npm run check` (plus the isolation and E2E suites as they land), updated docs, and **a stop for your review**.

| Phase | Name | Scope | Rough size |
|---|---|---|---|
| **0** | **External track (parallel, starts immediately)** | Meta Business Verification and App Review (covering **both** connection methods, section 11; which permissions each needs is a VERIFY item); Google Cloud project and YouTube audit request; managed PostgreSQL (with point-in-time recovery, staging database, session-mode connection for the worker); worker host; private object storage; Resend domain; accountant engagement (tax, numbering); legal engagement (retention, client terms); decide the approved password manager. | calendar time |
| **1** | **First usable internal release** | See 18.1. | XL |
| **2** | **Sales CRM and notifications** | Enquiry → opportunity → client conversion, opportunities and deal values, notification preferences, HTML email templates, step-up MFA, UI toolkit extensions. **Gates: U6 (step-up window), U12.** | L |
| **3** | **Files and approvals** | Private storage, file model, multipart uploads, signed downloads, access log, folders, external links, generic approval framework, portal files and approvals, secret-pattern detection on uploads. **Gates: U11.** | L |
| **4** | **Digital Engineering** | Projects, stages, milestones, design previews and approvals, bugs, environments, deployment checklist, handover, maintenance and renewals, support tickets, **credential references (4.8)**, portal views. **Gates: U2** (credential references ship disabled until a vault tool template is registered). | L |
| **5** | **Content Studio (production, manual publishing)** | Content calendar, production workflow, approvals, **shoot scheduling with conflict detection, reschedule history, reminders (worker)**, editing and versioning, **manual publishing workflow**, portal calendar and shoots. | XL |
| **6** | **Finance** | Finance settings, numbering, tax configuration **with accountant-approval gate**, quotations, invoices, payments, overdue job, PDFs, portal invoices. Production invoice issuing stays disabled until approval is recorded. **Gates: U3 (production issuing), U12 (PDF renderer).** | L |
| **7** | **Growth Lab (Meta, read-only)** | **Both Meta connection methods per client** (agency-managed and client-authorized through the portal, with the revoke and reconnect workflows of section 11), encrypted tokens, asset and insight sync, dashboards, verified lead webhooks, `ClientLead` CRM, conversion outcomes, portal campaigns and leads. Gated by Meta approvals. | XL |
| **8** | **API publishing and analytics, in the approved order** | **8a Instagram → 8b Facebook Pages → 8c YouTube**, each behind the enablement gate in 10.2 with a recorded end-to-end test on a designated test account, then analytics snapshots. Other platforms later. | L–XL |
| **9** | **Reports and dashboards** | Agency, service and client dashboards, monthly content report, advertising report, lead report, invoice summary, exports under 15A. | L |
| **10** | **Hardening and SaaS readiness** | Row-level security, load and security testing, restore drill repeated, retention sweeps enabled for policies the owner has approved, accessibility pass, workspace creation flow, billing seam (design only). | L |

Rough total for one senior developer working with AI assistance: **on the order of 9-14 months**, dominated by Phases 1, 5 and 7. **A planning estimate, to be re-baselined at the end of Phase 1.** Elapsed time can also be extended by external approvals independent of coding.

### 18.1 Phase 1: the first usable internal release

**Goal:** Webly Tech staff can run their client relationships and internal tasks in the new system, on the tenant-safe foundation, with client-portal authentication built and tested but **real client invitations switched off until the release gate passes**. Nothing in Phase 1 depends on Meta, Google, storage or finance.

**In scope (as approved):**
- **Agency workspace** (Webly Tech as workspace #1, one live workspace).
- **Client organizations**, client profiles and contacts, status (active, inactive, archived), internal notes, assigned account manager.
- **Service assignments** (`ClientService`: Digital Engineering, Content Studio, Growth Lab) that drive entitlements.
- **User invitations and account management** (15B.8), password reset, session management.
- **TOTP MFA** with recovery codes: **mandatory for Super Admin from milestone 1.1**, mandatory for Agency Admin before internal go-live (1.7), configurable for client users with the policy finalised before milestone 1.8.
- **Client memberships** and **client-portal authentication** (separate surface, audience and cookie).
- **Role-based and custom permissions**: capability engine, system roles, client presets, per-user overrides, staff client scope (ALL or ASSIGNED).
- **Tenant isolation** (workspace and client scoping, composite foreign keys, tenant repositories with a tripwire, lint rule, registry test, isolation test catalogue T1-T12).
- **Secret-pattern detection and log redaction** (4.8) on free-text fields from the first release, because tasks, comments and client notes are free text.
- **Tasks and activity history**: shared `Task` (subtasks, priority, due date, assignee, status), comments with INTERNAL or CLIENT visibility, append-only `ActivityEvent` timeline per client; assignment and overdue notifications (in-app plus email through the outbox).
- **Migration of existing data** (Leads, users, settings, portfolio) per 15B.1 and 15B.2, shadow-mode permissions.
- **Worker v0** (3A): queue, runner, job history, heartbeat, alerting, outbox processing moved onto it, overdue-task scan, invitation expiry; the Vercel cron routes kept only as a manual trigger and as the independent watchdog.
- **Portal v0** for clients: sign-in, profile and account settings, **active services**, their **client-visible tasks and activity**, and an entitlement-driven empty state for modules that do not exist yet.
- **Module registry:** each future module declares its navigation entry, capabilities and required entitlement. Phases 3-9 plug in without touching the core, which keeps the design extensible for all three divisions and a future SaaS.

**Explicitly not in Phase 1:** enquiry-to-client conversion (Phase 2), files (Phase 3), service-specific modules, finance, integrations (including the Meta connection flows of section 11, which arrive in Phase 7), **step-up MFA (Phase 2)** and MFA enforcement for roles other than Super Admin and Agency Admin. The *client-user MFA mechanism* is built in Phase 1; its **default policy is decided before milestone 1.8**.

**Milestones:**

| # | Milestone | Done when |
|---|---|---|
| 1.1 | **Foundations and MFA core** | Workspace, memberships, capability engine with aliases, repositories with the tripwire, composite FKs, lint rule, registry test, equivalence test, shadow mode. **TOTP enrolment, verification and recovery codes are built in this milestone; MFA is mandatory for Super Admin from here on** (role assignable only after enrolment; break-glass procedure and second Super Admin decided, U6). Migrations A and B rehearsed (15B.7). **Requires U5 (staging database) and U6 (break-glass and second Super Admin).** Tenant test catalogue T1-T12 scaffolded with T1, T2, T3, T4, T6, T9 and T10 passing for the models that exist; RLS feasibility spike (5). |
| 1.2 | **Account lifecycle** | Invitations, password reset, account management, separate session audiences and cookies, audit extensions. Agency Admin enrolment is prompted (available since 1.1, not yet enforced). **Requires U6 (token and session lifetimes).** |
| 1.3 | **Clients and services** | Organizations, contacts, profiles, assignments, client memberships and presets, service entitlements, staff client scope. **Requires U12 (table and form UI libraries).** |
| 1.4 | **Tasks and activity** | Shared tasks, comments, timeline, notifications; **secret-pattern detector and log redaction on every free-text field (4.8)**, with tests. |
| 1.5 | **Worker v0** | Queue, runner, history, heartbeat, alerts, outbox migrated, watchdog. Duplicate-execution tests and T7 (worker and webhook tenant context) green. Requires U1. |
| 1.6 | **Portal v0** | Portal sign-in and views with field-whitelisted serialisers, entitlement-based navigation, mobile-first layout. T5 (cache isolation) and T8 (serialisers) green. Requires U7. |
| 1.7 | **Internal go-live** | Staff cut over; shadow-mode disagreements zero; existing CRM features regression-free. **Agency Admin MFA enforcement is ON before the cut-over, and go-live is blocked while any active Agency Admin has not enrolled.** Super Admin MFA verified enforced since 1.1. **Requires U9 (hosting) and U5 (production database with point-in-time recovery and backups) to be decided and provisioned before 1.7 starts.** |
| 1.8 | **Client-invite release gate** | **Before any real client user is invited, all of:** T1-T12 green with zero cross-tenant results **including the mutation canary**; **external tenant-isolation review closed**; restore drill completed; alerting verified end to end; **client-user MFA policy finalised and implemented (U13)**; client agreement and data-handling terms in place (U4); portal address and cookie scope settled (U7). Admin MFA is re-verified as still enforced. |

**Phase 1 acceptance:** see 20.4.

---

## 19. Decisions: resolved and unresolved

### 19.1 Resolved by the owner

| ID (earlier ID, or row of section 0) | Decision | Outcome | Revision |
|---|---|---|---|
| D3 | Scheduler | **Always-on background worker**, separate deployment (3A). | 2 |
| D5 | Engineering secrets | **References to an external vault only**; no credential vault in the CRM (4.8); locators validated against registered hosts and formats (4.8.1). | 2, 3 |
| D7 | Invoice tax and numbering | Fully configurable; **tax configuration requires accountant approval** before production invoicing (13). | 2 |
| D9 | Publishing order | **Instagram, Facebook Pages, YouTube, others later; manual always available** (10). | 2 |
| D11 | Retention and exports | **Configurable policies, audited and restricted exports, approved deletion workflows, no invented legal periods** (15A). | 2 |
| Row 6 | Early release | **Phase 1 is the first usable internal release** (18.1). | 2 |
| **U8** | **Tenancy architecture** | **Approved: workspace (agency) plus client, one live workspace on day one** (section 5). | 3 |
| **U10** | **Meta account connection** | **Both methods approved, supported per client and per asset:** agency-managed (partner access, Webly-held credential) and client-authorized through the portal (OAuth, client-owned token). Workflows, token ownership, permissions, revocation and reconnection are documented in section 11. | 3 |
| part of **U13** | **Admin MFA** | **TOTP mandatory for Super Admin from the start of Phase 1 (milestone 1.1) and for Agency Admin before internal go-live (milestone 1.7).** Client-user MFA stays configurable (remaining part, U13 below). | 3 |
| Row 10 | **Tenant security approach** | **A Prisma extension is not the security boundary.** Composite foreign keys, repositories with a tripwire, the authorization engine and the isolation test catalogue (15B.9) work together; RLS follows as the final backstop. | 3 |

### 19.2 Still unresolved (each with the point at which it blocks work)

No external provider, legal policy or accountant decision is assumed anywhere in this plan.

| ID | Decision needed from the owner | Implementation gate (cannot proceed past this point without it) | Notes |
|---|---|---|---|
| **U1** | **Worker host**, region and sizing; **who receives alerts** and who is on call; which external uptime monitor. | **Before milestone 1.5** (Worker v0). | Host requirements are listed in 3A.6; no host is chosen here. |
| **U2** | **Which password manager or secrets vault is approved**, its permitted hosts and its reference formats (the *tool templates* of 4.8.1). | **Before Phase 4** (credential references). The module ships **disabled with no templates** until at least one template is registered. | Registered by an admin from the approved tool's documentation; nothing is pre-filled. |
| **U3** | **Accountant:** tax configuration, numbering rules, currency, who attests approval, date of first production invoice. | **Before Phase 6 production issuing.** Development can proceed with issuing disabled; production issuing stays disabled until the approval record exists (13.2). | Configuration only; the system makes no legal determination. |
| **U4** | **Legal:** retention period, basis and after-period action per data class; legal-hold procedure; erasure approval rules; client agreement and data-processing terms; lead-consent wording; backup-versus-erasure policy; whether admins may hard-delete test data (15A.4). | **Before milestone 1.8** (client terms and data-handling), **before enabling any retention sweep**, and before Phase 10 retention jobs. | No automated deletion runs without an approved policy. |
| **U5** | **Managed PostgreSQL:** provider, region, plan; point-in-time recovery; staging database; session-mode or direct connection for the worker; pooling mode (affects the RLS spike). | **Before milestone 1.1's migration rehearsal in staging (staging database).** The **production** database must also be **decided and provisioned, with point-in-time recovery, before milestone 1.7 starts**. | Also determines the restore-drill procedure. Owner correction (W1 closure): this is a gate on starting 1.7, not a task inside it. |
| **U6** | **Account security parameters:** invitation and reset lifetimes; session idle and absolute lifetimes (staff and clients); MFA step-up window; **break-glass procedure for a locked-out Super Admin and whether to appoint a second Super Admin.** | **Break-glass and second Super Admin: before milestone 1.1 enforcement** (Super Admin MFA is mandatory from the start of Phase 1). Lifetimes: before milestone 1.2. Step-up window: before Phase 2. | Proposed defaults in 15B.8 are not legal requirements. |
| **U7** | **Portal address:** a path on the main domain (`/portal`) or a subdomain; cookie scope and invitation links follow. | **Before milestone 1.6** (portal), and settled before 1.8. | A subdomain gives cleaner cookie isolation; a path is simpler. Needs DNS access if a subdomain. |
| **U9** | **Web hosting and plan** for the web application. | **Decided and provisioned before milestone 1.7 starts** (internal go-live). | Design is host-independent; function duration and bandwidth limits still apply. Owner correction (W1 closure): hosting is a gate on starting 1.7, not a task inside it. |
| **U11** | **File malware scanning** approach and **storage vendor**. | **Before Phase 3** (files). | Private S3-compatible storage is required either way. |
| **U12** | **PDF renderer** and **UI libraries** for tables and calendars. | UI libraries for tables and forms: **before milestone 1.3** (the first Phase 1 screens that need them; a minimal toolkit), extended in Phase 2; calendar library: **before Phase 5**. PDF renderer: **before Phase 6**. | Each addition reviewed for bundle size and licence. |
| **U13** | **Client-user MFA policy:** the default (off, optional or required), whether specific client types must be required, who may change a client's policy, and the recovery process for client users. | **Before milestone 1.8** (first real client invitation). Admin MFA is already decided (19.1). | The mechanism is built in Phase 1 so any policy can be applied. |

---

## 20. Dependencies, risks and acceptance criteria

### 20.1 Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Meta Business Verification or App Review is slow or rejected | Phases 7 and 8 delayed | Start in Phase 0; build everything against the mock first; fall back to agency-managed (partner access) and manual publishing, which need no review for assets you own. |
| Platform API changes, deprecated metrics, version retirement | Broken syncs or metrics | Pinned versions, capability detection, availability flags, contract tests against fixtures, scheduled review of platform changelogs. |
| Token expiry and revoked permissions | Silent data gaps | Expiry tracking, `NEEDS_REAUTH` state, alerts, health dashboard. |
| Tenant isolation bug | Cross-client data exposure (the worst failure) | Five-layer design, isolation catalogue T1-T12 as a build blocker, route registry test, RLS in hardening, external security review before client users go live. |
| Scope size and single-developer dependency | Delays, quality loss | Strict phases with review gates; documented architecture; Phase 1 delivered as the first usable internal release in eight milestones (18.1). |
| Serverless limits (duration, cron frequency, uploads) | Failed syncs and uploads | Chunked jobs, direct-to-storage uploads, the dedicated always-on worker (section 3A). |
| Video storage and egress cost | Unexpected bills | Quotas, lifecycle rules, cost alerts, thumbnails and proxies for previews. |
| Caching of tenant data under global keys (Cache Components) | Data leak | Rule in section 5 plus lint/review; no `use cache` on tenant data without tenant key. |
| Invoice and privacy compliance | Legal exposure | Accountant and lawyer sign-off (U3, U4); configurable, not hard-coded, tax. |
| PGlite versus production Postgres differences (RLS, exclusion constraints) | Tests pass, production differs | Run the isolation and constraint tests against a real Postgres in CI for those features. |
| Scope creep into accounting, ad-buying or chat | Delay | Out-of-scope list below. |
| Worker is a single point of failure for time-driven work | Missed or late publishing, reminders, syncs | Heartbeat, queue-lag and dead-job alerts, **independent watchdog**, restart-on-crash host, durable queue (work resumes after an outage), manual-publish fallback, ability to run a second replica. |
| Duplicate publishing or notifications | Client-visible errors | Idempotency keys, compare-and-set transitions, reconcile-before-retry, unique notification delivery rows (3A.4), duplicate-execution tests. |
| Credentials pasted into notes or files | Secret exposure | Reference-only design, secret-pattern detection, blocked file types, log redaction (4.8); the residual risk is human, and is stated. |
| Invoices issued with unapproved tax configuration | Legal and financial exposure | Issuing disabled in production until the accountant attestation is recorded; configuration changes reset approval (13.2). |
| Deletion that conflicts with retention duties, or retention that is never defined | Legal exposure | No automated deletion without an approved policy; deletion workflow with impact check and legal hold; cascade review (15A). |
| Migration failure | Data loss or downtime | Expand/contract, rehearsal on a restored copy, verification script, PITR snapshot, forward-compatible releases, flag-based permission rollback (15B.7). |
| Super Admin locked out by mandatory MFA | No administrator can manage users or permissions | Recovery codes held offline, a second Super Admin, documented audited break-glass procedure, all decided before enforcement (15B.8, U6). |
| Agency-managed Meta credential spans several clients | Larger blast radius if leaked | Encryption, least privilege, per-client or per-group system users where Meta allows, rotation, audited access, anomaly alerts (11.1). |
| Reliance on a Prisma extension for isolation | A bypass (raw SQL, nested write, aggregate, transaction) leaks data silently | Five cooperating layers, tripwire rather than silent injection, composite FKs, catalogue T1-T12 with a mutation canary, RLS backstop (section 5, 15B.9). |
| Vault reference validation misses an unfamiliar link format | A credential-bearing link is stored | Reject-by-default allow-list templates, no templates shipped, credential-like value detection, no server-side fetching, audited, documented residual risk (4.8.1). |

### 20.2 Explicitly out of scope (unless you add them later)

Payment gateways and card processing; full accounting/ledger/GST filing; creating or editing ad campaigns (read-only first); automated publishing to platforms without a verified official API; real-time chat; native mobile apps; white-label branding per workspace (the seam exists, the feature does not).

### 20.3 Acceptance criteria (cross-cutting)

1. A client user can never read or write another client's data through any page, action, API route, export, file URL, job or webhook (proved by the isolation catalogue T1-T12, zero cross-tenant results).
2. Every action and route calls `authorize`; the registry test passes.
3. Permissions are configurable by Webly administrators (roles, presets, per-user overrides) and take effect on the next request.
4. A client with only one purchased service sees only the modules for that service.
5. No third-party token, secret or private storage key appears in any API response, log line, activity event or client-visible record (verified by tests that scan serialisers and logs).
6. Webhooks reject bad signatures, ignore duplicates, and surface failures; jobs are retried and idempotent.
7. Unavailable metrics display as unavailable, not zero; imported attribution and manual outcomes are visibly distinct.
8. Automated publishing is offered only where a verified capability exists; otherwise the manual workflow is shown honestly.
9. Existing website pages, inquiry flow, current CRM features and existing data keep working at every phase (regression suite plus data-count checks around each migration).
10. Mobile: no horizontal page overflow; primary controls at least 44 px; calendars degrade to agendas; approvals and uploads work on a phone (verified by E2E at 390 px).
11. Backup restore drill completed and documented before client users are invited.
12. `npm run check` plus the isolation and E2E suites pass at the end of every phase.
13. **Worker:** no job executes twice with a visible side effect (duplicate-execution tests with concurrent workers and killed workers); a stopped worker is detected and alerted within minutes by a path that does not use the queue; job history is complete and viewable.
14. **Credentials:** no credential value is stored in any CRM field, note, file or log; tests assert that fake secrets are blocked or redacted everywhere listed in 4.8.
15. **Finance:** numbering, tax, currency and terms are configuration; production issuing is impossible until the accountant attestation is recorded; any tax-affecting change resets it.
16. **Retention and exports:** no deletion runs without an approved policy; deletions follow the approval workflow and never destroy records under hold; every export is permission-checked, scoped, whitelisted and audited without logging content.
17. **Publishing:** API mode is impossible for any platform, account or format that has not passed the enablement gate (10.2); any failure demotes to manual with notification.
18. **Security review items in 15B** are implemented and evidenced: Lead and permission migration equivalence, tenant-aware jobs and webhooks, FK isolation tests, the authorization registry test, the cross-client suite, a rehearsed migration and rollback, and the invitation, reset and MFA roadmap stages as scheduled.
19. **Tenant security layers:** the Prisma extension is not relied on as the boundary. Composite foreign keys, repository predicates with the tripwire, the authorization engine and the isolation catalogue all pass together; the mutation canary (T11) **fails** when scoping is disabled.
20. **Explicit tenant tests (all must pass, zero cross-tenant results):** **T1** nested writes and relation connections (including a raw-SQL insert rejected by the composite foreign key); **T2** `upsert`, `updateMany`, `deleteMany` (exact affected counts, foreign rows untouched, `deleteMany({})` refused); **T3** `groupBy`, counts, aggregates and pagination; **T4** transactions and raw SQL (scoped transaction client, allow-listed raw SQL tested as tenants A and B, injection attempts); **T5** cache isolation (warm as A, request as B and unauthenticated); **T6** direct Server Action invocation (unauthenticated, wrong audience, missing capability, foreign ids, revoked permission, forged fields, real POST with the action header); **T7** worker and webhook tenant context (tampered job payloads, unknown or cross-registered external ids, bad signatures, replays).
21. **Raw SQL and unscoped delegates** exist only in the reviewed allow-list; lint and the registry test fail the build otherwise.
22. **Meta connections:** each client can use agency-managed, client-authorized or both per asset; tokens are owned and stored as described in section 11; staff cannot complete client authorization on a client's behalf; `state` is single-use and bound; revocation and expiry move connections to the documented states, notify the right people and move scheduled publishing to the manual queue; deauthorize and data-deletion callbacks are verified and routed through the retention workflow; one primary connection per asset; no token value appears in any response, log or audit entry.
23. **Admin MFA:** Super Admin cannot be assigned or used without completed TOTP enrolment from milestone 1.1; Agency Admin MFA enforcement is on before internal go-live (1.7) and go-live is blocked while any active Agency Admin is unenrolled; tests prove a session without MFA cannot reach admin functions; client-user MFA is configurable and its default policy is recorded before milestone 1.8.
24. **Vault references:** every rule in 4.8.1 has passing positive and negative tests; references with embedded credentials, tokens, unknown query parameters or suspicious fragments are rejected; no rejected value is echoed into logs or audit metadata; the CRM stores no production engineering credentials.
25. **Document consistency:** every revision of this plan is validated before it is presented, and the validation is described accurately in Appendix A: the structure and row labels of every table, section references, milestone, phase and decision ids, release gates paired between sections 18 and 19, role mappings, environment variables (each documented once in section 16 with the process that uses it), and obsolete or conflicting statements. **The scripted checks catch mechanical inconsistencies only; semantic consistency (whether two statements mean the same thing) relies on a manual cross-read of the affected sections, whose scope is recorded in Appendix A.** A revision is not presented as consistent while any check fails. (Revision 3 stated that a check had passed while six defects remained, which is why the checks were extended in revision 3.1.)

### 20.4 Per-phase acceptance (summary)

| Phase | Done when |
|---|---|
| 1 | **Internal release:** Lead, user and permission migrations rehearsed on a restored copy; shadow mode shows zero unexplained permission disagreements; staff can do everything they could before and nothing more; clients, contacts, service assignments, tasks and activity work; invitations, reset and account management work; **Super Admin MFA enforced since 1.1; Agency Admin MFA enforced before the 1.7 cut-over**; worker v0 runs outbox and overdue scans with heartbeat and alerts; portal sign-in works for test clients with field-whitelisted views; T1-T12 green. **Client-invite gate (1.8):** mutation canary fails when scoping is removed, external isolation review closed, restore drill done, alerting verified, client-user MFA policy finalised (U13), client terms in place (U4), portal address settled (U7). |
| 2 | An enquiry converts to a client with an opportunity and value; notification preferences and HTML emails work; step-up MFA protects exports, user management and integration connection; tables and forms usable at 390 px. |
| 3 | A client user can upload and download a file in the right folder, another client's file URL is denied, access is logged, uploads containing secret-looking text are rejected, and approvals flow in both directions. |
| 4 | A project can run end to end through all stages with bugs, approvals, deployment checklist and handover; the client sees only client-visible data. |
| 5 | A content item moves idea to published (manually) with approvals; shoots detect conflicts, record reschedules and send reminders; phone agenda view works. |
| 6 | A quotation is approved by a client and converts to an invoice; numbering follows the configured template with no gaps; partial payments reduce the outstanding amount; overdue status updates by worker job; PDFs generate; **production issuing remains disabled until the accountant approval record exists, and editing tax settings resets it.** |
| 7 | With a real test ad account, **for each connection method**: (agency-managed) partner access is verified, assets are linked, and revoking access moves the connection to `ACCESS_REVOKED` with notifications; (client-authorized) a portal user completes OAuth, only assets they select are linked, the token is stored encrypted against that client, Disconnect and Reconnect work; for both, assets and daily insights sync, a test Instant Form lead arrives by verified webhook exactly once, appears in the right client's lead CRM, and spend/CPL dashboards match the platform for a checked date range. |
| 8 | In order **Instagram, Facebook Pages, YouTube**: for each, the enablement gate (10.2) is satisfied with recorded evidence on a designated test account, a scheduled post publishes exactly once, a forced failure is logged and retryable, a revoked permission demotes to manual with a notification, and unsupported formats show the manual path. |
| 9 | Each report is generated per client, restricted to that client, with exports checked for tenant leakage. |
| 10 | RLS enabled and tested, security review findings closed, restore drill repeated, retention jobs verified. |

---

## Appendix A. Document validation record (revision 3.1)

### A.1 Defects found in revision 3 and corrected in revision 3.1

| # | Defect | Correction |
|---|---|---|
| 1 | Section 1.1 "what exists" table: the **Jobs** row had been overwritten by a worker environment-variable list (a faulty replacement in revision 2). | Restored the Jobs row (two daily Vercel Cron routes, no job queue). The worker variables now live in **3A.7** and in the section 16 table. |
| 2 | Section 16 listed `JOB_RUNNER_SECRET` and `JOB_CONCURRENCY` but not the worker variables; some worker variables were documented nowhere. | Section 16 is now a three-column table (group, variables, **used by**) covering every variable. `JOB_RUNNER_SECRET` and `JOB_CONCURRENCY` are **not** required by the documented architecture (the worker is not triggered over HTTP; concurrency is `WORKER_CONCURRENCY` plus per-type caps) and are recorded as removed. Added `WORKER_DATABASE_URL`, `WORKER_ID`, `WORKER_CONCURRENCY`, `JOB_PAUSE_TYPES`, `ALERT_EMAIL_TO`, `ALERT_WEBHOOK_URL`, and a per-process list of shared variables. |
| 3 | Section 6.4 mapped MEMBER to a "Sales Executive-equivalent custom role" while 15B.2 mapped it to `Legacy Member`. | 6.4 now uses `Legacy Member`, and `Legacy Member` is listed in the 6.2 roles table. |
| 4 | Section 11.5 pointed to "section 15 external track". | Now "the Phase 0 external track, section 18". |
| 5 | Risk table referred to "the suggested first slice", which no longer existed. | Now refers to Phase 1 delivered as the first usable internal release in eight milestones (18.1). No new milestone was created. |
| 6 | Acceptance criterion 25 claimed the consistency check had passed while defects remained. | Rewritten to describe the validation accurately, including its limits. |
| 7 | *Related, found while correcting the above:* section 3 tree still listed a "job-runner tick". | Describes the retained cron routes as a manual trigger and worker-health watchdog. |
| 8 | *Related:* 3A.6 said the worker shares `DATABASE_URL` while 3A.7 and section 16 use `WORKER_DATABASE_URL`. | 3A.6 now states the same database through two connection strings (web pooled `DATABASE_URL`; worker direct or session-mode `WORKER_DATABASE_URL`). |
| 9 | *Related:* 15B.5 said cron routes become "enqueue-only or are retired" while sections 17 and 18.1 keep them as manual trigger and watchdog. | 15B.5 now matches sections 17 and 18.1. |
| 10 | *Related:* a risk row said "a dedicated worker if needed" although the worker is decided. | Now refers to the dedicated always-on worker (section 3A). |
| 11 | *Related:* section 19.1 used the identifier "n/a" for two different rows. | Rows are identified as "Row 6" and "Row 10" of section 0. |

### A.2 Validation performed on this revision

**Scripted checks (45 checks, 0 failing when this appendix was written; document length 1,201 lines by `wc -l`; an editor that counts the empty line after the final newline shows 1,202):**
- **Tables:** column counts consistent in all 31 tables; no duplicate first-column row labels; header and row labels of the key tables checked against the expected sets: section 1.1 areas (including that the Jobs row describes the *current* system), the 13 roles plus Legacy Member in 6.2, the section 16 groups and its "Used by" header, roadmap phases 0-10, acceptance phases 1-10, milestones 1.1-1.8, and section 0 rows 1-12.
- **Environment variables:** every variable named anywhere appears in the section 16 table; every variable named in 3A.7 appears in section 16; the six worker variables appear in both 3A.7 and section 16; the "worker needs" and "worker does not need" lists do not overlap; the retired variables appear only as explicit removal notes; `DATABASE_URL` (web) and `WORKER_DATABASE_URL` (worker) are used consistently.
- **Role mappings:** 6.4 and 15B.2 both map MEMBER to `Legacy Member`; no `Sales Executive` mapping remains; `Legacy Member` is in the roles table.
- **Architecture statements:** ten obsolete or conflicting phrases are absent; every statement about the retained cron routes says manual trigger, watchdog or existing; the separately deployed worker is stated in sections 0, 3A, 17 and 18.1.
- **References:** every cited section number has a heading; all milestone references are within 1.1-1.8; all phase references within 0-10; every decision id used is tracked; unresolved decisions are exactly U1-U7, U9, U11-U13; U8 and U10 are resolved; **each of the eleven gates pairs a decision in 19.2 with the milestone or phase in section 18 that depends on it**; acceptance criteria are numbered 1-25 without gaps; MFA timing (Super Admin 1.1, Agency Admin 1.7, client users 1.8) is stated consistently.

**Manual cross-read (semantic consistency).** After applying the corrections, the following were re-read in context against each other: 1.1 and 3A; 3A.6 and 3A.7 and section 16; 6.2 and 6.4 and 15B.2; 11.5 and 18 (Phase 0); 15B.5 and 17 and 18.1 (cron routes); 18.1 and 19.2 (gates); 20.1 and 20.3; and this appendix against the changes actually made.

**Limits.** The scripted checks cannot judge whether two sentences mean the same thing, and they only look for the specific patterns listed. Semantic problems outside the cross-read scope above could remain. External facts (Meta, Google and other platform behavior) are not validated here; they stay marked VERIFY.

### A.3 Revision history

| Revision | Change |
|---|---|
| 1 | Initial plan (18 sections). |
| 2 | Worker, vault references, publishing order, finance configuration, retention and exports, Phase 1 redefinition, pre-implementation security review. |
| 3 | Meta connection methods, admin MFA timing, tenant security acceptance (T1-T12), vault reference validation, decision updates. |
| 3.1 | Corrections to revision 3 (A.1). No decision changed. |
| 3.1a | Documentation-only wording correction (owner instruction at W1 closure): U5 and U9 (sections 18.1 milestone 1.7 and 19.2) now state that managed PostgreSQL and hosting are decided and provisioned **before milestone 1.7 starts**. No other text changed; no decision added or removed. |

---

*End of plan (revision 3.1). Nothing has been implemented, migrated, connected, deployed or pushed. Please review the unresolved decisions in section 19.2 and approve the pre-implementation security review in section 15B, including the tenant test catalogue in 15B.9, before Phase 1 begins.*
