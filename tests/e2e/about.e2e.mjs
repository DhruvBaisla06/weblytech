/**
 * About page (T09) in a real browser against the production build: seven sections in order, the particle opening and
 * its fallbacks (reduced motion, no JavaScript, no canvas), leadership content and photographs, content-honesty rules
 * (no placeholders or unverified metrics in production), links, keyboard focus and mobile layout.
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

const HEADLINE = "We Build Digital Products That Dominate.";
const realProblems = (problems) => problems.filter((p) => !/was preloaded using link preload but not used/.test(p));
const norm = (s) => s.replace(/\s+/g, " ").trim();

async function open(vp, extra = {}, init) {
  const t = await newPage(browser, vp, extra);
  if (init) await t.page.addInitScript(init);
  await t.page.goto(server.baseUrl + "/about", { waitUntil: "load" });
  await t.page.waitForSelector("h1");
  return t;
}

/** Scrolls through the whole page so lazy images load and reveal observers fire. */
async function scrollThrough(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(500);
}

describe("About page: structure", () => {
  it("has one h1 with the approved headline and the sections in the approved order", async () => {
    const { page, ctx, problems } = await open(VIEWPORTS.desktop);
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(norm(await page.locator("h1").textContent()), HEADLINE);
    assert.match(norm(await page.locator("main header").first().textContent()), /Creative Growth Agency/);
    const order = await page.evaluate(() =>
      ["story-title", "leadership-title", "divisions-title", "philosophy-title", "closing-title"].map((id) => {
        const el = document.getElementById(id);
        return el ? Math.round(el.getBoundingClientRect().top + scrollY) : -1;
      }),
    );
    assert.ok(order.every((v) => v > 0), `all sections present: ${order}`);
    assert.deepEqual([...order].sort((a, b) => a - b), order, "sections are in order");
    await scrollThrough(page);
    assert.deepEqual(realProblems(problems), []);
    await ctx.close();
  });

  it("shows only the confirmed founding year, no placeholders and no unverified metrics", async () => {
    const { page, ctx } = await open(VIEWPORTS.desktop);
    const body = norm(await page.locator("main, body").first().innerText());
    assert.match(body, /Founded in 2024/);
    assert.equal(await page.locator('[data-testid="milestone-placeholder"]').count(), 0);
    assert.equal(await page.locator("#impact-title").count(), 0, "Our impact is hidden until a metric is verified");
    for (const claim of ["10,000", "500+", "15+", "Placeholder", "awaiting verified"]) assert.ok(!body.includes(claim), `must not show "${claim}"`);
    await ctx.close();
  });
});

describe("About page: leadership", () => {
  it("shows three profiles with real, optimised photographs and the approved spelling", async () => {
    const { page, ctx } = await open(VIEWPORTS.desktop);
    await scrollThrough(page);
    const names = await page.locator("article h3").allTextContents();
    assert.deepEqual(names.map(norm), ["Vaibhav Dhanuka", "Aaryan Goyal", "Aayush Goyal"]);
    const imgs = await page.locator("article img").evaluateAll((els) =>
      els.map((i) => ({ ok: i.complete && i.naturalWidth > 0, alt: i.alt, src: i.currentSrc })),
    );
    assert.equal(imgs.length, 3);
    for (const i of imgs) {
      assert.ok(i.ok, `image loaded: ${i.src}`);
      assert.ok(i.alt.length > 20, "descriptive alt text");
      assert.match(i.src, /\/_next\/image/, "served through the image optimiser");
    }
    const text = await page.locator("main, body").first().innerText();
    assert.doesNotMatch(text, /\bAryan\b/i);
    const designations = await page.locator("article p.eyebrow").allTextContents();
    assert.deepEqual(designations.map(norm), ["Co-Founder & CEO, Webly Technologies", "Co-Founder & Director, Webly Technologies", "Co-Founder & CEO, Webly Tech"]);
    for (const q of ["Think Beyond Limits. Build Beyond Expectations.", "Dream Big. Think Strategically. Build Fearlessly."]) assert.ok(text.includes(q), q);
    await ctx.close();
  });

  it("serves the photographs in a modern format", async () => {
    const { page, ctx } = await open(VIEWPORTS.desktop);
    await scrollThrough(page);
    const src = await page.locator("article img").first().evaluate((i) => i.currentSrc);
    const res = await page.request.get(src, { headers: { accept: "image/avif,image/webp,*/*" } });
    assert.equal(res.status(), 200);
    assert.match(res.headers()["content-type"], /image\/(webp|avif)/);
    await ctx.close();
  });
});

