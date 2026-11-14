/**
 * "Online project briefs are not open yet" (Phase 2L): what the public site shows while this deployment can neither store nor
 * forward a project brief, in a real browser against the production build.
 *
 * Covers the notice that replaces the eight-step form, its approved wording, the email / telephone / WhatsApp links and the
 * business hours, the privacy notice not claiming systems that are not configured, and that the page follows the CONFIGURATION AT
 * REQUEST TIME: the same build, started once with no delivery channel and once with one, shows the notice and the form
 * respectively.
 *
 * Read-only: nothing is submitted and no request is ever made to the inquiry endpoint. The second server's only channel is a
 * webhook on a loopback discard port, so even a stray submission could not be delivered anywhere.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { launchBrowser, newPage, startServer, VIEWPORTS } from "./helpers.mjs";

const SENTENCE = "Online project briefs are not open yet. To start a project, email contact@weblytech.in or call +91 80767 53004 (Monday–Saturday, 10 AM–7 PM IST).";
/** Chrome's "preloaded but not used" hint for a route stylesheet that Next prefetched via the header link is not a page problem. */
const realProblems = (problems) => problems.filter((p) => !/was preloaded using link preload but not used/.test(p));
const squash = (t) => t.replace(/\s+/g, " ").trim();
/** Text of the privacy sections whose wording depends on the configuration (the staff-cookie sentence elsewhere legitimately says "CRM"). */
async function deliveryText(page, titles) {
  const out = [];
  for (const title of titles) out.push(squash(await page.locator("main section").filter({ has: page.getByRole("heading", { name: title, exact: true }) }).innerText()));
  return out.join(" ");
}

let closed; // no database, no delivery channel (the default test server)
let open; // same build, one delivery channel pointing at a loopback discard port
let browser;
before(async () => {
  closed = await startServer();
  open = await startServer({ env: { INQUIRY_WEBHOOK_URL: "http://127.0.0.1:9/discard" } });
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  await closed?.stop();
  await open?.stop();
});

/** Loads a page, records every request to the inquiry endpoint (there must be none), runs the body, then checks the console. */
async function visit(server, route, vp, body) {
  const { ctx, page, problems } = await newPage(browser, vp);
  const inquiryRequests = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/inquiry")) inquiryRequests.push(`${r.method()} ${r.url()}`);
  });
  try {
    await page.goto(server.baseUrl + route, { waitUntil: "load" });
    await page.waitForTimeout(800);
    await body(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 0, `horizontal overflow: ${overflow}px`);
    assert.deepEqual(inquiryRequests, [], "nothing was sent to the inquiry endpoint");
    assert.deepEqual(realProblems(problems), [], "console clean");
  } finally {
    await ctx.close();
  }
}

for (const vp of [VIEWPORTS.desktop, VIEWPORTS.mobile]) {
  describe(`/contact while online briefs are not open (${vp.name})`, () => {
    it("shows the approved notice before anything is asked, and no form", async () => {
      await visit(closed, "/contact", vp, async (page) => {
        const main = squash(await page.locator("main").innerText());
        assert.ok(main.includes(SENTENCE), `the notice reads exactly as approved. Page text: ${main.slice(0, 400)}`);
        assert.equal(await page.locator("form").count(), 0, "no form is rendered");
        assert.equal(await page.locator("textarea, input[name=email], input[name=consent]").count(), 0, "no inputs");
        assert.doesNotMatch(main, /Step \d of 8|Send project brief|Continue/);
        assert.equal(await page.getByRole("heading", { name: "Online project briefs are not open yet." }).count(), 1);
      });
    });

    it("links the approved email, both numbers and both WhatsApp chats, and shows the hours", async () => {
      await visit(closed, "/contact", vp, async (page) => {
        const notice = page.locator('section[aria-labelledby="inquiry-unavailable-title"]');
        assert.equal(await notice.locator('a[href="mailto:contact@weblytech.in"]').count() >= 1, true, "mailto link in the notice");
        for (const tel of ["tel:+918076753004", "tel:+919311084846"]) assert.ok((await notice.locator(`a[href="${tel}"]`).count()) >= 1, `${tel} linked in the notice`);
        for (const wa of ["https://wa.me/918076753004", "https://wa.me/919311084846"]) {
          const link = notice.locator(`a[href="${wa}"]`);
          assert.equal(await link.count(), 1, `${wa} linked once in the notice`);
          assert.equal(await link.getAttribute("target"), "_blank");
          assert.match((await link.getAttribute("rel")) ?? "", /noopener/);
          assert.match((await link.getAttribute("aria-label")) ?? "", /opens in a new tab/);
        }
        assert.match(squash(await notice.innerText()), /Monday–Saturday, 10 AM–7 PM IST/);
        assert.doesNotMatch(squash(await page.locator("main").innerText()), /webly\.in/, "the old address is not offered");
        // Primary first.
        const tels = await notice.locator('a[href^="tel:"]').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
        assert.equal(tels.at(-1) === "tel:+919311084846", true, "secondary number comes after the primary");
      });
    });

    it("does not tell the visitor to expect a form on the left-hand side", async () => {
      await visit(closed, "/contact", vp, async (page) => {
        const main = squash(await page.locator("main").innerText());
        assert.doesNotMatch(main, /Six quick questions|about three minutes|summary to review/);
        assert.match(main, /reach us directly by email, telephone or WhatsApp/);
      });
    });

    it("is where the footer's Start a project link leads", async () => {
      await visit(closed, "/privacy", vp, async (page) => {
        await page.locator('#site-footer a[href="/contact"]').first().click();
        await page.waitForURL("**/contact");
        await page.getByRole("heading", { name: "Online project briefs are not open yet." }).waitFor();
      });
    });
  });
}

