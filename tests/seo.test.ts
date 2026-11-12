import { afterEach, describe, expect, it, vi } from "vitest";

async function load(env: Record<string, string | undefined>) {
  vi.resetModules();
  for (const k of ["NEXT_PUBLIC_SITE_URL", "VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_ENV"]) vi.stubEnv(k, "");
  for (const [k, v] of Object.entries(env)) if (v !== undefined) vi.stubEnv(k, v);
  return import("@/lib/seo");
}

afterEach(() => vi.unstubAllEnvs());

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

describe("indexability", () => {
  it("never indexes the localhost fallback, even in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({});
    expect(seo.resolveSiteUrl().source).toBe("fallback");
    expect(seo.isIndexable()).toBe(false);
  });

  it("indexes production with a configured domain", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const seo = await load({ NEXT_PUBLIC_SITE_URL: "https://www.your-domain.example", VERCEL_ENV: "production" });
    expect(seo.isIndexable()).toBe(true);
  });

  it("never indexes Vercel preview deployments", async () => {
    const seo = await load({ NEXT_PUBLIC_SITE_URL: "https://www.your-domain.example", VERCEL_ENV: "preview" });
    expect(seo.isIndexable()).toBe(false);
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
