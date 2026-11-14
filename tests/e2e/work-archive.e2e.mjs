/**
 * Work archive polish (Phase 2L, batch 3), in a real browser against the production build:
 *   - redundant filter chips (count equal to the total) are not drawn, unless active
 *   - long brand names wrap inside their typographic cards instead of running past the bottom edge
 *   - a card left alone on the last row spans the row and lays out sideways (and nothing else changes)
 *   - the archive itself is untouched: the same 17 slugs, in the same order, with the held projects absent
 *
 * Read-only: nothing is submitted and no request leaves the local server.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { launchBrowser, newPage, startServer, VIEWPORTS } from "./helpers.mjs";

/** The published archive as of the Phase 2L baseline: slugs and display order. Held projects are deliberately absent. */
const EXPECTED_ORDER = [
  "world-of-wellness-and-skin",
  "parryah-infra",
  "tama-brewberry",
  "soha-group",
  "nourished-with-ruchika-chawla",
  "bullzfy",
  "elementum-education",
  "syncfit",
  "neem-and-clay",
  "cerise-clothing",
  "misfits",
  "fourine-enterprise",
  "mojoji",
  "faridabad-realty",
  "everyday-fitness-faridabad",
  "fitfuel-fitness-faridabad",
  "the-vault-fitness-combat",
];
const width = (w, h = 900) => ({ name: `${w}px`, viewport: { width: w, height: h }, context: w < 800 ? { hasTouch: true, isMobile: true } : {} });
const realProblems = (problems) => problems.filter((p) => !/was preloaded using link preload but not used/.test(p));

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

async function open(vp, search = "") {
  const t = await newPage(browser, vp);
  await t.page.goto(`${server.baseUrl}/work${search}`, { waitUntil: "load" });
  await t.page.locator("#projects ul.mt-8 > li").first().waitFor();
  await t.page.waitForTimeout(700); // hydration + the grid's entrance animation
  return t;
}

const chipTexts = (page) => page.locator("#projects").getByRole("group", { name: "Filter projects by category" }).getByRole("button").evaluateAll((els) => els.map((e) => ({ name: e.innerText.replace(/\s+/g, " ").trim(), pressed: e.getAttribute("aria-pressed"), disabled: e.disabled })));

/** Geometry of the grid: the cards, which row each is on, and how the last row is laid out. */
const grid = (page) =>
  page.evaluate(() => {
    const ul = document.querySelector("#projects ul.mt-8");
    const lis = [...ul.children].filter((l) => l.getBoundingClientRect().width > 0);
    const rows = {};
    for (const l of lis) (rows[Math.round(l.getBoundingClientRect().top + scrollY)] ||= []).push(l);
    const ordered = Object.keys(rows).map(Number).sort((a, b) => a - b).map((k) => rows[k]);
    const gridW = ul.getBoundingClientRect().width;
    const last = ordered.at(-1);
    const article = last.at(-1).querySelector("article");
    const cover = article.children[0].getBoundingClientRect();
    const body = article.children[1].getBoundingClientRect();
    return {
      count: lis.length,
      rowSizes: ordered.map((r) => r.length),
      lastRowWidths: last.map((l) => Math.round((l.getBoundingClientRect().width / gridW) * 100)),
      lastIsWide: last.length === 1 && lis.length > 1 && last[0].getBoundingClientRect().width >= gridW * 0.97,
      lastSideBySide: cover.right <= body.left + 1,
      lastCoverWidthPct: Math.round((cover.width / article.getBoundingClientRect().width) * 100),
      hrefs: lis.map((l) => l.querySelector("a[href^='/work/']")?.getAttribute("href")),
    };
  });

describe("filter chips", () => {
  it("draws no category chip that would show the same list as All work", async () => {
    const { ctx, page, problems } = await open(VIEWPORTS.desktop);
    try {
      const chips = await chipTexts(page);
      const total = Number(/(\d+)$/.exec(chips[0].name)[1]);
      assert.match(chips[0].name, /^All work \d+$/);
      for (const c of chips.slice(1)) assert.notEqual(Number(/(\d+)$/.exec(c.name)[1]), total, `"${c.name}" repeats the whole list`);
      const names = chips.map((c) => c.name).join(" | ");
      assert.doesNotMatch(names, /Social media & content|Brand shoots & video/);
      assert.match(names, /Web & software \d+/);
      assert.match(names, /Paid ads & lead generation \d+/);
      assert.deepEqual(realProblems(problems), []);
    } finally {
      await ctx.close();
    }
  });

  it("an empty category is still listed, disabled", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      const empty = (await chipTexts(page)).find((c) => /^Branding & creative 0$/.test(c.name));
      assert.ok(empty, "Branding & creative (0) is listed");
      assert.equal(empty.disabled, true);
    } finally {
      await ctx.close();
    }
  });

  it("a redundant chip stays visible and pressed while its filter is active (shared link), and goes when switched off", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop, "?category=social-content");
    try {
      const chips = page.locator("#projects").getByRole("group", { name: "Filter projects by category" });
      const active = chips.getByRole("button", { name: /^Social media & content/ });
      assert.equal(await active.count(), 1, "the active chip is drawn");
      assert.equal(await active.getAttribute("aria-pressed"), "true");
      await chips.getByRole("button", { name: /^All work/ }).click();
      await page.waitForFunction(() => !location.search.includes("category="), null, { timeout: 8000 });
      await page.waitForTimeout(500);
      assert.equal(await chips.getByRole("button", { name: /^Social media & content/ }).count(), 0, "the redundant chip is gone again");
    } finally {
      await ctx.close();
    }
  });

  it("the remaining chips still filter, and the URL follows", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      const chips = page.locator("#projects").getByRole("group", { name: "Filter projects by category" });
      await chips.getByRole("button", { name: /^Web & software/ }).click();
      await page.waitForFunction(() => location.search.includes("category=web-software"), null, { timeout: 8000 });
      await page.waitForTimeout(700);
      assert.ok((await grid(page)).count < EXPECTED_ORDER.length, "the list narrowed");
    } finally {
      await ctx.close();
    }
  });
});

