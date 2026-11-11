# CRM Phase 0: evidence-based options for the open decisions (U1 to U7, U9, U11 to U13)

Prepared 2026-11-10. **Preparation only: no decision is made here, no provider is selected, no account is opened, no
credential exists or is requested, and CRM Phase 1 has not started.** This file supports the register in
`docs/COMBINED_WEBSITE_CRM_EXECUTION_ROADMAP.md` (section 5.1); the governing plan is
`docs/COMPLETE_AGENCY_CRM_IMPLEMENTATION_PLAN.md` (Revision 3.1a, section 19.2).

How to read it:
- **Evidence** = what the plan or this repository says (cited). **Options** = categories with trade-offs, not recommendations of a vendor.
- Provider names appear only where the repository's own documents already list them (marked "named in repo docs") or as unevaluated research starting points; **every price, limit, feature and region claim about a provider is VERIFY** and none is asserted here.
- **Proposal for discussion** = the approach engineering would suggest the owner consider. It is not a decision.
- Each section ends with the **owner input needed** and what evidence will close the decision.

## 0. Order and status

| Order | Decision | Needed before | Status | Can research proceed now? |
|---|---|---|---|---|
| 1 | **U6** account security parameters, break-glass, second Super Admin | Milestone **1.1** enforcement (break-glass); 1.2 (lifetimes); Phase 2 (step-up) | Open | Yes (parameters) |
| 2 | **U5** managed PostgreSQL | **1.1** migration rehearsal (staging); **1.7** start (production, restore test) | Open | Yes (requirements and criteria); provider choice is the owner's |
| 3 | **U12** UI libraries and PDF renderer | **1.3** (tables, forms); calendar before Phase 5; PDF before Phase 6 | Open | Yes (criteria and measurements, no installs) |
| 4 | **U1** worker host, alerts, uptime monitor | **1.5** (and 1.7 pilot condition PG-4) | Open | Yes (requirements) |
| 5 | **U7** portal address | **1.6**, settled before 1.8 | Open | Yes |
| 6 | **U9** web hosting and plan | **1.7 start** (and any private preview, OC-2) | Open | Yes |
| 7 | **U11** file scanning and storage vendor | Phase 3 | Open | Yes |
| 8 | **U13** client-user MFA policy | **1.8** (first client invitation) | Open | Yes |
| 9 | **U4** legal: retention, terms, consent, erasure | **1.8**, before any retention sweep | Open | Needs the legal adviser |
| 10 | **U2** secrets tool and reference formats | Phase 4 | Open | Needs the owner's tool |
| 11 | **U3** accountant: tax, numbering, attestation | Phase 6 production issuing | Open | Needs the accountant |

Progress at 2026-11-10: **0 of 11 decided.** Options and criteria are prepared for all 11. The decision gates (what stops
development versus production release) are in the roadmap register. Items that need a professional (U3, U4) can only be
prepared as question lists.

---

## U6. Account-security parameters, break-glass and second Super Admin

**Evidence.** Plan 15B.8: TOTP MFA with hashed recovery codes is built in milestone 1.1 and is **mandatory for Super Admin from
then on**; the role cannot be assigned or used before enrolment. Invitation, reset, session and step-up lifetimes are
"proposed defaults to be confirmed", **and Revision 3.1a does not state numeric values** (checked by search), so the numbers
below are engineering proposals, not plan text. Lockout risk: a lost authenticator with a single Super Admin locks the
agency out of administration.

**Options**

| Decision part | Option A | Option B | Trade-off |
|---|---|---|---|
| Second Super Admin | Appoint a second person (plan recommends) | Single Super Admin plus a documented break-glass | A second admin is the strongest recovery path and removes a single point of failure; it adds one more privileged account to protect |
| Break-glass | Audited out-of-band identity verification by the owner, then a one-time recovery action by an authorised engineer, fully logged | No break-glass (restore from database backup only) | Without a procedure the only recovery is a database-level intervention, which is riskier and slower |
| Recovery codes handling | Printed or stored in the owner's password manager, shown once, regenerated on use | Held by the engineering team | The owner holding codes keeps recovery under the account owner |
| Lifetimes | Shorter (higher security, more sign-ins) | Longer (less friction, larger exposure window) | Staff and client users can differ |

