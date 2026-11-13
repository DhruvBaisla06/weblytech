/**
 * Indexing gate (B6 OD-01): a production build WITHOUT SITE_INDEXING must tell search engines not to index anything, while
 * still letting them crawl so they can read that instruction: meta robots "noindex, nofollow" on every public page,
 * a robots.txt that does NOT block the whole site and advertises no sitemap or host, and an empty sitemap. (Blocking the whole
 * site would hide the noindex tag from search engines that already know the site.) The suite builds nothing itself: it
 * checks the build it is given (`npm run build`, no SITE_INDEXING).
 *
 * These checks only make sense for a local server, which is how the suite normally runs. Against a deployment (E2E_BASE_URL)
 * they are skipped, because a deployment is allowed to be indexable once the owner has authorised launch.
 *
 * The ON side (SITE_INDEXING=enabled with an explicit domain on a production deployment) cannot be switched at run time,
 * because robots and metadata are fixed at build time; it is covered by tests/seo.test.ts and by the manual
 * isolated-build check recorded in docs/PROGRESS.md.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { launchBrowser, newPage, ROUTES, startServer, VIEWPORTS } from "./helpers.mjs";

const local = !process.env.E2E_BASE_URL || /127\.0\.0\.1|localhost/.test(process.env.E2E_BASE_URL);
let server;
let browser;
before(async () => {
  if (!local) return;
  server = await startServer();
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

describe("indexing is off unless the owner enables it", { skip: !local && "only for a local server" }, () => {
  for (const [name, path] of ROUTES) {
    it(`${name} (${path}) emits noindex, nofollow`, async () => {
      const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
      await page.goto(server.baseUrl + path, { waitUntil: "load" });
      const robots = await page.locator('meta[name="robots"]').evaluateAll((m) => m.map((x) => x.content));
      assert.deepEqual(robots, ["noindex, nofollow"], `${path} robots meta`);
      await ctx.close();
    });
  }

  it("robots.txt lets crawlers read the pages (so they see noindex) and advertises neither a sitemap nor a host", async () => {
    const txt = await (await fetch(server.baseUrl + "/robots.txt")).text();
    assert.match(txt, /User-Agent: \*/i);
    assert.doesNotMatch(txt, /^\s*Disallow:\s*\/\s*$/m, "the whole site is not blocked");
    assert.match(txt, /^\s*Allow:\s*\/\s*$/m);
    assert.match(txt, /^\s*Disallow:\s*\/api\/\s*$/m, "only the API endpoints are excluded");
    assert.doesNotMatch(txt, /Sitemap:/i);
    assert.doesNotMatch(txt, /Host:/i);
  });

  it("every public page can be fetched by a crawler and carries the noindex tag in its HTML (not only after scripts run)", async () => {
    for (const [, path] of ROUTES) {
      const res = await fetch(server.baseUrl + path, { headers: { "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" } });
      assert.equal(res.status, 200, `${path} status for a crawler`);
      assert.match(await res.text(), /<meta name="robots" content="noindex, nofollow"/, `${path} noindex in the server HTML`);
    }
  });

  it("the sitemap is empty", async () => {
    const res = await fetch(server.baseUrl + "/sitemap.xml");
    assert.equal(res.status, 200);
    assert.doesNotMatch(await res.text(), /<loc>/);
  });

  it("no canonical or share link points at the live domain while indexing is off and no domain is configured", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
    const html = await page.content();
    assert.doesNotMatch(html, /<link rel="canonical" href="https:\/\/(www\.)?weblytech\.in/);
    await ctx.close();
  });
});
