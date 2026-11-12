/**
 * Not-found states (B6-T02): unknown and held project slugs must return a real HTTP 404 on the FIRST request as well as later
 * ones, with one clean not-found page (one header, one main, one footer, noindex), identical for unknown and held slugs.
 * Valid project routes and the CRM's parameterised routes must keep working.
 *
 * Each file gets its own production server, so the first request to a slug in this file really is the first request.
 * This depends on `partialPrefetching: false` in next.config.ts: with it on, Next serves the app shell (HTTP 200) for a slug
 * not listed at build time before it can know the project does not exist.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { launchBrowser, newPage, startServer, VIEWPORTS } from "./helpers.mjs";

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

const facts = (page) =>
  page.evaluate(() => ({
    mains: document.querySelectorAll("main").length,
    headers: document.querySelectorAll("body header").length,
    footers: document.querySelectorAll("footer").length,
    h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()),
    noindex: [...document.querySelectorAll('meta[name="robots"]')].some((m) => /noindex/.test(m.content)),
    heading: document.querySelector("#nf-title")?.textContent.trim() ?? null,
  }));

async function visit(vp, path) {
  const { ctx, page, problems } = await newPage(browser, vp);
  try {
    const res = await page.goto(server.baseUrl + path, { waitUntil: "load" });
    await page.waitForTimeout(600);
    return { status: res.status(), ...(await facts(page)), problems };
  } finally {
    await ctx.close();
  }
}

describe("a URL that matches no route", () => {
  for (const vp of [VIEWPORTS.desktop, VIEWPORTS.mobile]) {
    it(`${vp.name}: 404 with one header, one main, one footer and noindex`, async () => {
      const r = await visit(vp, "/no-such-page-" + vp.name);
      assert.equal(r.status, 404);
      assert.deepEqual({ mains: r.mains, headers: r.headers, footers: r.footers }, { mains: 1, headers: 1, footers: 1 });
      assert.deepEqual(r.h1, ["This frame is empty."]);
      assert.ok(r.noindex, "noindex is present");
    });
  }
});

describe("an unknown or held project slug, first request in this server's life", () => {
  // These two run before anything else touches those slugs, so the response really is the first one the server renders.
  it("the very first request for a never-seen slug returns HTTP 404 with noindex", async () => {
    for (const slug of ["first-ever-a", "first-ever-b", "first-ever-c"]) {
      const res = await fetch(`${server.baseUrl}/work/${slug}`);
      assert.equal(res.status, 404, `${slug}: first request status`);
      assert.match(await res.text(), /<meta name="robots" content="noindex"/);
    }
  });

  it("the very first request for a held project returns HTTP 404, the same as an unknown slug", async () => {
    const res = await fetch(`${server.baseUrl}/work/alt-f-coworking`);
    assert.equal(res.status, 404);
    const unknown = await fetch(`${server.baseUrl}/work/first-ever-held-compare`);
    assert.equal(unknown.status, 404);
  });

  for (const vp of [VIEWPORTS.desktop, VIEWPORTS.mobile]) {
    it(`${vp.name}: one clean not-found page, no duplicated header, main or footer`, async () => {
      const r = await visit(vp, "/work/never-seen-" + vp.name);
      assert.deepEqual({ mains: r.mains, headers: r.headers, footers: r.footers }, { mains: 1, headers: 1, footers: 1 }, "single page chrome");
      assert.deepEqual(r.h1, ["This frame is empty."]);
      assert.ok(r.noindex, "noindex is present");
    });
  }

  it("a held record looks exactly like an unknown slug", async () => {
    const held = await visit(VIEWPORTS.desktop, "/work/alt-f-coworking");
    const unknown = await visit(VIEWPORTS.desktop, "/work/never-seen-held-compare");
    for (const k of ["mains", "headers", "footers", "heading", "noindex"]) assert.deepEqual(held[k], unknown[k], k);
    assert.deepEqual(held.h1, unknown.h1);
  });

  it("repeat requests return 404 with the same single-chrome page", async () => {
    await fetch(server.baseUrl + "/work/never-seen-repeat");
    const second = await visit(VIEWPORTS.desktop, "/work/never-seen-repeat");
    assert.equal(second.status, 404);
    assert.deepEqual({ mains: second.mains, headers: second.headers, footers: second.footers }, { mains: 1, headers: 1, footers: 1 });
  });
});

describe("other dynamic routes keep working", () => {
  it("every published project page returns 200 on its first request, with one h1", async () => {
    const archive = await (await fetch(server.baseUrl + "/work")).text();
    const hrefs = [...new Set([...archive.matchAll(/href="(\/work\/[a-z0-9-]+)"/g)].map((m) => m[1]))];
    assert.ok(hrefs.length >= 18, `found ${hrefs.length} project links`);
    for (const href of hrefs) {
      const res = await fetch(server.baseUrl + href);
      assert.equal(res.status, 200, href);
      const html = await res.text();
      assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1, `${href} has one h1`);
    }
  });

  it("CRM routes with parameters still redirect an anonymous visitor to the login page", async () => {
    for (const path of ["/crm/leads/some-id", "/crm/portfolio/some-id", "/crm/portfolio/new", "/crm/leads"]) {
      const res = await fetch(server.baseUrl + path, { redirect: "manual" });
      assert.equal(res.status, 307, `${path} status`);
      assert.match(res.headers.get("location") ?? "", /\/crm\/login/, `${path} location`);
      assert.match(res.headers.get("x-robots-tag") ?? "", /noindex/, `${path} noindex header`);
    }
  });
});
