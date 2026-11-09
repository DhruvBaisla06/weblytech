# Integrations: inquiries, CRM and analytics

The site has no database or CMS. Project briefs go through one small server endpoint, `POST /api/inquiry`
(`src/app/api/inquiry/route.ts`), which validates them and forwards them to the channels you configure.
All secrets are server-side environment variables. None use the `NEXT_PUBLIC_` prefix, so none reach the browser.

## 1. Inquiry delivery

| Channel | Variables | Notes |
|---|---|---|
| Email (Resend) | `RESEND_API_KEY`, `INQUIRY_EMAIL_TO`, `INQUIRY_EMAIL_FROM` | Plain-text email, `Reply-To` set to the visitor |
| Webhook / CRM | `INQUIRY_WEBHOOK_URL`, optional `INQUIRY_WEBHOOK_SECRET` | JSON POST, optionally HMAC-signed |

Configure either or both. Every configured channel receives each inquiry.

**What the visitor sees**

| Situation | Response | UI |
|---|---|---|
| No channel configured | `200 { delivered: false, mode: "demo" }` | "Your brief is complete, but was not sent" |
| At least one channel accepted | `200 { delivered: true, reference }` | Success with reference, e.g. `WT-MH2K3J9A-4F1C` |
| Every configured channel failed | `502` | Error, answers kept, "Try again". Never a success message |

### Email with Resend
1. Create a Resend account and verify your sending domain.
2. Create an API key with "sending" permission.
3. Set `RESEND_API_KEY`, `INQUIRY_EMAIL_TO=hello@yourdomain.com`, `INQUIRY_EMAIL_FROM="Webly Tech <inquiries@yourdomain.com>"`.
4. Submit a test brief and check the inbox. The email subject contains the reference ID.

To use another provider (Postmark, SES, SendGrid), add a channel in `src/lib/server/delivery.ts`. It is one object with
`configured()` and `send()`.

### CRM or automation webhook
Point `INQUIRY_WEBHOOK_URL` at your CRM's inbound webhook, or at a Zapier/Make/n8n scenario that creates the contact and deal.

Payload (JSON):

```json
{
  "type": "project_inquiry",
  "reference": "WT-MH2K3J9A-4F1C",
  "summary": "A B2B or SaaS company looking for Growth Lab (Meta Ads) to generate more qualified leads, with a budget of $5k to $15k and a timeline of 1 to 3 months.",
  "departments": ["growth"], "services": ["Meta Ads"],
  "businessType": "B2B or SaaS company", "goal": "Generate more qualified leads",
  "budget": "$5k to $15k", "timeline": "1 to 3 months",
  "description": "…", "existingUrl": "…",
  "name": "…", "email": "…", "company": "…", "phone": "…", "contactMethod": "Email",
  "consent": true, "receivedAt": "2026-10-28T12:00:00.000Z", "source": "www.your-domain.example"
}
```

If `INQUIRY_WEBHOOK_SECRET` is set, verify `X-Webly-Signature: sha256=<hex>` = HMAC-SHA256 of the raw body with the secret.
Your endpoint must return a 2xx within 10 seconds.

## 2. Abuse protection (built in)

| Gate | Behaviour |
|---|---|
| Size | Bodies over 32 KB rejected (413) |
| Origin | Only same-origin browser requests, plus `INQUIRY_ALLOWED_ORIGINS` (403) |
| Rate limit | 5 per 10 min per IP, 3 per hour per email address (429 + `Retry-After`) |
| Honeypot | Hidden field named so browsers never autofill it. If filled, the submission is rejected |
| Time trap | Briefs completed in under 3 seconds are rejected |
| Validation | Full server-side validation with the shared schema; at most 3 links in the description |

The rate limiter is in memory, so it is per server instance. On serverless hosting, add your platform's rate limiting or
WAF rules, or swap the store in `src/lib/server/rate-limit.ts` for Redis/Upstash. If spam gets through, add a CAPTCHA
such as Cloudflare Turnstile and verify its token in the route before delivery.

## 3. Analytics

`track(event, props)` in `src/lib/analytics.ts` is the single hook. Enable it with `NEXT_PUBLIC_ANALYTICS_PROVIDER`:
- `datalayer` pushes `{ event, ...props }` to `window.dataLayer`. Load Google Tag Manager (or similar) yourself, and only after consent.
- `console` logs events, which is useful in development.

Consent is required by default. A non-blocking banner asks once, and the footer's "Privacy settings" reopens it. Events
before consent are dropped. Global Privacy Control counts as "declined". Props that look like personal data are stripped.

| Event | When | Props |
|---|---|---|
| `studio_department_focus` | Department selected in the studio | `department`, `via` |
| `studio_department_enter` | Department route opened from the studio | `department`, `via` |
| `service_page_view` | Service page visit | `service` |
| `portfolio_filter` | Portfolio category changed | `filter` |
| `portfolio_project_view` | Case study opened | `project`, `placeholder` |
| `configurator_step` | A configurator step completed | `step`, `stepLabel` |
| `configurator_completed` | Visitor reached the review step | `departments`, `business`, `goal` |
| `inquiry_submitted` | Server confirmed receipt (or demo mode) | `delivered`, `departments` |
| `inquiry_failed` | Server or network failure | `status` |
| `cta_click`, `studio_intro_skipped`, `consent_updated` | Misc. | small identifiers |

No event ever contains names, emails, phone numbers or free text.

## 4. Before launch
- Configure at least one delivery channel and send a real test brief.
- Set `NEXT_PUBLIC_CONTACT_EMAIL` to a monitored inbox.
- Have `/privacy` reviewed for your jurisdictions, and update it if you add tools.
- If you enable analytics, confirm your tag manager respects the consent decision.
