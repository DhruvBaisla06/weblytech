/**
 * Error boundary in a real browser (W1 closure, P11). Read-only.
 *
 * The site ships no throwing route on purpose, and no test hook is added to production code. Instead the browser rewrites
 * ONE built client chunk on its way in: the `Reveal` component's `new IntersectionObserver(` becomes a constructor that
 * throws while `window.__boom` is true. `Reveal` renders on /about, so a real React effect throws inside the real
 * `app/(site)/error.tsx` boundary. Clearing `__boom` before "Try again" lets the retry succeed.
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

const SECRET = "SECRET-boom postgres://user:hunter2@10.0.0.5/db";

async function pageWithBoom(vp) {
  const { ctx, page, problems } = await newPage(browser, vp);
  const patched = { count: 0 };
  await page.addInitScript(() => {
    window.__boom = true;
  });
  await page.route("**/_next/static/**/*.js", async (route) => {
    try {
      const res = await route.fetch();
      let body = await res.text();
      if (body.includes("revealState") && body.includes("new IntersectionObserver(")) {
        body = body.replace("new IntersectionObserver(", `new (window.__boom?function(){throw new Error(${JSON.stringify(SECRET)})}:IntersectionObserver)(`);
        patched.count++;
      }
      await route.fulfill({ response: res, body });
    } catch {
      // The page was closed while a chunk was in flight: nothing to deliver.
    }
  });
  return { ctx, page, problems, patched, done: async () => { await page.unrouteAll({ behavior: "ignoreErrors" }); await ctx.close(); } };
}

for (const vp of [VIEWPORTS.desktop, VIEWPORTS.mobile]) {
  describe(`error boundary, ${vp.name}`, () => {
    it("shows the recovery screen, keeps the site frame and leaks nothing", async () => {
      const { page, problems, patched, done } = await pageWithBoom(vp);
      try {
        await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
        await page.getByRole("button", { name: /try again/i }).waitFor({ timeout: 15_000 });
        assert.ok(patched.count > 0, "the Reveal chunk was found and rewritten (if this fails, the chunk layout changed: update this test)");
        assert.ok((await page.locator('[role="alert"]').count()) >= 1, "announced as an alert");
        assert.equal(await page.getByRole("link", { name: /back to the studio/i }).count(), 1);
        assert.ok(await page.locator("header").first().isVisible(), "header survives (the boundary is inside the layout)");
        assert.ok(await page.locator("footer").first().isVisible(), "footer survives");
        const text = await page.evaluate(() => document.body.innerText);
        const html = await page.content();
        for (const leak of ["SECRET-boom", "hunter2", "postgres://", "10.0.0.5"]) {
          assert.ok(!text.includes(leak) && !html.includes(leak), `visitor-facing page must not contain "${leak}"`);
        }
        assert.ok(problems.some((p) => p.includes("SECRET-boom")), "the failure is still reported to the console for developers");
      } finally {
        await done();
      }
    });

    it("Try again recovers once the fault is gone", async () => {
      const { page, done } = await pageWithBoom(vp);
      try {
        await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
        const retry = page.getByRole("button", { name: /try again/i });
        await retry.waitFor({ timeout: 15_000 });
        await page.evaluate(() => {
          window.__boom = false;
        });
        await retry.click();
        await page.getByRole("heading", { level: 1, name: /We Build Digital Products That Dominate/i }).waitFor({ timeout: 15_000 });
        assert.equal(await page.getByRole("button", { name: /try again/i }).count(), 0);
        assert.equal(new URL(page.url()).pathname, "/about");
      } finally {
        await done();
      }
    });

    it("Back to the studio leaves the error state", async () => {
      const { page, done } = await pageWithBoom(vp);
      try {
        await page.goto(server.baseUrl + "/about", { waitUntil: "load" });
        await page.getByRole("link", { name: /back to the studio/i }).waitFor({ timeout: 15_000 });
        await page.evaluate(() => {
          window.__boom = false;
        });
        await page.getByRole("link", { name: /back to the studio/i }).click();
        await page.waitForURL((u) => u.pathname === "/", { timeout: 20_000 });
        assert.equal(await page.getByRole("button", { name: /try again/i }).count(), 0);
      } finally {
        await done();
      }
    });
  });
}
