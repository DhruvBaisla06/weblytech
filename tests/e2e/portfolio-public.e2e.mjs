/**
 * Public portfolio rules from the owner's Phase 2 decisions (2026-11-14), in a real browser against the production build:
 *  - the neutral "Portfolio project" label replaces "Client work";
 *  - while the visibility switches in src/content/projects.ts are off, no portfolio project card, project page or
 *    project-related section shows an Instagram handle, an Instagram link or a reel button;
 *  - the generic "Objective / Direction" sections are not shown;
 *  - the Work section is a designed placeholder, and the retained service lists still render.
 *
 * The scope of the Instagram check is deliberately the portfolio: project pages, project cards (archive, homepage selected work,
 * service-page related work) and the sections that contain them. Company-level links elsewhere (for example a footer link to
 * Webly Tech's own profile) are outside this restriction and are NOT forbidden here.
 *
 * Handles are listed by hand because the stored data keeps them: tests/portfolio.test.ts proves they are still on file.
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
/** The 10 handles stored on published projects. None may be rendered while handles are not approved. */
const HANDLES = [
  "@worldofwellnessandskin",
  "@parryahinfra",
  "@tamabreweryandworldkitchen",
  "@sohagroupofficial",
  "@nourishedwithruchikachawla",
  "@bullzfy",
  "@_misfits_official",
  "@fourine.enterprise",
  "@mojoji.in",
  "@faridabadrealty",
];
const ANY_HANDLE = /(^|[\s(>])@[a-z0-9._]{3,}/i;
// innerText applies the CSS uppercase transform of small labels, so label checks are case-insensitive.
const REEL_BUTTON = /featured reel|watch the reel|view on instagram|view the brand on instagram/i;

const SCOPE = {
  "world-of-wellness-and-skin": 5,
  "tama-brewberry": 2,
  "nourished-with-ruchika-chawla": 4,
  syncfit: 6,
};

let projectPaths;
async function paths() {
  if (!projectPaths) {
    const html = await (await fetch(server.baseUrl + "/work")).text();
    projectPaths = [...new Set([...html.matchAll(/href="(\/work\/[a-z0-9-]+)"/g)].map((m) => m[1]))];
  }
  return projectPaths;
}

describe("project pages", () => {
  it("show a neutral label, a Department row and an imagery placeholder, and no handle, Instagram link, reel button or generic Direction", async () => {
    const list = await paths();
    assert.equal(list.length, 17, "17 published projects");
    const { ctx, page, problems } = await newPage(browser, VIEWPORTS.desktop);
    for (const path of list) {
      await page.goto(server.baseUrl + path, { waitUntil: "load" });
      const r = await page.evaluate(() => {
        const main = document.querySelector("main");
        return {
          text: main.innerText,
          instagramLinks: main.querySelectorAll('a[href*="instagram.com"]').length,
          h2: [...main.querySelectorAll("h2")].map((h) => h.textContent.trim()),
          navLinks: [...main.querySelectorAll('nav[aria-label="On this page"] a')].map((a) => a.textContent.trim()),
          dt: [...main.querySelectorAll("dt")].map((d) => d.textContent.trim()),
          placeholder: document.querySelector('[data-testid="imagery-placeholder"]')?.innerText ?? null,
        };
      });
      assert.equal(r.instagramLinks, 0, `${path}: no Instagram link in the project page`);
      assert.doesNotMatch(r.text, REEL_BUTTON, `${path}: no reel or Instagram button wording`);
      for (const h of HANDLES) assert.ok(!r.text.includes(h), `${path}: handle ${h} is not shown`);
      assert.doesNotMatch(r.text, ANY_HANDLE, `${path}: no @handle of any kind`);
      assert.ok(!r.dt.includes("Instagram"), `${path}: no Instagram row`);
      assert.ok(!r.h2.includes("Direction") && !r.navLinks.includes("Direction"), `${path}: generic Direction section is not shown`);
      assert.match(r.text, /portfolio project/i, `${path}: neutral label`);
      assert.doesNotMatch(r.text, /client work|named brand/i, `${path}: old label is gone`);
      assert.ok(r.dt.includes("Department") && !r.dt.includes("Lead team"), `${path}: Department row`);
      assert.match(r.placeholder ?? "", /Project imagery is not published yet\./, `${path}: placeholder text`);
      assert.doesNotMatch(r.text, /are being prepared|published on Instagram|where it lives/, `${path}: old Work-section copy is gone`);
      assert.match(r.text, /Results are published only when they are verified with a source and a period\./, `${path}: results wording`);
    }
    // Console errors, warnings and page errors must be absent. "requestfailed" entries are excluded here only because this test
    // moves through 17 pages quickly, which cancels Next's background prefetches; a genuinely missing file shows up as a console error.
    assert.deepEqual(problems.filter((p) => !/^requestfailed:/.test(p) && !/was preloaded using link preload but not used/.test(p)), []);
    await ctx.close();
  });

  it("still render the retained service lists exactly (a sample with different list lengths)", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    for (const [slug, count] of Object.entries(SCOPE)) {
      await page.goto(`${server.baseUrl}/work/${slug}`, { waitUntil: "load" });
      assert.equal(await page.locator('section[aria-labelledby="scope"] ul > li').count(), count, `${slug}: ${count} services`);
    }
    await ctx.close();
  });

  it("keep the Scope of work heading and the Brand and Industry rows", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    await page.goto(`${server.baseUrl}/work/world-of-wellness-and-skin`, { waitUntil: "load" });
    assert.equal(norm(await page.locator("h2#scope").textContent()), "Scope of work");
    const dt = await page.locator("main dl dt").allTextContents();
    assert.ok(dt.includes("Brand") && dt.includes("Industry"));
    await ctx.close();
  });
});

