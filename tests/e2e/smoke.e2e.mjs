/**
 * Route-level smoke suite (W1, R9): every public route at desktop, tablet and phone size. Read-only, so it is safe to run
 * against a staging preview or production with E2E_BASE_URL.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { launchBrowser, newPage, ROUTES, startServer, VIEWPORTS } from "./helpers.mjs";

let server;
let browser;
before(async () => {
  server = await startServer();
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

const PAGE_FACTS = () => {
  const attr = (sel, a) => document.querySelector(sel)?.getAttribute(a) ?? null;
  const levels = [...document.querySelectorAll("h1,h2,h3,h4")].map((h) => Number(h.tagName[1]));
  let skips = 0;
  for (let i = 1; i < levels.length; i++) if (levels[i] - levels[i - 1] > 1) skips++;
  return {
    title: document.title,
    lang: document.documentElement.lang,
    description: attr('meta[name="description"]', "content"),
    canonical: attr('link[rel="canonical"]', "href"),
    ogTitle: attr('meta[property="og:title"]', "content"),
    ogImage: attr('meta[property="og:image"]', "content"),
    robots: attr('meta[name="robots"]', "content"),
    h1: document.querySelectorAll("h1").length,
    main: document.querySelectorAll("main").length,
    headingSkips: skips,
    imagesWithoutAlt: [...document.querySelectorAll("img")].filter((i) => !i.hasAttribute("alt")).length,
    unnamedControls: [...document.querySelectorAll("button,a")].filter((e) => !(e.textContent || "").trim() && !e.getAttribute("aria-label") && !e.getAttribute("title") && !e.querySelector("img[alt]")).length,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
};

for (const vp of Object.values(VIEWPORTS)) {
  describe(`public routes at ${vp.name} (${vp.viewport.width}x${vp.viewport.height})`, () => {
    for (const [name, route] of ROUTES) {
      it(`${name} (${route}) renders cleanly`, async () => {
        const { ctx, page, problems } = await newPage(browser, vp);
        try {
          const res = await page.goto(server.baseUrl + route, { waitUntil: "load", timeout: 60_000 });
          assert.equal(res?.status(), 200, "HTTP status");
          await page.waitForTimeout(name === "home" ? 4000 : 1200);
          const f = await page.evaluate(PAGE_FACTS);
          assert.ok(f.title && f.title.length > 3, "has a title");
          assert.equal(f.lang, "en", "html lang");
          assert.ok(f.description && f.description.length > 20, "meta description");
          assert.ok(f.canonical, "canonical link");
          assert.ok(f.ogTitle && f.ogImage, "Open Graph title and image");
          assert.equal(f.h1, 1, "exactly one h1");
          assert.equal(f.main, 1, "exactly one main landmark");
          assert.equal(f.headingSkips, 0, "no skipped heading levels");
          assert.equal(f.imagesWithoutAlt, 0, "every image has alt text");
          assert.equal(f.unnamedControls, 0, "every control has an accessible name");
          assert.ok(f.overflow <= 0, `no horizontal overflow (got ${f.overflow}px)`);
          assert.deepEqual(problems, [], "no console errors, warnings or failed requests");
        } finally {
          await ctx.close();
        }
      });
    }
  });
}

describe("site-wide behavior", () => {
  it("unknown URLs return a real 404 page", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      // The first request for an unknown work slug streams a 200 (known Next.js behavior); a plain unknown path is a 404.
      const res = await page.goto(server.baseUrl + "/definitely-not-a-page", { waitUntil: "load" });
      assert.equal(res?.status(), 404);
      assert.ok((await page.locator("h1").count()) === 1);
    } finally {
      await ctx.close();
    }
  });

  it("the CRM is not reachable without a session (redirect to sign-in) and is never indexable", async () => {
    const r = await fetch(server.baseUrl + "/crm", { redirect: "manual" });
    assert.equal(r.status, 307);
    assert.match(r.headers.get("location") ?? "", /\/crm\/login$/);
    const login = await fetch(server.baseUrl + "/crm/login");
    assert.match(login.headers.get("x-robots-tag") ?? "", /noindex/);
  });

  it("security headers are present and no framework banner is sent", async () => {
    const r = await fetch(server.baseUrl + "/");
    for (const h of ["content-security-policy", "strict-transport-security", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy"]) {
      assert.ok(r.headers.get(h), `missing header ${h}`);
    }
    assert.equal(r.headers.get("x-powered-by"), null);
    assert.match(r.headers.get("content-security-policy"), /script-src[^;]*'wasm-unsafe-eval'/, "CSP allows WebAssembly for the model decoder, and nothing broader");
    assert.doesNotMatch(r.headers.get("content-security-policy"), /'unsafe-eval'/);
    assert.match(r.headers.get("content-security-policy"), /connect-src[^;]*blob:/);
  });

  it("robots.txt and sitemap.xml respond, and are consistent with the configured site URL", async () => {
    const robots = await (await fetch(server.baseUrl + "/robots.txt")).text();
    const sitemap = await fetch(server.baseUrl + "/sitemap.xml");
    assert.equal(sitemap.status, 200);
    const xml = await sitemap.text();
    const local = /127\.0\.0\.1|localhost/.test(server.baseUrl);
    if (local) {
      // Without the owner's launch switch the site must be unindexable (noindex on every page, empty sitemap, nothing advertised) but
      // crawlable: robots.txt must NOT block the whole site, or search engines could never read the noindex tag.
      assert.doesNotMatch(robots, /^\s*Disallow:\s*\/\s*$/m, "robots.txt must not block the whole site");
      assert.match(robots, /^\s*Allow:\s*\/\s*$/m);
      assert.doesNotMatch(robots, /Sitemap:/i);
      assert.doesNotMatch(xml, /<loc>/);
    } else {
      assert.match(robots, /Sitemap:/, "production robots.txt points at the sitemap");
      assert.match(xml, /<loc>/, "production sitemap lists pages");
    }
  });
});
