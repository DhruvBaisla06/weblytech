/** Navigation suite (W1, P12): desktop header, the modal mobile menu, the skip link and the footer. Read-only. */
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

const NAV = ["/services/digital-engineering", "/services/content-studio", "/services/growth-lab", "/work", "/about", "/contact"];

describe("desktop header (1440 px)", () => {
  it("lists every primary destination and each link navigates, marking the current page", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
      const hrefs = await page.locator('nav[aria-label="Primary"] a').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      assert.deepEqual(hrefs, NAV);
      assert.equal(await page.locator('nav[aria-label="Primary"] a[aria-current="page"]').getAttribute("href"), "/about");
      for (const href of NAV) {
        await page.locator(`nav[aria-label="Primary"] a[href="${href}"]`).click();
        await page.waitForURL("**" + href, { timeout: 30_000 });
        assert.equal(new URL(page.url()).pathname, href);
      }
    } finally {
      await ctx.close();
    }
  });

  it("the first Tab stop is the skip link, which jumps to the main content", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
      await page.keyboard.press("Tab");
      const skip = await page.evaluate(() => ({ text: document.activeElement?.textContent?.trim(), href: document.activeElement?.getAttribute("href"), outline: getComputedStyle(document.activeElement).outlineStyle }));
      assert.equal(skip.text, "Skip to content");
      assert.notEqual(skip.outline, "none", "visible focus ring");
      await page.keyboard.press("Enter");
      assert.match(page.url(), /#main$/);
    } finally {
      await ctx.close();
    }
  });
});

for (const vp of [VIEWPORTS.mobile, VIEWPORTS.tablet]) {
  describe(`mobile menu at ${vp.name} (${vp.viewport.width} px)`, () => {
    it("opens as a modal: focus moves in, Tab stays inside, the page behind is inert", async () => {
      const { ctx, page } = await newPage(browser, vp);
      try {
        await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
        const toggle = page.getByRole("button", { name: "Open menu" });
        assert.equal(await toggle.getAttribute("aria-expanded"), "false");
        await toggle.click();
        await page.locator("#mobile-menu").waitFor({ state: "visible" });
        assert.equal(await page.getByRole("button", { name: "Close menu" }).getAttribute("aria-expanded"), "true");
        assert.equal(await page.evaluate(() => document.getElementById("mobile-menu").contains(document.activeElement)), true, "focus moved into the menu");
        assert.equal(await page.evaluate(() => document.getElementById("main").hasAttribute("inert")), true, "main is inert");
        assert.equal(await page.evaluate(() => document.getElementById("site-footer").hasAttribute("inert")), true, "footer is inert");
        // Tab many times: focus must never leave the header.
        for (let i = 0; i < 14; i++) {
          await page.keyboard.press("Tab");
          assert.equal(await page.evaluate(() => !!document.activeElement?.closest("header")), true, `focus escaped the menu on Tab ${i + 1}`);
        }
      } finally {
        await ctx.close();
      }
    });

    it("Escape closes the menu and returns focus to the toggle; the page is no longer inert", async () => {
      const { ctx, page } = await newPage(browser, vp);
      try {
        await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
        await page.getByRole("button", { name: "Open menu" }).click();
        await page.locator("#mobile-menu").waitFor({ state: "visible" });
        await page.keyboard.press("Escape");
        await page.locator("#mobile-menu").waitFor({ state: "hidden" });
        assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Open menu");
        assert.equal(await page.evaluate(() => document.getElementById("main").hasAttribute("inert")), false);
      } finally {
        await ctx.close();
      }
    });

    it("every destination in the menu navigates and closes it", async () => {
      const { ctx, page } = await newPage(browser, vp);
      try {
        await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
        for (const href of NAV) {
          await page.getByRole("button", { name: "Open menu" }).click();
          await page.locator("#mobile-menu").waitFor({ state: "visible" });
          await page.locator(`#mobile-menu li a[href="${href}"]`).click(); // list links only (the menu also has a "Start a project" button to /contact)
          await page.waitForURL("**" + href, { timeout: 30_000 });
          await page.locator("#mobile-menu").waitFor({ state: "hidden" });
        }
      } finally {
        await ctx.close();
      }
    });
  });
}

describe("footer", () => {
  it("links to every section and the privacy notice, and the contact links use mailto and tel", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
      const hrefs = await page.locator("#site-footer a").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      for (const must of ["/services/digital-engineering", "/services/content-studio", "/services/growth-lab", "/work", "/about", "/contact", "/privacy"]) {
        assert.ok(hrefs.includes(must), `footer link to ${must}`);
      }
      assert.ok(hrefs.some((h) => h?.startsWith("mailto:")), "mailto link");
      assert.ok(hrefs.some((h) => h?.startsWith("tel:")), "tel link");
    } finally {
      await ctx.close();
    }
  });
});
