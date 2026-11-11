# Independent security review: requirements and engagement preparation

Prepared 2026-11-10 (roadmap WI-11, gate LG-C14, owner decisions OC-4 and CR-1). **Preparation only.** No reviewer has been
contacted, selected or engaged, and no one outside the project has been given access to anything. Costs, dates and names are
the owner's to supply: none are invented here.

## 1. Owner decision (CR-1, resolved 2026-11-10)

| Stage | What happens | When |
|---|---|---|
| **Phase 0** | Identify and **engage** the independent reviewer; **agree the scope** in writing (section 4) | Now; before CRM Phase 1 implementation starts |
| **Development** | **Targeted security reviews** of specific high-risk pieces as they are built (section 5) | During Phase 1 onwards, at the points listed |
| **Pre-launch** | **Final assessment** of the **combined release candidate** (website, CRM, portal together) in the production-equivalent environment | Dress rehearsal, step L3 of the launch plan |
| **Before launch** | **Resolve all critical and high findings, retest, and obtain written sign-off** from the reviewer | Before the go/no-go decision (L4) |

Final-review scope (OC-4): the **public website, CRM, client portal, authentication, authorization, tenant isolation, file
handling, integrations, worker and production infrastructure.**

Effect on the plan: CRM plan Revision 3.1 (sections 18.1 and 20.4) lists "external tenant-isolation review closed" inside
milestone 1.8 and Phase 1 acceptance. Under the owner's decision the formal closure happens at the final assessment, before
launch, which is **after** the restricted internal pilot (1.7) and **before** any client is invited. The plan text has **not**
been changed: the proposed wording is in section 9 and needs the owner's approval before it is applied.

## 2. What the reviewer is independent of

- Not a member of, employed by, or paid through a party that wrote the code or runs the infrastructure being assessed (this includes the AI assistant that implements the project, and any subcontractor who builds features).
- No financial interest in the outcome of the review beyond the fee. Any prior work for Webly Tech is disclosed.
- The reviewer reports to the owner directly; findings are not edited by the implementers before the owner sees them.

## 3. Reviewer requirements (criteria for the owner to apply; no firm or person is named)

| # | Requirement | Why it matters here |
|---|---|---|
| R1 | Demonstrated web-application and API penetration-testing practice using a recognised methodology (for example OWASP ASVS and WSTG; **VERIFY** the version they use) | Public site, CRM and portal are web apps |
| R2 | Experience reviewing **multi-tenant** authorization and isolation, including row-level security in PostgreSQL and composite-key designs | The core risk of the CRM (plan sections 5 and 15B; tests T1 to T12) |
| R3 | Experience with Next.js App Router and React Server Components, **Server Actions as public endpoints**, route handlers and cookie sessions | Every `"use server"` export is a public endpoint (project rule); the framework is new (Next 16) |
| R4 | Authentication review: password storage, session handling, MFA (TOTP and recovery codes), invitation and reset flows, enumeration and rate limiting | Plan 15B.8 |
| R5 | File upload and download review: private storage, signed URLs, malware-scanning decision, content-type handling | Phase 3, decision U11 |
| R6 | Third-party integration review: OAuth flows, webhook signature verification, token storage and encryption, scope minimisation (Meta and Google, later phases) | Phases 7 and 8 |
| R7 | Background-worker review: job isolation by tenant, duplicate-execution safety, leases and locks, secrets handling | Plan 3A and 15B.3 |
| R8 | Cloud and hosting configuration review for the chosen providers: TLS, headers, network exposure, database access, secrets, backups, logging | Production infrastructure is in scope; provider unknown until U1, U5, U9 |
| R9 | Written, reproducible reports: severity per finding (stated scale, for example CVSS plus business impact), evidence, steps to reproduce, remediation advice, and an executive summary | Gate evidence |
| R10 | **Retesting of fixes is included** (or priced explicitly) and the reviewer will issue a **written sign-off or a written list of open findings** | Required by CR-1 |
| R11 | Willing to sign a confidentiality agreement and to work under written rules of engagement; handles test data and any exposed secrets responsibly; states where findings and evidence are stored and for how long | Section 6 |
| R12 | Availability for three engagements: early scoping, targeted reviews on short notice, and a final assessment inside an agreed window | Section 5 |
| R13 | Professional liability or equivalent insurance, and the legal entity that contracts (owner and legal adviser to confirm what is acceptable) | Contract |
| R14 | References or sample (redacted) reports that the owner can inspect | Quality check |

Selection: the owner scores candidates against R1 to R14 and records who scored and why (decision record, with date). Cost,
timeline and the contracting party are outside this document.

## 4. Scope to agree in Phase 0 (what the reviewer will receive and test)

Everything below is the proposal for the written scope. State of each surface **today** (verified in the repository):