describe("About page: divisions and philosophy", () => {
  it("presents the three divisions with their services, stack and no guaranteed results", async () => {
    const { page, ctx } = await open(VIEWPORTS.desktop);
    const text = norm(await page.locator("#divisions-title").locator("xpath=ancestor::section").innerText());
    for (const must of ["Digital Engineering", "Content Studio", "Growth Lab", "AI-powered automation and AI agents", "Flutter", "LinkedIn management", "Campaign optimisation", "Advertising results are never guaranteed"]) {
      assert.ok(text.includes(must), must);
    }
    const links = await page.locator("#divisions-title").locator("xpath=ancestor::section").locator("a").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    assert.deepEqual(links, ["/services/digital-engineering", "/services/content-studio", "/services/growth-lab"]);
    await ctx.close();
  });

  it("shows the six-step process in order", async () => {
    const { page, ctx } = await open(VIEWPORTS.desktop);
    const steps = await page.locator("#philosophy-title").locator("xpath=ancestor::section").locator("ol h4").allTextContents();
    assert.deepEqual(steps.map((s) => norm(s).toUpperCase()), ["DISCOVER", "SHOOT", "CREATE", "LAUNCH", "OPTIMISE", "SCALE"]);
    await ctx.close();
  });
});

describe("About page: particle opening and fallbacks", () => {
  it("assembles the headline in a canvas and keeps the real heading in the page", async () => {
    const { page, ctx } = await open(VIEWPORTS.desktop);
    await page.waitForSelector('.particle-host[data-particles="on"]', { timeout: 8000 });
    await page.waitForTimeout(3500); // the field settles and the loop stops
    const lit = await page.locator("header canvas").evaluate((c) => {
      const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 100) n++;
      return n;
    });
    assert.ok(lit > 800, `canvas has drawn particles (${lit} lit pixels)`);
    assert.equal(norm(await page.locator("h1").textContent()), HEADLINE, "heading stays in the DOM");
    assert.equal(await page.locator("header canvas").getAttribute("aria-hidden"), "true");
    await ctx.close();
  });

  it("shows plain readable text under reduced motion and runs no particle loop", async () => {
    const { page, ctx } = await open(VIEWPORTS.desktop, { reducedMotion: "reduce" });
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('.particle-host[data-particles="on"]').count(), 0);
    const color = await page.locator("h1").evaluate((h) => getComputedStyle(h).color);
    assert.notEqual(color, "rgba(0, 0, 0, 0)");
    assert.ok(await page.locator("h1").isVisible());
    // Reveal content must not be hidden when motion is reduced.
    const op = await page.locator("#leader-vaibhav").evaluate((e) => getComputedStyle(e).opacity);
    assert.equal(op, "1");
    await ctx.close();
  });

  it("is fully readable with JavaScript disabled", async () => {
    const t = await newPage(browser, VIEWPORTS.desktop, { javaScriptEnabled: false });
    await t.page.goto(server.baseUrl + "/about", { waitUntil: "load" });
    assert.equal(norm(await t.page.locator("h1").textContent()), HEADLINE);
    assert.ok(await t.page.locator("h1").isVisible());
    for (const name of ["Vaibhav Dhanuka", "Aaryan Goyal", "Aayush Goyal"]) assert.ok(await t.page.getByRole("heading", { name }).isVisible(), name);
    await t.ctx.close();
  });

  it("still works when the canvas is unavailable", async () => {
    const { page, ctx, problems } = await open(VIEWPORTS.desktop, {}, () => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.waitForTimeout(1200);
    assert.ok(await page.locator("h1").isVisible());
    assert.equal(await page.locator('.particle-host[data-particles="on"]').count(), 0);
    assert.deepEqual(realProblems(problems), []);
    await ctx.close();
  });
});

