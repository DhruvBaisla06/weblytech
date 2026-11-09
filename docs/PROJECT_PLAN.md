# Project plan

This plan covers the Webly Tech website and private CRM, built under the brief "Master build prompt: immersive digital
studio" dated 29 October 2026. It records what exists, the phases and their status. Detailed progress is in
`docs/PROGRESS.md`.

## Starting point (inspection, 2026-10-29)

The repository already contained a complete Next.js 16 site from earlier phases:
- The 3D studio with three departments, a WebGL-free fallback, cinematic motion and opt-in sound.
- Three bespoke service pages.
- `/work`, `/about` and `/contact`, with a multi-step configurator and an inquiry API that has abuse gates and email/webhook
  delivery.
- SEO, a Content Security Policy, consent-gated analytics, and 49 tests.

Its portfolio held **template placeholders**, and there was no database, CRM or authentication. That implementation was kept.
This brief adds the pieces it lacked.

## Architecture decisions

| Decision | Choice | Why |
|---|---|---|
| Framework | Keep Next.js 16 App Router with Cache Components | Existing, working, current |
| Database | PostgreSQL with Prisma 7.10 (driver adapter `@prisma/adapter-pg`) | Requested; Prisma 7 needs no binary engine at runtime |
| Local database | PGlite served over TCP (`npm run db:dev`) | Real Postgres semantics with no Docker or installation; also used by the integration tests |
| Authentication | Own database sessions (random token, SHA-256 at rest, HttpOnly `__Host-` cookie) and scrypt passwords | Small attack surface, no extra service or dependency, revocable sessions |
| Authorisation | Data access layer (`assertUser`/`requireUser` with permission checks) in every page, action and route, plus a proxy redirect | The server enforces access, never the UI |
| Validation | zod 4 for CRM input; the existing shared inquiry schema for the form | Requested; the inquiry schema is shared between client and server |
| Email | Resend over HTTPS, plain-text templates, durable outbox with retries | Requested; leads are never lost to email failures |
| Media storage | S3-compatible presigned uploads with a dependency-free SigV4 signer | Works with R2, S3 or Spaces; avoids an SDK whose dependency had a security advisory |
| Portfolio source | Database when configured, with the PDF records as a fallback | The site works before the database exists |
| Lenis | Not used | Native scroll plus ScrollTrigger is reliable with the fixed header |

## Phases

| # | Phase | Status |
|---|---|---|
| 1 | Audit and architecture: PDF read, inventory, plan, design system, environment docs | Done |
| 2 | Core website | Done earlier. Public routes moved into a `(site)` group so the CRM has its own shell |
| 3 | Interactive studio | Done earlier. Procedural stand-ins remain until GLB models are supplied |
| 4 | Service pages and portfolio | Done. Portfolio rebuilt from the 19 PDF brands, with work-type labels and 5 category filters |
| 5 | Database and CRM | Done: schema, migration, auth, dashboard, pipeline (table and Kanban), lead detail, follow-ups, proposals, portfolio CMS, settings, users, audit log, CSV export |
| 6 | Inquiry and email | Done: lead stored first, then outbox email (team and prospect) with retries, idempotency and repeat-inquiry merging. **Live delivery awaits Resend credentials** |
| 7 | Polish | Ongoing. This pass fixed form resets on failed submits, the overdue-time edge case and mobile overflow on project pages |
| 8 | Production verification | Done locally: tests, production build, browser end-to-end runs. Real-device performance and live email remain to be checked |

## What needs the owner

See `docs/PRODUCTION-READINESS.md`, under "Still incomplete".
- A production database and the first admin.
- Resend sending-domain verification.
- The domain and `NEXT_PUBLIC_SITE_URL`.
- Original media and approvals.
- Corrections to the PDF inconsistencies (`docs/PORTFOLIO_INVENTORY.md`).
- A legal review of the privacy notice.
- 3D models.