describe("keyboard and structure of the notice", () => {
  it("one h1, the notice heading is an h2, and its links are reachable with Tab and show a focus ring", async () => {
    await visit(closed, "/contact", VIEWPORTS.desktop, async (page) => {
      assert.equal(await page.locator("h1").count(), 1);
      assert.equal(await page.locator('#inquiry-unavailable-title').evaluate((e) => e.tagName), "H2");
      const target = page.locator('section[aria-labelledby="inquiry-unavailable-title"] a[href="mailto:contact@weblytech.in"]').first();
      let reached = false;
      for (let i = 0; i < 40 && !reached; i++) {
        await page.keyboard.press("Tab");
        reached = await target.evaluate((e) => e === document.activeElement);
      }
      assert.ok(reached, "the email link can be focused from the keyboard");
      const ring = await target.evaluate((e) => {
        const cs = getComputedStyle(e);
        return cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
      });
      assert.ok(ring, "a visible focus ring");
    });
  });
});

describe("/privacy follows the configuration", () => {
  it("while briefs are closed it does not claim a CRM, stored leads, a confirmation email or an automation tool", async () => {
    await visit(closed, "/privacy", VIEWPORTS.desktop, async (page) => {
      const main = squash(await page.locator("main").innerText());
      assert.match(main, /Online project briefs are not open yet, so this website does not currently collect project briefs/);
      const delivery = await deliveryText(page, ["What we collect when you contact us", "Where it goes", "Server logs"]);
      assert.doesNotMatch(delivery, /customer relationship|\bCRM\b|database|saves it|stored|notified by email|confirm(ing|ation)|automation|submissions|abused/i);
      // Section ids stay unique and every section is labelled by its heading.
      const ids = await page.locator("main section[aria-labelledby]").evaluateAll((els) => els.map((e) => e.getAttribute("aria-labelledby")));
      assert.equal(new Set(ids).size, ids.length, "unique section ids");
      for (const id of ids) assert.equal(await page.locator(`#${id}`).count(), 1, `${id} resolves to a heading`);
    });
  });

  it("keeps the confirmed contact and communication disclosures", async () => {
    await visit(closed, "/privacy", VIEWPORTS.desktop, async (page) => {
      const main = squash(await page.locator("main").innerText());
      assert.match(main, /email, telephone or WhatsApp, we receive what you choose to tell us/);
      assert.match(main, /not added to marketing lists and never sold/);
      assert.match(main, /does not set cookies/);
      assert.ok((await page.locator('main a[href="mailto:contact@weblytech.in"]').count()) >= 1, "privacy contact email");
    });
  });
});

describe("the page follows the configuration at request time (same build, different environment)", () => {
  it("with a delivery channel configured, /contact offers the form and not the notice", async () => {
    await visit(open, "/contact", VIEWPORTS.desktop, async (page) => {
      await page.waitForSelector("form");
      assert.equal(await page.locator("form").count(), 1);
      assert.ok((await page.locator("form").innerText()).includes("Step 1 of 8"));
      assert.doesNotMatch(squash(await page.locator("main").innerText()), /Online project briefs are not open yet/);
    });
  });

  it("with a delivery channel configured, /privacy describes forwarding (not a CRM) and names no email provider", async () => {
    await visit(open, "/privacy", VIEWPORTS.desktop, async (page) => {
      const delivery = await deliveryText(page, ["What we collect through the project form", "Where it goes", "Server logs and spam protection"]);
      assert.match(delivery, /forwards it to an automation or customer-management tool we have connected/);
      assert.match(delivery, /not saved in a database on this website, and we do not send you an automatic confirmation email/);
      assert.doesNotMatch(delivery, /customer relationship|\bCRM\b|database provider|email delivery provider/i);
    });
  });

  it("the same build without a channel still shows the notice", async () => {
    await visit(closed, "/contact", VIEWPORTS.mobile, async (page) => {
      assert.equal(await page.locator("form").count(), 0);
      assert.ok(squash(await page.locator("main").innerText()).includes(SENTENCE));
    });
  });
});
