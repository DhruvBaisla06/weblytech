# Privacy and data inventory

What personal data this website handles. It was checked against the running application on 2026-10-29.
This is a technical inventory to support a **legal review**. It is not legal advice, and it does not certify compliance with
GDPR, UK GDPR, CCPA/CPRA, India's DPDP Act or any other law.

## Verified behaviour

Measured in a browser while visiting every page type, enabling sound and reduced motion, and submitting a brief:

| Check | Result |
|---|---|
| Cookies set on the public site (document or `Set-Cookie`) | **None** |
| Cookies in the CRM (`/crm`, staff only) | One session cookie (`__Host-webly_crm`): HttpOnly, Secure, SameSite=Lax, 7 days; holds a random token whose SHA-256 is stored server-side |
| Third-party hosts contacted by the browser | **None.** Fonts are self-hosted by `next/font`; no CDNs, tags or embeds |
| `localStorage` | `webly:sound`, `webly:motion`; `webly:analytics-consent` only when analytics is enabled |
| `sessionStorage` | `webly:intro-seen`; `webly:attribution` (first-touch UTM tags, external referrer **origin**, landing and last page path: no personal data) |
| Form answers in browser storage | **None.** Answers are held in memory only until sent |

## Personal data inventory

| Data | Source | Purpose | Where it goes | Retention | Status |
|---|---|---|---|---|---|
| Name, email (required); phone, business name, website URL (optional) | Project form | Reply to the inquiry, manage the sales conversation | **CRM database (PostgreSQL)**; team notification email; optional webhook | Until deleted in the CRM | **Retention to confirm** |
| Source page, referrer origin, UTM tags | Browser (sessionStorage), sent with the form | Know which page/campaign brought the inquiry | CRM database | With the lead | Implemented |
| Staff notes, calls, meetings, follow-ups, proposals (values) | CRM users | Sales management | CRM database | With the lead | Implemented |
| Outbound email log (recipient, subject, status, provider id, error) | Server | Prove delivery / retry failures | CRM database | With the lead | Implemented |
| Staff accounts (name, email, scrypt password hash, last sign-in), sessions, audit log | CRM | Access control and accountability | CRM database | Until removed | Implemented |
| Services, business type, goal, budget range, timeline, project description | Project form | Scope the reply | As above | As above | Retention to confirm |
| Consent checkbox (`consent: true`) and timestamp (`receivedAt`) | Project form, server | Record of agreement to be contacted | As above | As above | Confirm the legal basis |
| IP address, email address | Every inquiry request | Rate limiting (abuse protection) | Server memory only | Up to 1 hour; cleared on restart | Implemented |
| IP address, user agent, URL, time | Every request | Hosting logs (security and reliability) | Hosting provider | Provider default | **Confirm with host** |
| Anonymous usage events (page type, configurator step, delivery outcome) | Browser, **only if analytics is enabled and consent given** | Improve the site | Tag manager or analytics vendor | Vendor setting | Off by default |
| Preferences (sound, motion, intro seen, analytics choice) | Browser | Remember settings | Visitor's browser only | Until cleared | Implemented |

Server logs written by the application contain **no personal data**. They hold variable names, inquiry reference IDs and
channel error codes only (see `src/app/api/inquiry/route.ts`).

## Recipients (processors) once configured

| Recipient | When | Data | Notes |
|---|---|---|---|
| Hosting provider (e.g. Vercel) | Always | Form submissions in transit, request logs | Check the data processing agreement and region |
| Database provider (Neon/Supabase/RDS…) | When `DATABASE_URL` is set | All CRM data | Choose the region deliberately (e.g. India); check DPA, encryption at rest, backups |
| Email provider (Resend, if chosen) | When `RESEND_API_KEY` etc. are set | Full brief (team notification); name, reference and summary (prospect confirmation) | Check the DPA and whether processing is US-based (international transfer) |
| Object storage (R2/S3) | When `STORAGE_*` is set | Portfolio media only (no personal data unless images show people) | Model/talent releases for people on camera |
| CRM / automation webhook | When `INQUIRY_WEBHOOK_URL` is set | Full brief | Depends on the tool you choose |
| Analytics vendor | Only if enabled | Anonymous events | Requires updating the notice and the CSP |