describe("project cards and project-related sections", () => {
  /** Every card in the given scope has no handle, and the surrounding section has no project Instagram link or reel button. */
  async function checkCards(path, sectionSelector) {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    await page.goto(server.baseUrl + path, { waitUntil: "load" });
    const r = await page.evaluate((sel) => {
      const sections = [...document.querySelectorAll(sel)];
      const cards = sections.flatMap((s) => [...s.querySelectorAll('a[href^="/work/"]')].map((a) => (a.closest("li") ?? a).innerText));
      return {
        sections: sections.length,
        cards,
        instagramLinks: sections.flatMap((s) => [...s.querySelectorAll('a[href*="instagram.com"]')]).length,
        text: sections.map((s) => s.innerText).join("\n"),
      };
    }, sectionSelector);
    await ctx.close();
    assert.ok(r.sections > 0 && r.cards.length > 0, `${path}: found ${r.cards.length} project cards`);
    assert.equal(r.instagramLinks, 0, `${path}: no Instagram link in the project section`);
    assert.doesNotMatch(r.text, REEL_BUTTON, `${path}: no reel button`);
    for (const card of r.cards) {
      for (const h of HANDLES) assert.ok(!card.includes(h), `${path}: card shows ${h}`);
      assert.doesNotMatch(card, ANY_HANDLE, `${path}: card shows an @handle`);
      assert.match(card, /portfolio project/i, `${path}: card label`);
      assert.doesNotMatch(card, /client work/i, `${path}: old label on a card`);
    }
    return r.cards.length;
  }

  it("the /work archive", async () => {
    assert.equal(await checkCards("/work", "#projects"), 17);
  });

  it("the homepage Selected work section", async () => {
    assert.equal(await checkCards("/", 'section[aria-labelledby="work-title"]'), 3);
  });

  for (const path of ["/services/content-studio", "/services/growth-lab", "/services/digital-engineering"]) {
    it(`related work on ${path}`, async () => {
      const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
      await page.goto(server.baseUrl + path, { waitUntil: "load" });
      const sel = await page.evaluate(() => {
        const a = document.querySelector('main a[href^="/work/"]');
        return a ? (a.closest("section")?.id ? `#${a.closest("section").id}` : null) : null;
      });
      await ctx.close();
      assert.ok(sel !== undefined, "related-work section located");
      await checkCards(path, sel ? `main ${sel}` : 'main section:has(a[href^="/work/"])');
    });
  }

  it("the /work legend and story use the neutral label, with no direct-delivery wording", async () => {
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    await page.goto(server.baseUrl + "/work", { waitUntil: "load" });
    const text = norm(await page.locator("main").innerText());
    // The legend lists the three work types. The concept and capability descriptions keep their own "Not client work" wording.
    const legend = (await page.locator("main dl").first().locator("dt").allTextContents()).map((t) => norm(t).toLowerCase());
    assert.deepEqual(legend, ["portfolio project", "concept", "capability showcase"]);
    assert.match(text, /A project in Webly Tech's portfolio\./);
    assert.doesNotMatch(text, /delivered for the named brand|named brand|client projects?\b/i);
    assert.match(text, /Each project lists the services we delivered\./);
    assert.doesNotMatch(text, /links to the work where it lives/);
    await ctx.close();
  });
});

describe("hidden values are not in the page source or data payload", () => {
  // Portfolio-specific tokens only: a reel or project profile address, a stored handle, or the generic direction copy. Company-level
  // links are outside this restriction, so a bare "instagram.com" is deliberately not searched for.
  const PROJECT_INSTAGRAM = /instagram\.com\/(reels?\/|sohagroupofficial|bullzfy)/i;
  const GENERIC_DIRECTION = /build recall through premium daily content|clean visuals, tight edits|quiet visuals, strong recall/i;
  // Internal provenance and review notes (they can contain handles and Instagram addresses) are for the team, never the page.
  // Note content only: the empty field name "verificationNote": null that the payload still carries is not a note.
  const INTERNAL_NOTES = /Webly Tech Portfolio\.pdf|phone mock-up|confirm (the scope|it belongs)|Listed company|hidden until confirmed/i;

  it("the archive, the homepage, the service pages and every project page", async () => {
    const pages = ["/", "/work", "/services/content-studio", "/services/growth-lab", "/services/digital-engineering", ...(await paths())];
    for (const path of pages) {
      const html = await (await fetch(server.baseUrl + path)).text();
      assert.doesNotMatch(html, PROJECT_INSTAGRAM, `${path}: a project Instagram address is in the source or payload`);
      for (const h of HANDLES) assert.ok(!html.includes(h), `${path}: handle ${h} is in the source or payload`);
      assert.doesNotMatch(html, GENERIC_DIRECTION, `${path}: generic direction copy is in the source or payload`);
      assert.doesNotMatch(html, INTERNAL_NOTES, `${path}: an internal provenance or review note is in the source or payload`);
    }
  });
});

describe("privacy notice and page-level wording", () => {
  it("the privacy notice no longer describes Instagram links that are not shown", async () => {
    const text = norm(await (await fetch(server.baseUrl + "/privacy")).text());
    assert.match(text, /The public website does not embed social media content\./);
    assert.doesNotMatch(text, /Links to our work on Instagram/);
  });

  it("the /work meta description and the paid-ads filter text match the evidence", async () => {
    const html = await (await fetch(server.baseUrl + "/work")).text();
    const desc = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? "";
    assert.equal(desc, "Social media, brand shoots, reels and performance marketing from Webly Tech, for brands across real estate, wellness, fashion, food and fitness.");
    assert.doesNotMatch(desc, /software/i);
    const { ctx, page } = await newPage(browser, VIEWPORTS.desktop);
    await page.goto(server.baseUrl + "/work?category=paid-leadgen", { waitUntil: "load" });
    // The filter description is rendered once the page has hydrated and read the category from the URL.
    await page.waitForFunction(() => /performance marketing\./.test(document.querySelector("#projects")?.innerText ?? ""), null, { timeout: 15000 });
    const text = norm(await page.locator("#projects").innerText());
    assert.match(text, /Meta campaigns and performance marketing\./);
    assert.doesNotMatch(text, /Google/);
    await ctx.close();
  });

  it("held projects are still not published", async () => {
    for (const slug of ["omaxe-ltd", "alt-f-coworking"]) assert.equal((await fetch(`${server.baseUrl}/work/${slug}`)).status, 404, slug);
    assert.ok(!(await paths()).includes("/work/omaxe-ltd") && !(await paths()).includes("/work/alt-f-coworking"));
  });
});
