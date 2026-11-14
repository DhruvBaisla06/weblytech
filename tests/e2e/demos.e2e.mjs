/**
 * Interactive demo suite (W1, P5): the simulated tools on the three service pages. Each test performs real clicks and
 * asserts the accessible state change (aria-selected / aria-pressed), then checks nothing broke (no console error,
 * no horizontal overflow). Read-only.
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

/** Opens a service page, runs the body, then asserts a clean console and no overflow. */
async function withPage(route, vp, body) {
  const { ctx, page, problems } = await newPage(browser, vp);
  try {
    await page.goto(server.baseUrl + route, { waitUntil: "load" });
    await page.waitForTimeout(1500);
    await body(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 0, `horizontal overflow after interaction: ${overflow}px`);
    // Chrome's "preloaded but not used" hint for a route stylesheet Next prefetched via the Link header is not a page problem
    // (the other suites filter it too); it only shows up in tests that stay on a page for several seconds.
    assert.deepEqual(problems.filter((p) => !/was preloaded using link preload but not used/.test(p)), [], "console clean");
  } finally {
    await ctx.close();
  }
}

const selected = async (loc) => (await loc.getAttribute("aria-selected")) === "true";
const pressed = async (loc) => (await loc.getAttribute("aria-pressed")) === "true";

/** Click a toggle and assert its pressed state flipped. */
async function toggles(page, name) {
  const b = page.getByRole("button", { name, exact: true }).first();
  await b.scrollIntoViewIfNeeded();
  const before = await pressed(b);
  await b.click();
  assert.equal(await pressed(b), !before, `${name} should toggle`);
}

for (const vp of [VIEWPORTS.desktop, VIEWPORTS.mobile]) {
  describe(`Digital Engineering demos at ${vp.name}`, () => {
    it("wireframe, design, build stages switch", async () => {
      await withPage("/services/digital-engineering", vp, async (page) => {
        for (const label of [/03\s*Build/, /02\s*Design/, /01\s*Wireframe/]) {
          const tab = page.getByRole("tab", { name: label });
          await tab.click();
          assert.equal(await selected(tab), true);
        }
      });
    });

    it("concept project previews: choose a project and a viewport", async () => {
      await withPage("/services/digital-engineering", vp, async (page) => {
        const tab = page.getByRole("tab", { name: /SaaS dashboard/ });
        await tab.click();
        assert.equal(await selected(tab), true);
        assert.equal(await selected(page.getByRole("tab", { name: /E-commerce/ })), false);
        const mobile = page.getByRole("button", { name: "mobile", exact: true });
        await mobile.click();
        assert.equal(await pressed(mobile), true);
      });
    });

    it("architecture diagram: selecting a node marks it pressed", async () => {
      await withPage("/services/digital-engineering", vp, async (page) => {
        const node = page.getByRole("button", { name: /API gateway/ }).first();
        await node.scrollIntoViewIfNeeded();
        await node.click();
        assert.equal(await pressed(node), true);
      });
    });
  });

  describe(`Content Studio demos at ${vp.name}`, () => {
    it("filming set: pick a subject and a shot", async () => {
      await withPage("/services/content-studio", vp, async (page) => {
        const product = page.getByRole("button", { name: "product", exact: true });
        await product.click();
        assert.equal(await pressed(product), true);
        const close = page.getByRole("button", { name: "Close-up", exact: true });
        await close.click();
        assert.equal(await pressed(close), true);
        assert.equal(await pressed(page.getByRole("button", { name: "Wide", exact: true })), false);
      });
    });

    it("design studio: choose a palette", async () => {
      await withPage("/services/content-studio", vp, async (page) => {
        const warm = page.getByRole("button", { name: /Warm tungsten/ });
        await warm.scrollIntoViewIfNeeded();
        await warm.click();
        assert.equal(await pressed(warm), true);
      });
    });

    it("content calendar: platform filters toggle", async () => {
      await withPage("/services/content-studio", vp, async (page) => {
        await toggles(page, /^YouTube$/);
        await toggles(page, /^LinkedIn$/);
      });
    });
  });

  describe(`Growth Lab demos at ${vp.name}`, () => {
    it("ad previews: switch placement", async () => {
      await withPage("/services/growth-lab", vp, async (page) => {
        const tab = page.getByRole("tab", { name: /Video ad/ });
        await tab.click();
        assert.equal(await selected(tab), true);
      });
    });

    it("landing page lab: layers and before/after", async () => {
      await withPage("/services/growth-lab", vp, async (page) => {
        const tab = page.getByRole("tab", { name: /Scroll depth/ });
        await tab.click();
        assert.equal(await selected(tab), true);
        const after = page.getByRole("button", { name: /After: 4 fields/ });
        await after.click();
        assert.equal(await pressed(after), true);
      });
    });

    it("analytics dashboard: date range tabs", async () => {
      await withPage("/services/growth-lab", vp, async (page) => {
        const tab = page.getByRole("tab", { name: /^7d$/ });
        await tab.scrollIntoViewIfNeeded();
        await tab.click();
        assert.equal(await selected(tab), true);
        const ninety = page.getByRole("tab", { name: /^90d$/ });
        await ninety.click();
        assert.equal(await selected(ninety), true);
        assert.equal(await selected(tab), false);
      });
    });

    it("traffic flow: channels toggle; lead pipeline: auto-play pauses", async () => {
      await withPage("/services/growth-lab", vp, async (page) => {
        await toggles(page, /Google Ads/);
        const pause = page.getByRole("button", { name: /auto-play/i }).first();
        await pause.scrollIntoViewIfNeeded();
        const before = await pressed(pause);
        await pause.click();
        assert.equal(await pressed(pause), !before);
      });
    });
  });
}