describe("long names stay inside their typographic cards", () => {
  for (const w of [390, 768, 1024, 1280, 1440]) {
    it(`${w}px: no cover title runs past its card`, async () => {
      const { ctx, page } = await open(width(w));
      try {
        const clipped = await page.evaluate(() => {
          const bad = [];
          document.querySelectorAll("#projects article").forEach((a) => {
            const title = a.querySelector("div[aria-hidden='true'] p.font-display");
            if (!title) return;
            const cover = title.closest("div.relative.overflow-hidden").getBoundingClientRect();
            const t = title.getBoundingClientRect();
            if (t.bottom > cover.bottom - 1 || t.top < cover.top) bad.push(`${title.textContent} (text bottom ${Math.round(t.bottom - cover.bottom)}px past the cover edge)`);
          });
          return bad;
        });
        assert.deepEqual(clipped, []);
      } finally {
        await ctx.close();
      }
    });
  }
});

describe("a card left alone on the last row", () => {
  for (const w of [1024, 1280, 1440]) {
    it(`${w}px (3 columns): it spans the row and lays out sideways`, async () => {
      const { ctx, page } = await open(width(w));
      try {
        const g = await grid(page);
        assert.deepEqual(g.rowSizes.slice(0, -1), [1, 3, 3, 3, 3, 3], "the lead card, then full rows of three");
        assert.equal(g.rowSizes.at(-1), 1, "one card is left for the last row");
        assert.equal(g.lastIsWide, true, `it spans the row (${g.lastRowWidths}% of the grid)`);
        assert.equal(g.lastSideBySide, true, "cover and text sit side by side");
        assert.ok(g.lastCoverWidthPct >= 35 && g.lastCoverWidthPct <= 45, `the picture takes about 40% (${g.lastCoverWidthPct}%)`);
      } finally {
        await ctx.close();
      }
    });
  }

  it("768px (2 columns): 16 cards pair up, so there is no lone card and nothing changes", async () => {
    const { ctx, page } = await open(width(768, 1024));
    try {
      const g = await grid(page);
      assert.deepEqual(g.rowSizes, [1, 2, 2, 2, 2, 2, 2, 2, 2]);
      assert.equal(g.lastIsWide, false);
    } finally {
      await ctx.close();
    }
  });

  it("390px (1 column): nothing special, the card stays a normal stacked card", async () => {
    const { ctx, page } = await open(width(390, 844));
    try {
      const g = await grid(page);
      assert.equal(g.lastSideBySide, false);
      assert.equal(new Set(g.rowSizes).size, 1);
    } finally {
      await ctx.close();
    }
  });

  for (const w of [768, 1440]) {
    it(`${w}px: a filtered list of two (the lead and one card) also gives the lone card the full row`, async () => {
      const { ctx, page } = await open(width(w, w < 800 ? 1024 : 900), "?category=web-software");
      try {
        const g = await grid(page);
        assert.equal(g.count, 2);
        assert.equal(g.lastIsWide, true, `the second card spans the row (${g.lastRowWidths}%)`);
        assert.equal(g.lastSideBySide, true);
      } finally {
        await ctx.close();
      }
    });
  }

  it("1440px: when the last row has two cards (no lone card) they keep equal widths and the stacked layout", async () => {
    const { ctx, page } = await open(width(1440), "?category=paid-leadgen");
    try {
      const g = await grid(page);
      assert.equal(g.rowSizes.at(-1), 2);
      assert.equal(new Set(g.lastRowWidths).size, 1, `equal widths (${g.lastRowWidths})`);
      assert.equal(g.lastSideBySide, false);
    } finally {
      await ctx.close();
    }
  });
});

describe("the archive itself is unchanged", () => {
  for (const vp of [VIEWPORTS.desktop, VIEWPORTS.mobile]) {
    it(`${vp.name}: the same 17 slugs in the same order; held projects absent`, async () => {
      const { ctx, page } = await open(vp);
      try {
        const g = await grid(page);
        assert.deepEqual(g.hrefs, EXPECTED_ORDER.map((s) => `/work/${s}`));
        assert.equal(g.count, 17);
        const html = await page.content();
        assert.doesNotMatch(html, /omaxe|alt-f-coworking/i);
      } finally {
        await ctx.close();
      }
    });
  }

  it("the first card is still the full-width lead, and every card keeps the neutral Portfolio project label", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      const info = await page.evaluate(() => {
        const ul = document.querySelector("#projects ul.mt-8");
        const first = ul.children[0].getBoundingClientRect();
        return { firstWidthPct: Math.round((first.width / ul.getBoundingClientRect().width) * 100), labels: [...ul.querySelectorAll("article")].map((a) => /Portfolio project/i.test(a.innerText)) };
      });
      assert.equal(info.firstWidthPct, 100);
      assert.ok(info.labels.every(Boolean));
    } finally {
      await ctx.close();
    }
  });
});
