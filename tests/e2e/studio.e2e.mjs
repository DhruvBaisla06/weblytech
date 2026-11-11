/**
 * 3D studio suite (W1: I2-I8, WF-1, WF-2). Needs WebGL for the full-mode tests (a real GPU, or E2E_SOFTWARE_GL=1 which is
 * much slower). Read-only. Zones are probed at fixed points of the 1440x900 overview camera.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { launchBrowser, newPage, openStudio, startServer, studioState, VIEWPORTS, waitStudio } from "./helpers.mjs";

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

const ZONES = [
  ["engineering", 260, "/services/digital-engineering"],
  ["content", 720, "/services/content-studio"],
  ["growth", 1180, "/services/growth-lab"],
];
const LOCK_MS = 30_000;

/**
 * Sweeps the real mouse from x0 to x1 at a fixed pace (default 1 px/ms: twice the pass-through threshold of the hover
 * intent logic, yet 400 ms or more over each 450 px zone, well beyond the 160 ms hover dwell). The pace is held by the wall
 * clock, so it does not depend on Playwright's round-trip time or the frame rate. Synthetic in-page events are not used:
 * they do not drive the 3D hover handling.
 */
async function sweep(page, x0, x1, y, speedPxPerMs = 1, stepPx = 40) {
  // Returns the longest gap between two pointer events. The hover-intent threshold is 0.5 px/ms, so a gap above
  // stepPx / 0.5 = 80 ms means the harness itself stalled (CPU contention) and the pointer was effectively "resting".
  await page.mouse.move(x0, y);
  const start = Date.now();
  let last = start;
  let maxGap = 0;
  for (let x = x0 + stepPx; x <= x1; x += stepPx) {
    await page.mouse.move(x, y);
    const now = Date.now();
    maxGap = Math.max(maxGap, now - last);
    last = now;
    const wait = (x - x0) / speedPxPerMs - (now - start);
    if (wait > 0) await page.waitForTimeout(wait);
    last = Date.now();
  }
  await page.mouse.move(x1, y);
  return maxGap;
}

/** A sweep only counts if the harness held its pace; a stalled sweep proves nothing about hover intent, so it is retried. */
const MAX_VALID_GAP_MS = 70;

async function toOverview(page) {
  await page.mouse.move(720, 1, { steps: 4 });
  await waitStudio(page, (s) => !s.focused, 15_000, "return to overview");
  await page.waitForTimeout(2500);
}

describe("studio on a capable desktop", () => {
  it("loads in full mode with one canvas", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      const s = await openStudio(page, server.baseUrl);
      assert.equal(s.mode, "full");
      assert.equal(await page.locator("canvas").count(), 1);
    } finally {
      await ctx.close();
    }
  });

  it("homepage start-up keeps the main thread responsive (WF-2)", async () => {
    const limit = Number(process.env.E2E_MAX_LONG_TASK_MS || 3000);
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await page.addInitScript(() => {
        window.__long = [];
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) window.__long.push(e.duration);
        }).observe({ type: "longtask", buffered: true });
      });
      await openStudio(page, server.baseUrl);
      const m = await page.evaluate(() => ({ longest: Math.max(0, ...window.__long), marks: performance.getEntriesByType("mark").map((x) => x.name) }));
      assert.ok(m.marks.some((n) => n.startsWith("studio:warmup-compiled")), "the shader warm-up ran and completed");
      assert.ok(m.longest < limit, `longest main-thread task was ${Math.round(m.longest)} ms (limit ${limit} ms; override with E2E_MAX_LONG_TASK_MS)`);
    } finally {
      await ctx.close();
    }
  });

  it("the headline does not capture pointer events over the department zones (WF-1)", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await openStudio(page, server.baseUrl);
      for (const [x, y] of [[260, 520], [400, 520], [720, 520]]) {
        assert.equal(await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.tagName, [x, y]), "CANVAS", `canvas under (${x},${y})`);
      }
      // The call-to-action buttons must still work.
      const ok = await page.evaluate(() => {
        const a = [...document.querySelectorAll("a,button")].find((e) => /start a project/i.test(e.textContent) && e.closest("section"));
        const r = a.getBoundingClientRect();
        return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      assert.equal(ok, true);
    } finally {
      await ctx.close();
    }
  });

  it("hovering each department focuses it and the camera locks", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await openStudio(page, server.baseUrl);
      for (const [id, x] of ZONES) {
        await toOverview(page);
        await page.mouse.move(x, 520, { steps: 8 });
        await waitStudio(page, (s) => s.focused === id && s.locked === id, LOCK_MS, `${id} locked`);
      }
    } finally {
      await ctx.close();
    }
  });

  it("the switcher moves between departments in any order, and Escape returns to the overview", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await openStudio(page, server.baseUrl);
      const link = (label) => page.locator('nav[aria-label="Studio departments"] a', { hasText: label });
      for (const [id, label] of [["engineering", "Digital Engineering"], ["content", "Content Studio"], ["growth", "Growth Lab"], ["content", "Content Studio"], ["engineering", "Digital Engineering"]]) {
        await link(label).hover();
        await waitStudio(page, (s) => s.locked === id, LOCK_MS, `${id} via switcher`);
      }
      await link("Content Studio").focus();
      await waitStudio(page, (s) => s.focused === "content", 10_000, "keyboard focus selects content");
      await page.keyboard.press("ArrowRight");
      await waitStudio(page, (s) => s.focused === "growth", 10_000, "ArrowRight moves to growth");
      await page.keyboard.press("Escape");
      await waitStudio(page, (s) => !s.focused, 10_000, "Escape clears focus");
    } finally {
      await ctx.close();
    }
  });

  it("the switcher links are real links with the correct destinations", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await openStudio(page, server.baseUrl);
      const hrefs = await page.locator('nav[aria-label="Studio departments"] a').evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      assert.deepEqual(hrefs, ["/services/digital-engineering", "/services/content-studio", "/services/growth-lab"]);
    } finally {
      await ctx.close();
    }
  });

  for (const [id, x, route] of ZONES) {
    it(`clicking the ${id} zone enters ${route}, reaching it by a sweep across the other zones (WF-1)`, async () => {
      // The pointer enters at the left edge and sweeps to the target at about 1 px/ms: fast enough to be "passing through",
      // yet it spends 400 ms or more over each zone it crosses, beyond the 160 ms hover dwell. Before hover intent, crossing
      // Content focused it mid-sweep and Content's right-docked panel then covered Growth.
      for (let trial = 1; trial <= 2; trial++) {
        let attempts = 0;
        for (;;) {
          attempts++;
          const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
          try {
            await openStudio(page, server.baseUrl);
            const gap = await sweep(page, 20, x, 520);
            if (gap > MAX_VALID_GAP_MS && attempts < 4) continue; // harness stalled: discard this attempt, do not judge it
            await waitStudio(page, (st) => st.locked === id, LOCK_MS, `${id} locked (trial ${trial}, attempt ${attempts}, longest pointer gap ${gap} ms)`);
            await page.mouse.click(x, 520);
            await page.waitForURL("**" + route, { timeout: 30_000 });
            break;
          } finally {
            await ctx.close();
          }
        }
      }
    });
  }

  it("a slow, deliberate pointer still focuses the zone it rests on", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await openStudio(page, server.baseUrl);
      await page.mouse.move(700, 380);
      for (let i = 0; i < 12; i++) {
        await page.mouse.move(700 + i * 3, 380);
        await page.waitForTimeout(60); // about 50 px/s: far below the pass-through speed
      }
      await waitStudio(page, (s) => s.focused === "content", 15_000, "slow hover focuses content");
    } finally {
      await ctx.close();
    }
  });
});