/* ------------------------------------------------------------------
   Phase 2L: layout stability and keyboard access of the demos.
   ------------------------------------------------------------------ */
const EDITOR_SOURCE = 'pre[aria-label="Example React component source code"]';
const CALENDAR = '[aria-label^="Sample content calendar"]';

/** Sum of layout-shift scores that were not caused by user input, collected from the moment this is called. */
async function trackShifts(page) {
  await page.evaluate(() => {
    window.__shift = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__shift += e.value;
    }).observe({ type: "layout-shift", buffered: false });
  });
  return () => page.evaluate(() => window.__shift);
}

/** Focuses the focusable element just before `selector` in tab order, then presses Tab, so focus arrives the way a keyboard user's does. */
async function tabTo(page, selector) {
  await page.evaluate((sel) => {
    const target = document.querySelector(sel);
    const focusables = [...document.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]')].filter((e) => e.getBoundingClientRect().width > 0);
    const previous = focusables[focusables.indexOf(target) - 1];
    previous.focus();
  }, selector);
  await page.keyboard.press("Tab");
}

for (const vp of [VIEWPORTS.desktop, VIEWPORTS.tablet, VIEWPORTS.mobile]) {
  describe(`Code editor demo is layout-stable at ${vp.name}`, () => {
    it("keeps its height while the code types and the preview card appears, and causes no layout shift", async () => {
      await withPage("/services/digital-engineering", vp, async (page) => {
        const editor = page.locator(EDITOR_SOURCE).locator("xpath=ancestor::div[contains(@class,'grid')][1]");
        const before = (await editor.boundingBox()).height;
        const shift = await trackShifts(page);
        await editor.scrollIntoViewIfNeeded();
        // The booking card replaces "waiting for build…" only when typing has finished.
        await page.getByText("Consultation", { exact: true }).waitFor({ timeout: 25_000 });
        await page.waitForTimeout(500);
        const after = (await editor.boundingBox()).height;
        assert.ok(Math.abs(after - before) <= 1, `editor height changed from ${before}px to ${after}px`);
        assert.ok((await shift()) < 0.02, `layout shift while the editor finished typing: ${await shift()}`);
      });
    });
  });
}

describe("Horizontal scrollers can be used from the keyboard (390 px)", () => {
  /** Focus arrives by Tab, is visible, and the arrow keys scroll the region sideways. */
  async function assertKeyboardScroller(page, selector, label) {
    const region = page.locator(selector);
    await region.scrollIntoViewIfNeeded();
    const info = await region.evaluate((e) => ({ role: e.getAttribute("role"), name: e.getAttribute("aria-label"), tabindex: e.getAttribute("tabindex"), scrolls: e.scrollWidth > e.clientWidth + 1 }));
    assert.equal(info.role, "region", `${label}: region semantics`);
    assert.ok(info.name && info.name.length > 8, `${label}: accessible name (${info.name})`);
    assert.equal(info.tabindex, "0", `${label}: focusable`);
    assert.equal(info.scrolls, true, `${label}: it really does scroll sideways at this width, so the fix matters`);
    await tabTo(page, selector);
    assert.equal(await region.evaluate((e) => e === document.activeElement), true, `${label}: reached with Tab`);
    const ring = await region.evaluate((e) => {
      const s = getComputedStyle(e);
      return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
    });
    assert.ok(ring, `${label}: visible focus ring`);
    const start = await region.evaluate((e) => e.scrollLeft);
    for (let i = 0; i < 6; i++) await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(200);
    assert.ok((await region.evaluate((e) => e.scrollLeft)) > start, `${label}: arrow keys scroll it`);
  }

  it("code editor source (once the code has been typed)", async () => {
    await withPage("/services/digital-engineering", VIEWPORTS.mobile, async (page) => {
      await page.locator(EDITOR_SOURCE).scrollIntoViewIfNeeded();
      await page.getByText("Consultation", { exact: true }).waitFor({ timeout: 25_000 });
      await assertKeyboardScroller(page, EDITOR_SOURCE, "code editor");
    });
  });

  it("content calendar", async () => {
    await withPage("/services/content-studio", VIEWPORTS.mobile, async (page) => {
      await assertKeyboardScroller(page, CALENDAR, "content calendar");
    });
  });
});
