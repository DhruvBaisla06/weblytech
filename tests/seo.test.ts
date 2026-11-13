import { afterEach, describe, expect, it, vi } from "vitest";

/** Every variable the indexing decision reads is cleared first, so a test only sees what it sets. */
async function load(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const k of ["NEXT_PUBLIC_SITE_URL", "VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_ENV", "SITE_INDEXING"]) vi.stubEnv(k, "");
  for (const [k, v] of Object.entries(env)) if (v !== undefined) vi.stubEnv(k, v);
  return import("@/lib/seo");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock("@/lib/server/portfolio");
});

const DOMAIN = "https://www.weblytech.in";

describe("site URL resolution", () => {
  it("uses NEXT_PUBLIC_SITE_URL and normalises it to an origin", async () => {
    const seo = await load({ NEXT_PUBLIC_SITE_URL: "https://www.your-domain.example/some/path/" });
    expect(seo.resolveSiteUrl()).toEqual({ url: new URL("https://www.your-domain.example"), source: "env" });
  });

  it("falls back to the Vercel production domain", async () => {
    const seo = await load({ VERCEL_PROJECT_PRODUCTION_URL: "webly-tech.vercel.app" });
    expect(seo.siteUrl().toString()).toBe("https://webly-tech.vercel.app/");
  });

  it("rejects invalid or non-https production URLs with a clear error", async () => {
    expect((await load({ NEXT_PUBLIC_SITE_URL: "not a url" })).resolveSiteUrl).toThrow(/valid absolute URL/);
    expect((await load({ NEXT_PUBLIC_SITE_URL: "http://www.your-domain.example" })).resolveSiteUrl).toThrow(/https/);
  });
});

describe("indexability (launch is not authorised unless SITE_INDEXING=enabled)", () => {
  it("never indexes the localhost fallback, even in production and even if indexing is enabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({});
    expect(seo.resolveSiteUrl().source).toBe("fallback");
    expect(seo.isIndexable()).toBe(false);
    vi.stubEnv("NODE_ENV", "production");
    expect((await load({ SITE_INDEXING: "enabled" })).isIndexable()).toBe(false);
  });

  it("is OFF by default on a production deployment with the real domain configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({ NEXT_PUBLIC_SITE_URL: DOMAIN, VERCEL_ENV: "production" });
    expect(seo.isIndexable()).toBe(false);
    expect(seo.indexingStatus().reason).toMatch(/SITE_INDEXING is not set to "enabled"/);
    expect(seo.robotsDirective()).toEqual({ index: false, follow: false });
  });

  it("is OFF on Vercel production that only has Vercel's automatic production URL", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({ VERCEL_PROJECT_PRODUCTION_URL: "webly-tech.vercel.app", VERCEL_ENV: "production" });
    expect(seo.isIndexable()).toBe(false);
  });

  it("is ON only with SITE_INDEXING=enabled, the production deployment and an explicit domain", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({ NEXT_PUBLIC_SITE_URL: DOMAIN, VERCEL_ENV: "production", SITE_INDEXING: "enabled" });
    expect(seo.isIndexable()).toBe(true);
    expect(seo.robotsDirective()).toEqual({ index: true, follow: true });
  });

  it("stays OFF when enabled but the domain is only Vercel's automatic URL", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({ VERCEL_PROJECT_PRODUCTION_URL: "webly-tech.vercel.app", VERCEL_ENV: "production", SITE_INDEXING: "enabled" });
    expect(seo.isIndexable()).toBe(false);
    expect(seo.indexingStatus().reason).toMatch(/NEXT_PUBLIC_SITE_URL is not set/);
  });

  it("accepts only the approved value: anything else keeps indexing off", async () => {
    vi.stubEnv("NODE_ENV", "production");
    for (const value of ["true", "1", "yes", "on", "enable", "enabled-soon", "disabled", ""]) {
      const seo = await load({ NEXT_PUBLIC_SITE_URL: DOMAIN, VERCEL_ENV: "production", SITE_INDEXING: value });
      expect(seo.isIndexable(), `SITE_INDEXING="${value}"`).toBe(false);
    }
    for (const value of ["enabled", " enabled ", "ENABLED"]) {
      const seo = await load({ NEXT_PUBLIC_SITE_URL: DOMAIN, VERCEL_ENV: "production", SITE_INDEXING: value });
      expect(seo.isIndexable(), `SITE_INDEXING="${value}"`).toBe(true);
    }
  });

  it("never indexes Vercel preview deployments, even when everything else is enabled", async () => {
    const seo = await load({ NEXT_PUBLIC_SITE_URL: DOMAIN, VERCEL_ENV: "preview", SITE_INDEXING: "enabled" });
    expect(seo.isIndexable()).toBe(false);
    expect(seo.indexingStatus().reason).toMatch(/not the production deployment/);
  });
});

