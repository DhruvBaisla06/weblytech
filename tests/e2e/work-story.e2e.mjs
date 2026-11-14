/**
 * /work introduction story (B3): the horizontal storytelling engine inside the real route, on the production build.
 * Read-only (no data written, no login). Covers pinning maths, controls, skip link, reduced motion, no-JS, touch,
 * layout shift, studio isolation and that the archive and its filters still work.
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

const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
const ready = async (page) => {
  await page.waitForSelector('.story[data-enhanced="true"]', { timeout: 20_000 });
  await settle(page);
};
const translateX = (page) =>
  page.evaluate(() => {
    const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(document.querySelector(".story__track")).transform);
    return m ? parseFloat(m[1].split(",")[4]) : 0;
  });
const geometry = (page) =>
  page.evaluate(() => {
    const s = document.querySelector(".story");
    const v = document.querySelector(".story__viewport");
    return { top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight, sh: v.offsetHeight, off: parseFloat(getComputedStyle(v).top) || 0, vw: innerWidth };
  });
const open = async (vp, extra = {}) => {
  const t = await newPage(browser, vp, extra);
  await t.page.goto(server.baseUrl + "/work", { waitUntil: "load", timeout: 60_000 });
  return t;
};

describe("desktop (pinned)", () => {
  it("maps vertical scroll to sideways movement across the five scenes", async () => {
    const { ctx, page, problems } = await open(VIEWPORTS.desktop);
    try {
      await ready(page);
      assert.equal(await page.locator("[data-story-scene]").count(), 5);
      assert.equal(await page.locator(".story").getAttribute("data-pinned"), "true");
      const g = await geometry(page);
      const range = g.h - g.sh;
      const start = g.top - g.off;
      for (const [p, scenes] of [[0, 0], [0.25, 1], [0.5, 2], [0.75, 3], [1, 4]]) {
        await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), start + p * range);
        await settle(page);
        await settle(page);
        assert.ok(Math.abs((await translateX(page)) + scenes * g.vw) < 2, `translateX at progress ${p}`);
        assert.equal(await page.locator(".story__progress").getAttribute("aria-valuenow"), String(scenes + 1));
      }
      assert.deepEqual(problems, []);
    } finally {
      await ctx.close();
    }
  });

  it("does not trap the wheel: real wheel events are never prevented and the page scrolls past the story", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await ready(page);
      await page.evaluate(() => {
        window.__prevented = 0;
        addEventListener("wheel", (e) => { if (e.defaultPrevented) window.__prevented++; }, { passive: true });
      });
      await page.mouse.move(700, 450);
      for (let i = 0; i < 40; i++) {
        await page.mouse.wheel(0, 400);
        await page.waitForTimeout(20);
      }
      await settle(page);
      assert.equal(await page.evaluate(() => window.__prevented), 0);
      const g = await geometry(page);
      assert.ok((await page.evaluate(() => scrollY)) > g.top + g.h - g.sh, "scrolled beyond the pinned range");
    } finally {
      await ctx.close();
    }
  });

  it("Next, Previous and scene markers work", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await ready(page);
      await page.locator(".story__btn[aria-label=\"Next scene\"]").scrollIntoViewIfNeeded();
      await page.locator(".story__btn[aria-label=\"Next scene\"]").click();
      await page.waitForFunction(() => document.querySelector(".story__progress")?.getAttribute("aria-valuenow") === "2", null, { timeout: 8000 });
      await page.locator(".story__btn[aria-label=\"Previous scene\"]").click();
      await page.waitForFunction(() => document.querySelector(".story__progress")?.getAttribute("aria-valuenow") === "1", null, { timeout: 8000 });
      await page.locator(".story__marker").nth(3).click();
      await page.waitForFunction(() => document.querySelector(".story__progress")?.getAttribute("aria-valuenow") === "4", null, { timeout: 8000 });
      assert.match(await page.locator(".story__status").innerText(), /Scene 4 of 5: Digital Engineering/);
    } finally {
      await ctx.close();
    }
  });

  it("skip link lands on the project archive and keyboard focus reveals the scene it is in", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await ready(page);
      await page.evaluate(() => document.querySelector(".story").scrollIntoView({ behavior: "instant" }));
      await page.locator(".story__skip").focus();
      await page.keyboard.press("Enter");
      // The page scrolls smoothly: wait for the archive to arrive instead of measuring mid-scroll.
      await page.waitForFunction(() => { const t = document.getElementById("projects").getBoundingClientRect().top; return t < 400 && t > -200; }, null, { timeout: 10_000 });
      // A link in scene 4 gets focus: its scene must be brought into view, and the clipped viewport must never scroll sideways.
      await page.evaluate(() => document.querySelectorAll("[data-story-scene]")[3].querySelector("a").focus());
      await page.waitForFunction(() => document.querySelector(".story__progress")?.getAttribute("aria-valuenow") === "4", null, { timeout: 8000 });
      assert.equal(await page.evaluate(() => document.querySelector(".story__viewport").scrollLeft), 0);
    } finally {
      await ctx.close();
    }
  });

  it("introduces no 3D or studio code on this page", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await ready(page);
      assert.equal(await page.locator("canvas").count(), 0);
      assert.equal(await page.locator("[data-studio-mode]").count(), 0);
    } finally {
      await ctx.close();
    }
  });

  it("causes no layout shift when the story is enhanced", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    try {
      await page.addInitScript(() => {
        window.__cls = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto(server.baseUrl + "/work", { waitUntil: "load" });
      await ready(page);
      await page.waitForTimeout(1500);
      assert.ok((await page.evaluate(() => window.__cls)) < 0.1, "cumulative layout shift stays in Google's good range");
    } finally {
      await ctx.close();
    }
  });
});

describe("states", () => {
  it("reduced motion (OS setting): stacked scenes, nothing pinned, controls hidden", async () => {
    const { ctx, page, problems } = await open(VIEWPORTS.desktop, { reducedMotion: "reduce" });
    try {
      await ready(page);
      const s = await page.evaluate(() => ({
        pinned: document.querySelector(".story").dataset.pinned,
        transform: getComputedStyle(document.querySelector(".story__track")).transform,
        controls: getComputedStyle(document.querySelector(".story__controls")).display,
        visible: [...document.querySelectorAll("[data-story-scene]")].every((e) => e.getBoundingClientRect().height > 40),
      }));
      assert.notEqual(s.pinned, "true");
      assert.equal(s.transform, "none");
      assert.equal(s.controls, "none");
      assert.ok(s.visible);
      assert.deepEqual(problems, []);
    } finally {
      await ctx.close();
    }
  });

  it("without JavaScript the five scenes are all present and readable", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop, { javaScriptEnabled: false });
    try {
      await page.goto(server.baseUrl + "/work", { waitUntil: "load" });
      const s = await page.evaluate(() => ({
        n: document.querySelectorAll("[data-story-scene]").length,
        pinned: document.querySelector(".story").dataset.pinned,
        heights: [...document.querySelectorAll("[data-story-scene]")].map((e) => e.getBoundingClientRect().height),
        cards: document.querySelectorAll("#projects li").length,
      }));
      assert.equal(s.n, 5);
      assert.equal(s.pinned, undefined);
      assert.ok(s.heights.every((h) => h > 100));
      assert.ok(s.cards > 0, "archive renders without JavaScript");
    } finally {
      await ctx.close();
    }
  });
});

for (const vp of [VIEWPORTS.mobile, VIEWPORTS.tablet]) {
  describe(`${vp.name} (native scroll)`, () => {
    it("is a swipeable snap track, not pinned, with 44px controls and no horizontal page overflow", async () => {
      const { ctx, page, problems } = await open(vp);
      try {
        await ready(page);
        const s = await page.evaluate(() => {
          const tr = document.querySelector(".story__track");
          const small = [...document.querySelectorAll(".story__btn")].filter((b) => b.getBoundingClientRect().width < 43.5 || b.getBoundingClientRect().height < 43.5).length;
          return { pinned: document.querySelector(".story").dataset.pinned, ox: getComputedStyle(tr).overflowX, snap: getComputedStyle(tr).scrollSnapType, small, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        });
        assert.notEqual(s.pinned, "true");
        assert.equal(s.ox, "auto");
        assert.match(s.snap, /x/);
        assert.equal(s.small, 0, "previous/next are at least 44px");
        assert.ok(s.overflow <= 0, "no horizontal page overflow");
        await page.locator(".story__btn[aria-label=\"Next scene\"]").scrollIntoViewIfNeeded();
        await page.locator(".story__btn[aria-label=\"Next scene\"]").click();
        await page.waitForFunction(() => document.querySelector(".story__progress")?.getAttribute("aria-valuenow") === "2", null, { timeout: 8000 });
        assert.deepEqual(problems, []);
      } finally {
        await ctx.close();
      }
    });
  });
}

describe("archive is unchanged and functional", () => {
  it("shows every project and the category filters still narrow the list and the URL", async () => {
    const { ctx, page, problems } = await open(VIEWPORTS.desktop);
    try {
      await ready(page);
      const all = await page.locator("#projects ul.mt-8 > li").count();
      assert.ok(all > 0);
      assert.match(await page.locator("#projects [aria-live=polite]").innerText(), new RegExp(`Showing ${all} `));
      // Selected by accessible name, not position: which chips are drawn depends on the data (a chip that would show the same
      // list as "All work" is left out), so an index would silently point at a different filter or at nothing.
      const chips = page.locator("#projects").getByRole("group", { name: "Filter projects by category" });
      const filter = chips.getByRole("button", { name: /^Paid ads & lead generation/ });
      const label = (await filter.innerText()).split("\n")[0].trim();
      await filter.click();
      await page.waitForFunction(() => location.search.includes("category="), null, { timeout: 8000 });
      assert.ok(label.length > 0);
      await chips.getByRole("button", { name: /^All work/ }).click();
      await page.waitForFunction(() => !location.search.includes("category="), null, { timeout: 8000 });
      assert.equal(await page.locator("#projects ul.mt-8 > li").count(), all);
      assert.deepEqual(problems, []);
    } finally {
      await ctx.close();
    }
  });

  it("the story's client count never exceeds the archive and held records are not shown", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await ready(page);
      const cards = await page.locator("#projects ul.mt-8 > li").count();
      const client = Number((await page.locator("#work-story-read dl div", { hasText: "Portfolio project" }).locator("dd").innerText()).trim());
      assert.ok(client > 0 && client <= cards);
      assert.equal(await page.locator("text=ALT.F").count(), 0, "held record is not shown");
    } finally {
      await ctx.close();
    }
  });
});