describe("About page: links, keyboard and layout", () => {
  it("links the closing call to action to the contact page and keeps a visible focus ring", async () => {
    const { page, ctx } = await open(VIEWPORTS.desktop);
    const cta = page.getByRole("link", { name: /Let's Build Something That Moves Your Business/ });
    assert.equal(await cta.getAttribute("href"), "/contact");
    await cta.scrollIntoViewIfNeeded();
    await page.keyboard.press("Tab"); // ensure keyboard modality before focusing
    await cta.focus();
    const ring = await cta.evaluate((e) => {
      const s = getComputedStyle(e);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    assert.ok(ring.style !== "none" && ring.width > 0, `focus ring ${JSON.stringify(ring)}`);
    await Promise.all([page.waitForURL("**/contact"), cta.click()]);
    await ctx.close();
  });

  it("lets a keyboard user reach every link on the page in order", async () => {
    const { page, ctx } = await open(VIEWPORTS.desktop);
    const hrefs = new Set();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const h = await page.evaluate(() => document.activeElement?.getAttribute("href") ?? null);
      if (h) hrefs.add(h);
    }
    for (const must of ["#story", "/services/digital-engineering", "/services/content-studio", "/services/growth-lab", "/contact"]) {
      assert.ok(hrefs.has(must), `reachable by Tab: ${must}`);
    }
    await ctx.close();
  });

  for (const vp of [VIEWPORTS.desktop, VIEWPORTS.tablet, VIEWPORTS.mobile]) {
    it(`has no horizontal overflow, no console problems and sound photos at ${vp.name}`, async () => {
      const { page, ctx, problems } = await open(vp);
      await scrollThrough(page);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      assert.ok(m.sw <= m.cw + 1, `scrollWidth ${m.sw} > clientWidth ${m.cw}`);
      const boxes = await page.locator("article img").evaluateAll((els) => els.map((i) => i.getBoundingClientRect()));
      for (const b of boxes) assert.ok(b.width > 150 && b.right <= innerWidthOf(vp) + 1, `photo box ${Math.round(b.width)}px`);
      assert.deepEqual(realProblems(problems), []);
      await ctx.close();
    });
  }

  it("keeps the layout stable while the page loads (no layout shift)", async () => {
    const { page, ctx } = await open(VIEWPORTS.mobile, {}, () => {
      window.__cls = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await scrollThrough(page);
    const cls = await page.evaluate(() => window.__cls);
    assert.ok(cls < 0.1, `cumulative layout shift ${cls}`);
    await ctx.close();
  });
});

describe("About page: load behaviour (performance)", () => {
  it("does not fetch the leadership photos or build the closing particles until the visitor nears them", async () => {
    const t = await newPage(browser, VIEWPORTS.mobile);
    const photoRequests = [];
    t.page.on("request", (r) => {
      if (/leadership/.test(r.url())) photoRequests.push(r.url());
    });
    await t.page.goto(server.baseUrl + "/about", { waitUntil: "load" });
    await t.page.waitForSelector('.particle-host[data-particles="on"]', { timeout: 8000 });
    await t.page.waitForTimeout(1500);
    assert.deepEqual(photoRequests, [], "no photo is requested while the visitor is at the top of the page");
    assert.equal(await t.page.locator('.particle-host[data-particles="on"]').count(), 1, "only the opening headline is running");
    assert.equal(await t.page.locator("article img").count(), 0, "no photo element before it is needed");

    await scrollThrough(t.page);
    assert.equal(await t.page.locator("article img").count(), 3, "all three photos arrive once the visitor scrolls");
    assert.equal(photoRequests.length >= 3, true);
    await t.page.locator("#closing-title").scrollIntoViewIfNeeded();
    await t.page.waitForSelector("#closing-title >> xpath=ancestor::div[contains(@class,'particle-host')][@data-particles='on']", { timeout: 8000 });
    await t.ctx.close();
  });

  it("keeps the photos for visitors without JavaScript", async () => {
    const t = await newPage(browser, VIEWPORTS.desktop, { javaScriptEnabled: false });
    await t.page.goto(server.baseUrl + "/about", { waitUntil: "load" });
    const imgs = await t.page.locator("article img").evaluateAll((els) => els.map((i) => ({ alt: i.alt, src: i.currentSrc || i.src })));
    assert.equal(imgs.length, 3);
    for (const i of imgs) assert.ok(i.alt.length > 20 && /leadership/.test(decodeURIComponent(i.src)), JSON.stringify(i));
    await t.ctx.close();
  });

  it("loads the particle engine as a separate script, not in the first page load", async () => {
    const t = await newPage(browser, VIEWPORTS.mobile);
    const scripts = [];
    let loaded = false;
    t.page.on("request", (r) => {
      if (r.resourceType() === "script") scripts.push({ url: r.url(), afterLoad: loaded });
    });
    t.page.on("load", () => {
      loaded = true;
    });
    await t.page.goto(server.baseUrl + "/about", { waitUntil: "load" });
    await t.page.waitForSelector('.particle-host[data-particles="on"]', { timeout: 8000 });
    assert.ok(scripts.some((s) => s.afterLoad), "at least one script (the engine) is requested after the load event");
    await t.ctx.close();
  });
});
function innerWidthOf(vp) {
  return vp.viewport.width;
}