describe("robots.txt, sitemap and meta robots follow the indexing decision (crawling is never blocked site-wide)", () => {
  const mockPortfolio = () => vi.doMock("@/lib/server/portfolio", () => ({ getPortfolio: async () => [{ slug: "example-project" }] }));

  /** True if any rule blocks the whole site (Disallow: /). Only the /api/ endpoints may be disallowed. */
  const blocksWholeSite = (robots: { rules: unknown }) =>
    [robots.rules].flat().some((r) => [(r as { disallow?: string | string[] }).disallow ?? []].flat().some((d) => d === "/"));

  it("OFF (default): meta noindex, nofollow; crawling stays allowed so the tag can be seen; no sitemap, no host; sitemap empty", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({ NEXT_PUBLIC_SITE_URL: DOMAIN, VERCEL_ENV: "production" });
    mockPortfolio();
    const robots = (await import("@/app/robots")).default();
    expect(blocksWholeSite(robots)).toBe(false);
    expect(robots.rules).toEqual([{ userAgent: "*", allow: "/", disallow: ["/api/"] }]);
    expect(robots.sitemap).toBeUndefined();
    expect(robots.host).toBeUndefined();
    expect(await (await import("@/app/sitemap")).default()).toEqual([]);
    expect(seo.robotsDirective()).toEqual({ index: false, follow: false });
  });

  it("OFF, Vercel automatic URL only (switch absent): noindex, nofollow, crawling allowed, empty sitemap, nothing advertised", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({ VERCEL_PROJECT_PRODUCTION_URL: "webly-tech.vercel.app", VERCEL_ENV: "production" });
    mockPortfolio();
    const robots = (await import("@/app/robots")).default();
    expect(seo.robotsDirective()).toEqual({ index: false, follow: false });
    expect(blocksWholeSite(robots)).toBe(false);
    expect(robots.sitemap).toBeUndefined();
    expect(await (await import("@/app/sitemap")).default()).toEqual([]);
  });

  it("OFF, switch enabled but only Vercel's automatic URL: still noindex, nofollow with an empty sitemap (the domain must be explicit)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({ VERCEL_PROJECT_PRODUCTION_URL: "webly-tech.vercel.app", VERCEL_ENV: "production", SITE_INDEXING: "enabled" });
    mockPortfolio();
    const robots = (await import("@/app/robots")).default();
    expect(seo.robotsDirective()).toEqual({ index: false, follow: false });
    expect(robots.sitemap).toBeUndefined();
    expect(robots.host).toBeUndefined();
    expect(await (await import("@/app/sitemap")).default()).toEqual([]);
  });

  it("OFF on a preview deployment: noindex, nofollow, crawling not blocked, no sitemap, even with the switch and the domain set", async () => {
    const seo = await load({ NEXT_PUBLIC_SITE_URL: DOMAIN, VERCEL_ENV: "preview", SITE_INDEXING: "enabled" });
    mockPortfolio();
    const robots = (await import("@/app/robots")).default();
    expect(seo.robotsDirective()).toEqual({ index: false, follow: false });
    expect(blocksWholeSite(robots)).toBe(false);
    expect(robots.sitemap).toBeUndefined();
    expect(await (await import("@/app/sitemap")).default()).toEqual([]);
  });

  it("ON: robots.txt allows crawling, the sitemap lists the canonical domain and the meta tag is index, follow", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({ NEXT_PUBLIC_SITE_URL: DOMAIN, VERCEL_ENV: "production", SITE_INDEXING: "enabled" });
    mockPortfolio();
    const robots = (await import("@/app/robots")).default();
    expect(robots.rules).toEqual([{ userAgent: "*", allow: "/", disallow: ["/api/"] }]);
    expect(blocksWholeSite(robots)).toBe(false);
    expect(robots.sitemap).toBe(`${DOMAIN}/sitemap.xml`);
    expect(robots.host).toBe(DOMAIN);
    const urls = (await (await import("@/app/sitemap")).default()).map((e) => e.url);
    expect(urls).toContain(`${DOMAIN}/`);
    expect(urls).toContain(`${DOMAIN}/about`);
    expect(urls).toContain(`${DOMAIN}/work/example-project`);
    expect(urls.every((u) => u.startsWith(`${DOMAIN}/`))).toBe(true);
    expect(seo.robotsDirective()).toEqual({ index: true, follow: true });
  });
});

describe("pageMetadata share images", () => {
  it("never hard-codes share image URLs (Next serves opengraph-image files at hashed URLs, so a fixed path 404s)", async () => {
    const seo = await load({ NEXT_PUBLIC_SITE_URL: "https://www.your-domain.example" });
    const m = seo.pageMetadata({ title: "Work", path: "/work", description: "A description long enough to be useful." });
    expect(m.openGraph).toBeDefined();
    expect((m.openGraph as { images?: unknown }).images).toBeUndefined();
    expect((m.twitter as { images?: unknown }).images).toBeUndefined();
    expect((m.twitter as { card?: string }).card).toBe("summary_large_image");
  });
});
