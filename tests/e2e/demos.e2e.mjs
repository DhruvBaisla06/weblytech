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
    assert.deepEqual(problems, [], "console clean");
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
