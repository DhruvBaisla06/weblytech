/**
 * Pointer-target size suite (W1, A3). Measures the EFFECTIVE hit area of every interactive element, including the invisible
 * expansion added by the shared pointer-target rule in globals.css (and the .tap-min / .tap-link utilities), by probing with
 * elementFromPoint.
 *
 * Floors: 24 px for every pointer (WCAG 2.2 AA 2.5.8) and 44 px on touch and phone-width viewports (project target).
 * One rounding pixel of tolerance. Exempt: links inside running text, the visually hidden skip link, disabled controls.
 * Documented exception: the eight configurator progress segments are 44 px tall but only about 34 px wide on a phone
 * (eight of them share a 358 px row); they must still meet the 24 px AA minimum.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { EFFECTIVE_TARGETS, launchBrowser, newPage, ROUTES, startServer, VIEWPORTS } from "./helpers.mjs";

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

const TOLERANCE = 1;
const FLOORS = [
  [VIEWPORTS.desktop, 24],
  [VIEWPORTS.tablet, 44],
  [VIEWPORTS.mobile, 44],
];

for (const [vp, floor] of FLOORS) {
  describe(`${vp.name}: every interactive element has at least a ${floor}px effective target`, () => {
    for (const [name, route] of ROUTES) {
      it(`${name}`, async () => {
        const { ctx, page } = await newPage(browser, vp);
        try {
          await page.goto(server.baseUrl + route, { waitUntil: "load" });
          await page.waitForTimeout(name === "home" ? 4000 : 1500);
          const targets = await page.evaluate(EFFECTIVE_TARGETS);
          assert.ok(targets.length > 0, "found interactive elements");
          const failures = targets
            .filter((t) => !t.sr && !t.inline)
            .filter((t) => {
              const min = Math.min(t.w, t.h);
              const need = /^Step \d/.test(t.text) ? 24 : floor; // documented exception for the progress segments
              return min < need - TOLERANCE;
            })
            .map((t) => `${t.w}x${t.h} <${t.tag}> "${t.text}"`);
          assert.deepEqual(failures, [], `targets below ${floor}px`);
        } finally {
          await ctx.close();
        }
      });
    }
  });
}
