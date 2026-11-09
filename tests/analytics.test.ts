import { afterEach, describe, expect, it, vi } from "vitest";

/** Minimal browser globals: analytics only needs window, localStorage and navigator. */
function fakeBrowser({ gpc = false }: { gpc?: boolean } = {}) {
  const store = new Map<string, string>();
  const dataLayer: unknown[] = [];
  vi.stubGlobal("window", { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) }, dataLayer });
  vi.stubGlobal("navigator", { globalPrivacyControl: gpc });
  return { dataLayer };
}

async function loadAnalytics(env: Record<string, string>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import("@/lib/analytics");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("analytics", () => {
  it("does nothing when no provider is configured", async () => {
    const { dataLayer } = fakeBrowser();
    const a = await loadAnalytics({ NEXT_PUBLIC_ANALYTICS_PROVIDER: "" });
    a.track("service_page_view", { service: "growth" });
    expect(dataLayer).toHaveLength(0);
    expect(a.consentRequired()).toBe(false);
  });

  it("drops events until consent is granted (not queued)", async () => {
    const { dataLayer } = fakeBrowser();
    const a = await loadAnalytics({ NEXT_PUBLIC_ANALYTICS_PROVIDER: "datalayer" });
    a.track("service_page_view", { service: "growth" });
    expect(dataLayer).toHaveLength(0);
    a.setConsent("granted");
    a.track("service_page_view", { service: "content" });
    expect(dataLayer).toEqual([{ event: "consent_updated", consent: "granted" }, { event: "service_page_view", service: "content" }]);
  });

  it("sends nothing after a decline", async () => {
    const { dataLayer } = fakeBrowser();
    const a = await loadAnalytics({ NEXT_PUBLIC_ANALYTICS_PROVIDER: "datalayer" });
    a.setConsent("denied");
    a.track("inquiry_submitted", { delivered: true });
    expect(dataLayer).toHaveLength(0);
  });

  it("treats Global Privacy Control as declined", async () => {
    fakeBrowser({ gpc: true });
    const a = await loadAnalytics({ NEXT_PUBLIC_ANALYTICS_PROVIDER: "datalayer" });
    expect(a.getConsent()).toBe("denied");
  });

  it("strips anything that looks like personal data", async () => {
    const { dataLayer } = fakeBrowser();
    const a = await loadAnalytics({ NEXT_PUBLIC_ANALYTICS_PROVIDER: "datalayer" });
    a.setConsent("granted");
    a.track("inquiry_submitted", { delivered: true, email: "x@y.z", name: "Ada", note: "contact me at x@y.z", departments: "growth" });
    expect(dataLayer.at(-1)).toEqual({ event: "inquiry_submitted", delivered: true, departments: "growth" });
  });

  it("can run without a consent gate only when explicitly configured", async () => {
    const { dataLayer } = fakeBrowser();
    const a = await loadAnalytics({ NEXT_PUBLIC_ANALYTICS_PROVIDER: "datalayer", NEXT_PUBLIC_ANALYTICS_REQUIRE_CONSENT: "false" });
    a.track("service_page_view", { service: "engineering" });
    expect(dataLayer).toHaveLength(1);
  });
});
