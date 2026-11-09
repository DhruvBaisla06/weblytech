/**
 * Campaign attribution for inquiries (client side). The landing page's UTM
 * parameters, the external referrer's origin and the last page viewed are kept in
 * sessionStorage for this tab only (key "webly:attribution"), so the brief can say
 * which page and campaign brought the visitor. No personal data; cleared when the tab closes.
 */
const KEY = "webly:attribution";
const UTM = ["source", "medium", "campaign", "term", "content"] as const;

type Stored = { utm?: Partial<Record<(typeof UTM)[number], string>>; referrer?: string; landing?: string; last?: string };

/** Call once per page load (site layout). Only the first touch in a tab is kept. */
export function captureAttribution() {
  try {
    if (sessionStorage.getItem(KEY)) return;
    const params = new URLSearchParams(location.search);
    const utm: Stored["utm"] = {};
    for (const k of UTM) {
      const v = params.get(`utm_${k}`);
      if (v) utm[k] = v.slice(0, 120);
    }
    let referrer: string | undefined;
    try {
      const r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.host !== location.host) referrer = r.origin; // origin only, never the full external URL
    } catch {}
    const stored: Stored = { landing: location.pathname };
    if (Object.keys(utm).length) stored.utm = utm;
    if (referrer) stored.referrer = referrer;
    sessionStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Storage unavailable (private mode): attribution is simply omitted.
  }
}

/** Remembers the most recent page other than the contact form (client-side navigation never updates document.referrer). */
export function rememberPage(pathname: string) {
  if (pathname === "/contact") return;
  try {
    const stored = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Stored;
    sessionStorage.setItem(KEY, JSON.stringify({ ...stored, last: pathname.slice(0, 200) }));
  } catch {}
}

/** Attribution sent with an inquiry: the page the visitor came from, plus first-touch campaign data. */
export function readAttribution(): { sourcePath?: string; referrer?: string; utm?: Stored["utm"] } {
  let stored: Stored = {};
  try {
    stored = JSON.parse(sessionStorage.getItem(KEY) ?? "{}") as Stored;
  } catch {}
  // The page that sent the visitor to the form, e.g. /services/growth-lab; the form itself when opened directly.
  return { sourcePath: stored.last ?? stored.landing ?? location.pathname, referrer: stored.referrer, utm: stored.utm };
}