**Proposal for discussion (VERIFY against current OWASP guidance and the security reviewer's advice before adopting):**
invitation link valid 7 days; password-reset link 1 hour; staff session idle 30 minutes and absolute 12 hours; client
session idle 60 minutes and absolute 24 hours; MFA step-up valid 10 minutes; second Super Admin appointed; break-glass
procedure written and rehearsed once in staging.

**Owner input needed:** the named second Super Admin (or a recorded decision not to appoint one); acceptance or change of each
value; who may authorise a break-glass; where recovery codes are kept.
**Closing evidence:** a dated parameter table, the written break-glass procedure, the named people, and a successful rehearsal
in staging (needed before 1.1 enforcement).

---

## U5. Managed PostgreSQL

**Evidence.** The existing code uses Prisma 7 with `@prisma/adapter-pg`; the app pool is `DATABASE_POOL_MAX` (default 5);
`docs/ENVIRONMENT_SETUP.md` names Neon, Supabase, AWS RDS and Railway as working examples and recommends a **pooled** string with
`sslmode=require`. Plan 3A.6: the worker needs a **direct or session-mode** connection (`WORKER_DATABASE_URL`) because `SKIP LOCKED`
claims, leases and advisory locks do not work reliably through a transaction pooler; the row-level-security feasibility spike
(plan section 5) is sensitive to the pooling mode. Needed for the staging migration rehearsal (1.1) and, as a production
database with point-in-time recovery and a **completed restore test, before 1.7 starts** (PG-3, PG-7).

**Requirements for any option** (full list D1 to D10 in `docs/W2_PREPARATION.md`, section 2): PITR, TLS, staging database,
both a pooled and a direct endpoint, least-privilege roles, a region near users and the host, standard export.

**Options**

| Option | What it is | Strengths | Risks and unknowns |
|---|---|---|---|
| A. Managed serverless PostgreSQL (named in repo docs: Neon, Supabase) | Provider-run database, usually pooled endpoint included | Fast to start; branching or staging copies often easy | Pooling modes, PITR window and cold-start behaviour must be **VERIFIED**; plan limits on connections and storage |
| B. Cloud-provider managed PostgreSQL (named in repo docs: AWS RDS) | Instance-based service in a cloud account | Mature backup and network controls; clear direct connections | More configuration (network, roles, backups); a pooler must be added for serverless hosts; cost has a floor |
| C. Application-platform PostgreSQL (named in repo docs: Railway) | Database bundled with a hosting platform | Simple operations with the same vendor as hosting | Backup and PITR depth **VERIFY**; coupling to one vendor |
| D. Self-operated PostgreSQL on a virtual machine | You run it | Full control | The owner takes on patching, backups and recovery: not recommended unless a person is accountable for it |

**Research tasks (no account needed):** read each candidate's current documentation for: PostgreSQL versions offered versus the project's
migrations, PITR retention and restore procedure, connection and pooling modes (transaction versus session), regions
available, role model, encryption, export, and pricing for a staging plus a production database. Record each answer with a
link and the date read. **VERIFY** everything; do not rely on memory.

**Proposal for discussion:** require D1 to D10; shortlist two providers (one from A or C, one from B) by those answers; run
a **disposable trial** of the winner with throwaway data only after the owner opens the account: migration rehearsal, a
restore into a scratch database, pooled versus direct connection test, and the RLS spike on two or three tables.

**Owner input needed:** provider, region, plan, budget ceiling, who holds the account. **Closing evidence:** provider, region,
plan and cost recorded; PITR on; staging database exists; a documented restore test.

---

## U12. UI libraries and PDF renderer

**Evidence.** The project has no table, calendar or PDF package today (`package.json`: Next, React, three/R3F/drei, Prisma, zod,
GSAP, framer-motion, pg, server-only). Plan 18.1: tables and forms needed **before milestone 1.3** ("a minimal toolkit"),
a calendar **before Phase 5**, a PDF renderer **before Phase 6**; each addition is reviewed for bundle size and licence, and
**installation needs its own approval** (restriction in force).

**Criteria (all must be recorded before approval):** licence compatible with commercial closed-source use; maintenance activity
and last release; React 19 and Next 16 compatibility; bundle size added to the CRM routes (measured, gzip); accessibility
(keyboard, labels, focus); mobile behaviour of dense screens; Tailwind v4 styling fit; server-component friendliness; no
runtime network calls; known vulnerabilities (audit result).

| Need | Option A | Option B | Trade-off |
|---|---|---|---|
| Tables and forms | Headless utility libraries plus the project's own styled components | Full component library | Headless keeps the design system (`rounded-control`, ruled panels) and a small bundle; a full library is faster to assemble but imposes styling and size |
| Calendar | A small date-grid library built on the project's own components | A full-featured calendar library | Needed only from Phase 5; do not choose early |
| PDF | React-based PDF rendering (the plan's suggestion: no headless browser on serverless) | Headless-browser HTML-to-PDF | Rendering without a browser avoids a heavy binary on serverless hosts; HTML-to-PDF gives layout fidelity at operational cost |

Unevaluated research starting points (not selections; licences, sizes and compatibility **all VERIFY**): TanStack Table (headless
tables), react-day-picker or a similar small date picker, FullCalendar or react-big-calendar (calendars), `@react-pdf/renderer` (React PDF).

**Proposal for discussion:** decide only the tables-and-forms toolkit now (needed first); defer calendar and PDF to their gates.
Measure candidates in a **scratch copy** of the repository (no change to this project) and record numbers in this file.

**Owner input needed:** approve criteria; later approve each package by name and version. **Closing evidence:** package name,
version, licence, measured bundle impact, audit result, recorded before installation.

---

## U1. Worker host, alert recipients and uptime monitor

**Evidence.** Plan 3A: an always-on worker process runs publishing, reminders, outbox and syncs; it writes a heartbeat every few
seconds; alerts must **not depend on the queue they monitor** (direct email plus optional chat webhook, plus an external
uptime monitor and a daily web-side watchdog). Host requirements stated in 3A.6: always-on process, restart on crash, secrets
injection, log retention, deploy from the repository, network access to PostgreSQL, object storage and platform APIs. Pilot
entry condition PG-4 requires monitoring and alert delivery proven.

**Options**

| Option | Strengths | Risks |
|---|---|---|
| A. Managed container or application platform (always-on service) | Restart, secrets and deploy handled; low operations burden | Per-service cost; confirm session-mode database connectivity and log retention (**VERIFY**) |
| B. Virtual machine you operate | Full control; predictable cost | Patching, restarts, log shipping and secrets handling become your responsibility |
| C. Serverless or scheduled functions only | No server to run | Poor fit for a long-running loop and session-mode locks (plan notes this; **VERIFY** before considering) |

Alerting design is already fixed by the plan; the decisions are people and tools: who receives alerts, who is on call and
the escalation path, which external monitor, and the chat or incident webhook (optional).

**Research tasks:** confirm for each candidate host: always-on pricing, restart policy, log retention, secrets injection,
regions, deploy from repository, outbound database access; for monitors: check interval, alert channels, status-page options.
**VERIFY** all.

**Proposal for discussion:** option A unless an operator is named for option B; at least two alert recipients; one monitor
independent of the hosting vendor; a monthly test alert.

**Owner input needed:** host, region, size, monthly cost ceiling; recipients and on-call contact; monitor.
**Closing evidence:** a recorded test alert received through the queue-independent path.

---

## U7. Portal address

**Evidence.** Plan: a path (`/portal`) on the main domain or a subdomain; cookie scope, invitation links, CSP and the HSTS
`includeSubDomains` header (already sent) follow from it.

| Option | Strengths | Risks |
|---|---|---|
| A. Subdomain (for example `portal.<domain>`) | Cleaner cookie isolation from the staff CRM and the public site; separate CSP possible | Needs DNS access and its own TLS; HSTS `includeSubDomains` means it must be HTTPS from the first request |
| B. Path (`/portal`) | Simplest; one deployment and certificate | Cookies are shared with the same host; isolation relies on cookie scoping and path discipline |

**Proposal for discussion:** subdomain A, because client sessions and staff sessions are different trust levels and the cost is
one DNS record; the security reviewer's design review (T-A) should confirm.
**Owner input needed:** choice and the domain it hangs on (depends on WI-1). **Closing evidence:** address recorded, DNS created
if a subdomain, cookie scope documented.

---

## U9. Web hosting and plan

**Evidence.** The application targets Vercel (plan hosting note, to be confirmed): the code reads `VERCEL`/`VERCEL_ENV` variables
for canonical URLs and client-IP handling, and `vercel.json` schedules two daily cron calls; other Node hosts work if
`TRUST_PROXY_HOPS` is set and verified (`src/lib/server/client-ip.ts`). Must be **decided and provisioned before 1.7 starts**; also
needed for the private preview (OC-2) with its own environment and password protection. Requirements: `docs/W2_PREPARATION.md`, section 1.

**Options**

| Option | Strengths | Risks and unknowns |
|---|---|---|
| A. Vercel (already assumed by the code) | Least adaptation: URL, IP header and cron already wired | Plan limits on commercial use, function duration, cron frequency and password protection are plan-dependent (**VERIFY** current terms) |
| B. Another platform running Node (container or app platform) | Possible always-on features, one vendor for web and worker | Need `TRUST_PROXY_HOPS` verified with a live request; cron via scheduler; replace Vercel-specific environment checks |
| C. Self-managed server | Control | Operational burden; not proposed |

**Proposal for discussion:** decide U9 together with U1 and U5 so region, networking and billing are coherent; verify
password-protected previews and header behaviour on the shortlisted host **before** choosing.
**Owner input needed:** host, plan, account holder, preview arrangement. **Closing evidence:** host and plan recorded, project
exists, the client-IP header verified with a live request.

---

## U11. File malware scanning and storage vendor

**Evidence.** Phase 3 introduces private client files. The repository already has an S3-compatible, presigned-URL path for
portfolio media (`src/lib/server/storage`); `.env.example` names Cloudflare R2, AWS S3, DigitalOcean Spaces and Backblaze B2. Plan: private
S3-compatible storage is required either way; downloads through an authenticated, logged route; uploads go directly to storage.

| Decision | Option A | Option B | Trade-off |
|---|---|---|---|
| Storage | Any private S3-compatible service from the named list | A single-vendor store in the same cloud as the database | Same-cloud reduces latency and billing complexity; S3 compatibility keeps exit open |
| Scanning | Scan every upload before it is downloadable (quarantine until clean) | Limit file types and sizes, scan later | Clients may upload arbitrary files, so scanning protects staff who open them; the type list the clients really need (images, PDFs, video, documents?) changes the answer |
| Public media | Separate public bucket for approved portfolio media | Same bucket | Keep private files and public media in different buckets |

**Research tasks:** per vendor: private by default, presigned URL support, CORS, lifecycle and versioning, region, egress
pricing, SLA, malware-scanning options (native or third-party; **VERIFY**).
**Proposal for discussion:** quarantine-then-release scanning for client uploads; separate buckets; decide the vendor at the Phase 3 gate.
**Owner input needed:** vendor, region, scanning decision. **Closing evidence:** a private-bucket test (public access denied, signed
download works, foreign file URL denied).

---

## U13. Client-user MFA policy

**Evidence.** Plan 15B.8: the mechanism (TOTP plus recovery codes) is shared with staff; for client users it is **configurable,
not forced by default**, with per-client policy (off, optional, required). The default and any required client types must be
recorded **before the first real client user is invited** (1.8).

| Option | Strengths | Risks |
|---|---|---|
| A. Optional by default | Low friction at onboarding | Many clients will never enable it; account takeover exposes that client's data |
| B. Required by default | Strongest | Support load and lockouts; needs a tested client recovery process |
| C. Optional by default, required for clients with sensitive data or ad-account access | Balanced | Requires a clear rule for "sensitive" and an admin step per client |

**Proposal for discussion:** option C with the rule "clients whose portal exposes advertising accounts, financial documents or
personal data of their own customers must use MFA", plus a written client recovery procedure.
**Owner input needed:** default, the rule, who may change a client's policy. **Closing evidence:** recorded policy and a tested
recovery.

---

## U4. Legal decisions (question list for the legal adviser)

**Evidence.** Plan 15A.4 lists nine approvals (retention per data class, deletion approvers, legal-hold procedure, client
agreement and data-processing terms, lead-consent wording for the website and Meta forms, client export rights, backup versus
erasure, offboarding, hard-delete of test data). **Default with no approved policy: keep everything; no automated deletion.**
This is not a technical choice and no option is proposed. Prepared for the adviser: the data inventory
(`docs/PRIVACY-DATA-INVENTORY.md`), the data classes of plan 15A.1, the subprocessors that will exist (hosting, database,
storage, email, Meta, Google, monitoring), and the website privacy notice with its "to be confirmed" entity fields (WI-6).
**Owner input needed:** engage an adviser; approvals recorded per data class with approver and date.

## U2. Secrets tool and reference formats

**Evidence.** Plan 4.8.1: the CRM stores **references only** to an external vault or password manager; validation is
reject-by-default and **ships with no templates** until an admin registers one from the approved tool's own documentation.
**Option:** the tool the team already uses (plan's recommendation). **Owner input needed:** tool name, approved hosts, sample
reference formats copied from that tool's documentation, date and approver. Not needed until Phase 4.

## U3. Accountant

**Evidence.** Production invoice issuing stays disabled until the accountant's attestation is recorded; any later change resets it.
Not a technical choice. **Prepared question list for the accountant:** tax rates and wording and the identifiers to print;
invoice and quotation numbering rules (series, resets, gaps); currency and rounding; who attests and in what form; the date
of the first production invoice; retention duty for issued documents (links to U4). **Owner input needed:** accountant's
name, reference and date recorded in `FinanceSettings` at Phase 6.

---

## Cross-decision notes

- **Ordering conflict to watch:** U5 (database region) and U9 (hosting region) should be chosen together; U1 (worker) also needs the database's direct endpoint.
- **Cost view:** the owner will want one monthly-cost table across U1, U5, U9, U11, monitoring and email. All figures must come from current provider pricing pages (VERIFY), recorded with date.
- **Nothing here needs an account or a credential today.** Trials (U5, U9, U1) begin only after the owner opens the accounts and authorizes them, using throwaway data.
