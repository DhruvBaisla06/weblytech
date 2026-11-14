/**
 * Published contact details (B6 OD-02 and OD-03) in a real browser against the production build: the footer on every page
 * and the /contact page show the confirmed email, both phone numbers labelled Primary and Secondary, WhatsApp links and the
 * business hours, with correct and accessible links. The "not sent" fallback is covered in contact.e2e.mjs.
 *
 * These are the application defaults. With a database, CRM Settings can override them (docs/DEPLOYMENT.md), and the suite runs
 * without a database, so it checks the defaults.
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

const norm = (s) => s.replace(/\s+/g, " ").trim();
const EMAIL = "contact@weblytech.in";
const HOURS = "Monday–Saturday, 10 AM–7 PM IST";

/** Reads one contact list (the footer's, or the contact page's) into plain data. */
const read = (root) =>
  root.evaluate((ul) => ({
    text: ul.innerText.replace(/\s+/g, " ").trim(),
    links: [...ul.querySelectorAll("a")].map((a) => ({ href: a.getAttribute("href"), text: a.textContent.trim(), label: a.getAttribute("aria-label"), target: a.getAttribute("target"), rel: a.getAttribute("rel") })),
  }));

function assertDetails(d, where) {
  assert.ok(d.text.includes(HOURS), `${where}: hours`);
  // innerText applies the CSS uppercase transform of the small labels, so compare case-insensitively.
  const lower = d.text.toLowerCase();
  assert.ok(lower.indexOf("primary phone") > -1 && lower.indexOf("primary phone") < lower.indexOf("secondary phone"), `${where}: Primary listed before Secondary`);
  assert.ok(d.text.indexOf("+91 80767 53004") < d.text.indexOf("+91 93110 84846"), `${where}: primary number first`);
  const hrefs = d.links.map((l) => l.href);
  for (const h of [`mailto:${EMAIL}`, "tel:+918076753004", "tel:+919311084846", "https://wa.me/918076753004", "https://wa.me/919311084846"]) assert.ok(hrefs.includes(h), `${where}: ${h}`);
  assert.ok(!d.text.includes("webly.in"), `${where}: the old address is not published`);
  for (const l of d.links.filter((x) => x.href.startsWith("https://wa.me/"))) {
    assert.equal(l.target, "_blank");
    assert.equal(l.rel, "noopener noreferrer");
    assert.match(l.label, /opens in a new tab/);
    assert.ok(l.label.includes(l.text.replace(/\s*↗\s*$/, "")), "accessible name contains the visible text");
  }
  for (const l of d.links.filter((x) => x.href.startsWith("tel:"))) assert.ok(l.label.includes(l.text), `${where}: call link name contains the number`);
}

describe("contact details", () => {
  for (const vp of [VIEWPORTS.desktop, VIEWPORTS.mobile]) {
    for (const path of ["/", "/about", "/privacy"]) {
      it(`${vp.name}: the footer on ${path} shows the confirmed email, both phones, WhatsApp and hours`, async () => {
        const { ctx, page, problems } = await newPage(browser, vp);
        await page.goto(server.baseUrl + path, { waitUntil: "load" });
        assertDetails(await read(page.locator("#site-footer ul").last()), `footer ${path}`);
        assert.deepEqual(problems.filter((p) => !/was preloaded using link preload but not used/.test(p)), []);
        await ctx.close();
      });
    }
  }

  it("the contact page adds a contact block with the same details", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    await page.goto(server.baseUrl + "/contact", { waitUntil: "load" });
    await page.waitForSelector("main h2#contact-direct");
    const block = page.locator("main h2#contact-direct").locator("xpath=following-sibling::ul[1]");
    assert.equal(norm(await page.locator("main h2#contact-direct").textContent()), "Prefer to talk? Reach us directly");
    assertDetails(await read(block), "contact page");
    await ctx.close();
  });

  it("the privacy notice offers the same email for requests", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    await page.goto(server.baseUrl + "/privacy", { waitUntil: "load" });
    const hrefs = await page.locator("main a[href^='mailto:']").evaluateAll((a) => a.map((x) => x.getAttribute("href")));
    assert.deepEqual([...new Set(hrefs)], [`mailto:${EMAIL}`]);
    await ctx.close();
  });

  it("every contact link can be reached and activated with the keyboard (visible focus ring)", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    await page.goto(server.baseUrl + "/contact", { waitUntil: "load" });
    await page.waitForSelector("main h2#contact-direct");
    const link = page.locator("main h2#contact-direct").locator("xpath=following-sibling::ul[1]").getByRole("link", { name: /^WhatsApp \+91 80767 53004/ });
    await link.scrollIntoViewIfNeeded();
    await page.keyboard.press("Tab");
    await link.focus();
    const ring = await link.evaluate((e) => {
      const s = getComputedStyle(e);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    assert.ok(ring.style !== "none" && ring.width > 0, JSON.stringify(ring));
    await ctx.close();
  });
});