describe("touch and fallbacks", () => {
  it("tablet (768 px, touch): tap focuses a department, a second tap enters it (I5)", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.tablet);
    try {
      const s = await openStudio(page, server.baseUrl);
      assert.equal(s.mode, "full");
      const ROUTE = { engineering: "/services/digital-engineering", content: "/services/content-studio", growth: "/services/growth-lab" };
      // The portrait camera frames the departments differently from the desktop one, so do not assume which zone is
      // under the finger: tap, read which department took focus, then tap again and expect that department's page.
      await page.touchscreen.tap(384, 300);
      const focused = await waitStudio(page, (x) => !!x.focused, 15_000, "first tap focuses a department");
      await waitStudio(page, (x) => x.locked === focused.focused, LOCK_MS, "camera locks");
      assert.equal(new URL(page.url()).pathname, "/", "the first tap must not navigate");
      await page.touchscreen.tap(384, 300);
      await page.waitForURL("**" + ROUTE[focused.focused], { timeout: 30_000 });
    } finally {
      await ctx.close();
    }
  });

  for (const [label, vp] of [
    ["phone portrait", { name: "phone", viewport: { width: 390, height: 844 }, context: { hasTouch: true, isMobile: true } }],
    ["phone landscape", { name: "phone-landscape", viewport: { width: 844, height: 390 }, context: { hasTouch: true, isMobile: true } }],
  ]) {
    it(`${label} gets the lightweight studio: no canvas, all three service links`, async () => {
      const { ctx, page } = await newPage(browser, vp);
      try {
        await page.goto(server.baseUrl + "/", { waitUntil: "load" });
        const s = await waitStudio(page, (x) => x.mode !== "pending", 30_000, "studio mode");
        assert.equal(s.mode, "lite");
        assert.equal(await page.locator("canvas").count(), 0);
        const links = await page.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="/services/"]')].map((a) => a.getAttribute("href")))]);
        assert.deepEqual(links.sort(), ["/services/content-studio", "/services/digital-engineering", "/services/growth-lab"]);
      } finally {
        await ctx.close();
      }
    });
  }

  it("without WebGL the lightweight studio is used (I6)", async () => {
    const noGl = await launchBrowser(["--disable-3d-apis", "--disable-gpu", "--disable-webgl", "--disable-webgl2"]);
    try {
      const { ctx, page } = await newPage(noGl, VIEWPORTS.desktop);
      await page.goto(server.baseUrl + "/", { waitUntil: "load" });
      const s = await waitStudio(page, (x) => x.mode !== "pending", 30_000, "studio mode");
      assert.equal(s.mode, "lite");
      assert.equal(await page.locator("canvas").count(), 0);
      assert.ok((await page.locator('a[href^="/services/"]').count()) >= 3);
      await ctx.close();
    } finally {
      await noGl.close();
    }
  });

  it("reduced motion skips the intro and locks focus almost immediately (I8)", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop, { reducedMotion: "reduce" });
    try {
      const s = await openStudio(page, server.baseUrl);
      assert.equal(s.mode, "full");
      assert.equal(await page.getByRole("button", { name: /skip intro/i }).count(), 0, "no intro to skip");
      await page.mouse.move(260, 520, { steps: 6 });
      const t0 = Date.now();
      await waitStudio(page, (x) => x.locked === "engineering", 15_000, "locked under reduced motion");
      assert.ok(Date.now() - t0 < 5000, "lock is quick under reduced motion");
      assert.equal((await studioState(page)).intro, "done");
    } finally {
      await ctx.close();
    }
  });
});