## Requires confirmation (owner and legal reviewer)

1. **Data controller identity:** legal business name and address. Set `site.legal` in `src/content/site.ts`.
2. **Privacy contact:** a monitored email (`NEXT_PUBLIC_CONTACT_EMAIL`), or a dedicated privacy address.
3. **Retention:** how long inquiries are kept in the inbox and CRM. Set `site.legal.inquiryRetention`.
4. **Legal basis:** consent versus pre-contractual steps or legitimate interests, depending on jurisdiction.
5. **Processors:** the final named list (host, email, CRM), their DPAs, and any international transfer safeguards.
6. **Applicable law:** which jurisdictions you operate in and serve, and whether extra notices or rights apply (for
   example GDPR Article 13 details, CCPA "notice at collection", or India's DPDP Act notice requirements).
7. **Deletion process:** an admin can delete a lead and all its history in the CRM (audited by reference only);
   also delete it from inboxes and any webhook destination. Confirm who handles requests and the response deadline.
8. **Server log retention:** the hosting provider's log retention period.

Until items 1, 3 and 5 are filled in, `/privacy` shows visible amber "to be confirmed" flags and a "Draft for legal
review" badge. Do not remove the badge without a qualified review.

## Preview-readiness review (2026-10-29)

The notice at `/privacy` describes the CRM, the confirmation email, staff-only cookies and attribution accurately. It still
shows these amber "to be confirmed" flags, because the information was **not supplied and has not been invented**:

| Missing item | Why it matters | Who supplies it | Where it goes |
|---|---|---|---|
| Legal business name | Identifies who is responsible for the data | Owner | `site.legal.entityName` |
| Registered/business address | Required contact detail in most notices | Owner | `site.legal.address` |
| Inquiry retention period | Notices must say how long data is kept; also drives a deletion routine | Owner + legal adviser | `site.legal.inquiryRetention` |
| Named processors and countries | Hosting (e.g. Vercel), database provider and region, Resend; likely processing outside India | Owner, after choosing providers | Privacy page "Where it goes" |
| Hosting log retention | Logs contain IP addresses | Hosting provider's documentation | Privacy page |

Further gaps found in this review (not yet flagged on the page; decide with your adviser):

1. **Privacy contact that is actually monitored.** The notice now tells visitors to email `contact@weblytech.in` (the owner-approved,
   shared-monitored address, OD-02; it reads the same resolved contact as the footer). Before launch, send a test message and confirm it
   arrives and is read: a privacy request sent to a dead inbox is a compliance failure. A database seeded earlier may still hold the old
   address, so update CRM → Settings (`docs/DEPLOYMENT.md`, "Contact details and CRM Settings").
2. **Named person for privacy questions or grievances.** Indian law (DPDP Act 2023 and its rules) and GDPR, where it
   applies, expect a contact who can answer data questions. Whether a named officer is required depends on your
   classification. Confirm with counsel.
3. **Legal basis wording** for consent versus a request to be contacted, and how to withdraw consent (today: by email).
4. **International transfers:** state where each processor stores data once providers and regions are chosen.
5. **Children:** the site is not aimed at children. Confirm whether the notice should say so.
6. **Breach procedure:** who is told, and how, if the CRM database or an inbox is compromised (internal, not public).
7. **Staff access policy:** who may hold CRM accounts; accounts are created by admins and every sign-in is logged.

Do not remove the "Draft for legal review" badge until a qualified reviewer has approved the text.

## When this must be updated
Update this inventory, `/privacy` and `next.config.ts` (the CSP) whenever you add analytics or tag managers, ad pixels,
chat widgets, embedded video or maps, newsletter sign-up, or a new form.
