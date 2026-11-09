/**
 * ANALYTICS INTEGRATION POINT
 * ---------------------------
 * `track(event, props)` is the only way the site emits analytics.
 *
 * Configuration (public env, safe for the client):
 *   NEXT_PUBLIC_ANALYTICS_PROVIDER         "datalayer" (GTM-style window.dataLayer) | "console" | unset (off)
 *   NEXT_PUBLIC_ANALYTICS_REQUIRE_CONSENT  "false" to disable the consent gate (only where the law allows)
 *
 * Privacy rules enforced here:
 *  - Nothing is sent unless a provider is configured.
 *  - When consent is required (default), nothing is sent until the visitor
 *    accepts. Events before consent are DROPPED, not queued.
 *  - Global Privacy Control (navigator.globalPrivacyControl) counts as a refusal.
 *  - Props that look like personal data (keys like email/name/phone, or values
 *    containing "@") are stripped as a safety net. Never pass PII to track().
 */
export type AnalyticsEvent =
  | "studio_department_focus"
  | "studio_department_enter"
  | "studio_intro_skipped"
  | "service_page_view"
  | "portfolio_filter"
  | "portfolio_project_view"
  | "cta_click"
  | "configurator_step"
  | "configurator_completed"
  | "inquiry_submitted"
  | "inquiry_failed"
  | "consent_updated";

type Props = Record<string, string | number | boolean | undefined>;
export type Consent = "granted" | "denied" | "unset";

const provider = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER || "";
const requireConsent = process.env.NEXT_PUBLIC_ANALYTICS_REQUIRE_CONSENT !== "false";
const CONSENT_KEY = "webly:analytics-consent";
const PII_KEY = /(e-?mail|name|phone|tel|address|message|description|company)/i;

const listeners = new Set<() => void>();

export const analyticsConfigured = () => provider !== "";
export const consentRequired = () => analyticsConfigured() && requireConsent;

function gpc(): boolean {
  return typeof navigator !== "undefined" && (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

export function getConsent(): Consent {
  if (typeof window === "undefined") return "unset";
  try {
    const v = window.localStorage.getItem(CONSENT_KEY);
    if (v === "granted" || v === "denied") return v;
  } catch {
    /* storage blocked: treat as unset */
  }
  return gpc() ? "denied" : "unset";
}

export function setConsent(value: "granted" | "denied") {
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch {
    /* storage blocked: the choice applies to this page view only */
  }
  listeners.forEach((l) => l());
  // Record the decision itself only if it was a grant.
  if (value === "granted") track("consent_updated", { consent: "granted" });
}

export function subscribeConsent(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function sanitize(props: Props): Props {
  const clean: Props = {};
  for (const [k, v] of Object.entries(props)) {
    if (PII_KEY.test(k)) continue;
    if (typeof v === "string" && v.includes("@")) continue;
    clean[k] = typeof v === "string" ? v.slice(0, 100) : v;
  }
  return clean;
}

export function track(event: AnalyticsEvent, props: Props = {}) {
  if (typeof window === "undefined" || !provider) return;
  if (requireConsent && getConsent() !== "granted") return;
  try {
    dispatch(event, sanitize(props));
  } catch {
    /* analytics must never break the UI */
  }
}

function dispatch(event: AnalyticsEvent, props: Props) {
  switch (provider) {
    case "datalayer": {
      const w = window as unknown as { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer ?? [];
      w.dataLayer.push({ event, ...props });
      break;
    }
    case "console":
      console.info("[analytics]", event, props);
      break;
    default:
      break;
  }
}