| Surface | Exists today? | Testable when | Notes for the scope document |
|---|---|---|---|
| Public website (`/`, services, work, about, contact, privacy) | Yes | Any time (preview) | Headers and CSP, inquiry endpoint abuse protection, client-side storage rules, third-party scripts (none) |
| Inquiry endpoint and email/webhook delivery | Yes (never run against a live email provider) | After the preview has a sending domain | Rate limiting depends on correct client-IP handling for the host (`client-ip.ts`) |
| Existing CRM (leads, tasks, proposals, portfolio CMS, settings, users, audit, export) | Yes (ADMIN and MEMBER roles) | Any time on staging | Own DB sessions and scrypt passwords; Server Actions; CSV export; the baseline before the multi-tenant redesign |
| Authentication and sessions | Yes (staff); MFA not built | Staff now; MFA from milestone 1.1 | |
| Authorization (capabilities) | Partly (two roles) | Capability engine from 1.1 | Authorization inventory (plan 15B.5) |
| Tenant isolation | **Not built** | From 1.1 onward (T1 to T12) | The reviewer should review the **design** early and the **implementation** at targeted stages |
| Client portal | **Not built** | From 1.6 | Field-whitelisted views, entitlements |
| File handling | Minimal (portfolio media presigned upload if storage is configured) | Phase 3 for private client files | |
| Integrations (Meta, Google, others) | **Not built** | Phases 7 and 8 | Third-party platforms are **out of scope for active testing** (see rules of engagement) |
| Worker | **Not built** | From 1.5 | |
| Production infrastructure | **Not provisioned** | After W2 and 1.7 | Hosting, database, DNS and TLS, email domain, monitoring, backups, secrets |

Materials the reviewer receives: architecture and the CRM plan (sections 3A, 5, 15B, 16), the tenant test catalogue (15B.9),
the authorization inventory, data-flow and data-inventory documents (`docs/PRIVACY-DATA-INVENTORY.md`), source access under NDA, a list of
secrets and where they live (names only), and the known-issues list.

## 5. Targeted reviews during development (proposal; the owner confirms the set)

| Review | Trigger | Focus |
|---|---|---|
| T-A Design review | Before Phase 1 implementation starts, with the engagement | Tenant model, five isolation layers, authorization registry, migration plan for existing leads and roles (15B.1 to 15B.4), threat model |
| T-B Authentication and tenant core | After milestone 1.1 (and 1.2 for invitations and reset) | MFA enrolment and recovery, break-glass, capability engine, repository scoping tripwire, composite keys, the mutation canary |
| T-C Worker and jobs | After milestone 1.5 | Tenant-aware jobs, leases, secrets, alert independence |
| T-D Portal | After milestone 1.6 | Portal authorization and field whitelists, cookie scope (U7), CSP |
| T-E Files | After Phase 3 | Private storage, signed downloads, scanning |
| T-F Integrations | After the first Meta or Google connection (Phases 7 and 8) | Token storage and rotation, webhook verification, scope |
| T-G Pilot readiness | Before milestone 1.7 (restricted internal pilot) | Entry conditions PG-1 to PG-9 in the roadmap, production configuration |

## 6. Rules of engagement the owner should require (draft; legal adviser to review)

- Written **authorization** naming the reviewer, the targets, the environments, the time window and the test accounts. Nothing outside the named targets is touched.
- **Environment:** staging for targeted reviews; the production-equivalent environment for the final assessment; **test tenants and test accounts only; no real client data** at any point.
- **Third-party systems** (Meta, Google, email provider, hosting provider infrastructure) are not attacked. Integration review is of **our** handling (tokens, scopes, signatures, errors) and uses provider test accounts and sandboxes. Provider terms for security testing are checked first (**VERIFY**).
- **Excluded:** denial-of-service and volumetric load testing; social engineering of staff or clients unless separately agreed; physical testing.
- **Stop conditions:** the reviewer stops and reports immediately on discovering exposed real personal data or a critical live exposure; there is a named contact reachable during testing.
- **Secrets and evidence** are stored encrypted by the reviewer, shared only with the owner, and securely deleted by an agreed date.
- Disclosure: findings stay confidential to the owner until fixed; no public disclosure by the reviewer without written consent.

## 7. Finding handling and sign-off criteria (proposal for the owner to accept)

| Severity | Release rule |
|---|---|
| Critical | Must be fixed and retested before the **restricted pilot** if it touches pilot scope, and always before launch |
| High | **Must be fixed and retested before launch** (CR-1) |
| Medium | Fix before launch, or the owner accepts the risk **in writing** with a dated remediation plan |
| Low and informational | Tracked; fixed or accepted by the owner |

Sign-off: a written statement from the reviewer, dated, naming the commit or release identifier assessed, the environment,
the scope, the findings (all closed or explicitly accepted), the retest dates, and any limits of the assessment. A new code
change after the assessed release identifier requires the reviewer's judgement on whether a delta review is needed. The
sign-off is evidence for gates LG-C14 and LG-X4 and is stored with the release record.

## 8. Pre-engagement checklist (all items open)

- [ ] Owner names who manages the engagement and who may authorize testing
- [ ] Budget and timeline range set by the owner (no figure proposed here)
- [ ] Legal adviser reviews the NDA, the authorization letter and the data-handling terms (U4)
- [ ] Candidate list built (the owner sources it; criteria R1 to R14)
- [ ] Request for proposal sent **by the owner** with sections 3 to 7 as the brief (no project material shared before an NDA)
- [ ] Selection decision recorded with scoring
- [ ] Scope document agreed and signed (section 4)
- [ ] Schedule: T-A at engagement; later reviews pencilled against the milestone plan; final assessment window reserved for the dress rehearsal
- [ ] Staging environment and test accounts plan agreed (needs U5 and U9)

## 9. Proposed plan wording for CR-1 (NOT applied; requires the owner's approval to edit the plan)

Plan 18.1 (milestone 1.8) and 20.4 (Phase 1 acceptance) would change from "external tenant-isolation review closed" to, in
substance: "targeted tenant-isolation reviews completed at the agreed stages with no open critical or high findings; the
final independent assessment of the combined release candidate is closed (findings resolved, retested, written sign-off)
**before any client invitation and before launch**, as a launch gate (LG-C14) rather than a Phase 1 acceptance item." No decision
is added or removed; the plan stays authoritative until then.
