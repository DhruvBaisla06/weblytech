/**
 * Shared helpers for the browser (end-to-end) suites in this folder.
 *
 * Runner: Node's built-in test runner (`node --test`). Browser driver: `playwright-core`, using an installed Google
 * Chrome (channel "chrome"), no bundled browser download.
 *
 * Environment:
 *   E2E_BASE_URL        run against an existing deployment (staging preview, production smoke) instead of starting
 *                       `next start` locally. Nothing in these suites writes data, sends email or logs in.
 *   E2E_BROWSER_CHANNEL browser channel to launch (default "chrome"); E2E_CHROME_PATH for an explicit executable.
 *   E2E_SOFTWARE_GL=1   force software WebGL (CI machines without a GPU). Studio timings are then much slower.
 *   E2E_MAX_LONG_TASK_MS  threshold for the homepage start-up responsiveness test (default 3000).
 *   PLAYWRIGHT_CORE_DIR resolve `playwright-core` from this folder when it is not installed in the project.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const projectRoot = path.resolve(here, "..", "..");

export const VIEWPORTS = {
  desktop: { name: "desktop", viewport: { width: 1440, height: 900 }, context: {} },
  tablet: { name: "tablet", viewport: { width: 768, height: 1024 }, context: { hasTouch: true, isMobile: true } },
  mobile: { name: "mobile", viewport: { width: 390, height: 844 }, context: { hasTouch: true, isMobile: true } },
};

export const ROUTES = [
  ["home", "/"],
  ["digital-engineering", "/services/digital-engineering"],
  ["content-studio", "/services/content-studio"],
  ["growth-lab", "/services/growth-lab"],
  ["work", "/work"],
  ["project", "/work/world-of-wellness-and-skin"],
  ["about", "/about"],
  ["contact", "/contact"],
  ["privacy", "/privacy"],
];

/** Console messages that are known and harmless. Anything else on a page fails the smoke test. */
const BENIGN_CONSOLE = [
  /THREE\.Clock: This module has been deprecated/, // react-three-fiber 9.x
  /THREE\.WebGLProgram: Program Info Log/, // Windows ANGLE shader precision note
];

export function loadPlaywright() {
  const require = createRequire(import.meta.url);
  try {
    return require("playwright-core");
  } catch (first) {
    const dir = process.env.PLAYWRIGHT_CORE_DIR;
    if (dir) {
      try {
        return require(require.resolve("playwright-core", { paths: [dir] }));
      } catch {}
    }
    throw new Error(
      "playwright-core is not installed. It is a pinned devDependency: run `npm ci`. The suites also need a browser: an installed " +
        "Google Chrome (default), or `npx playwright-core install chromium` with E2E_BROWSER_CHANNEL=chromium. Set PLAYWRIGHT_CORE_DIR " +
        "to use a copy installed elsewhere. Original error: " +
        String(first.message).split("\n")[0],
    );
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function waitForHttp(url, ms) {
  const t0 = Date.now();
  let last;
  while (Date.now() - t0 < ms) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return;
      last = r.status;
    } catch (e) {
      last = e.message;
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`server did not become ready at ${url} (${last})`);
}

/**
 * Returns { baseUrl, stop }. Starts `next start` on a free port unless E2E_BASE_URL is set (run `npm run build` first).
 *
 * `env` overrides the neutral test environment below. By default the server has no database and no delivery channel, which is
 * the honest "online briefs are not open yet" state. A suite that needs the project form to be offered (contact.e2e) passes a
 * delivery channel that points at a loopback discard port: the form renders, and nothing can ever be delivered anywhere,
 * because every request that reaches the API in those suites is stubbed in the browser anyway.
 */
export async function startServer({ env = {} } = {}) {
  if (process.env.E2E_BASE_URL) return { baseUrl: process.env.E2E_BASE_URL.replace(/\/$/, ""), stop: async () => {} };
  if (!existsSync(path.join(projectRoot, ".next", "BUILD_ID"))) throw new Error("No production build found. Run `npm run build` before the browser suites.");
  const port = await freePort();
  const next = path.join(projectRoot, "node_modules", "next", "dist", "bin", "next");
  // DATABASE_URL is emptied on purpose: the public site runs in its no-database mode and nothing is written anywhere.
  const child = spawn(process.execPath, [next, "start", "-p", String(port), "-H", "127.0.0.1"], {
    cwd: projectRoot,
    env: { ...process.env, DATABASE_URL: "", RESEND_API_KEY: "", INQUIRY_EMAIL_FROM: "", INQUIRY_EMAIL_TO: "", INQUIRY_WEBHOOK_URL: "", NODE_ENV: "production", ...env },
    stdio: "ignore",
  });
  const baseUrl = `http://127.0.0.1:${port}`;
  await waitForHttp(baseUrl + "/", 90_000);
  return {
    baseUrl,
    stop: () =>
      new Promise((resolve) => {
        child.once("exit", () => resolve());
        child.kill();
        setTimeout(resolve, 3000);
      }),
  };
}

export async function launchBrowser(extraArgs = []) {
  const { chromium } = loadPlaywright();
  const args = [...extraArgs];
  if (process.env.E2E_SOFTWARE_GL === "1") args.push("--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist");
  const opts = { headless: true, args };
  if (process.env.E2E_CHROME_PATH) opts.executablePath = process.env.E2E_CHROME_PATH;
  else opts.channel = process.env.E2E_BROWSER_CHANNEL || "chrome";
  return chromium.launch(opts);
}

export async function newPage(browser, vp, extra = {}) {
  const ctx = await browser.newContext({ viewport: vp.viewport, ...vp.context, ...extra });
  const page = await ctx.newPage();
  const problems = [];
  page.on("console", (m) => {
    if (!["error", "warning"].includes(m.type())) return;
    const text = m.text();
    if (BENIGN_CONSOLE.some((re) => re.test(text))) return;
    problems.push(`${m.type()}: ${text.slice(0, 200)}`);
  });
  page.on("pageerror", (e) => problems.push("pageerror: " + String(e).slice(0, 200)));
  page.on("requestfailed", (r) => problems.push("requestfailed: " + r.url().slice(0, 120)));
  return { ctx, page, problems };
}

/** Reads the studio state exposed on the hero section's data attributes. */
export const studioState = (page) =>
  page.evaluate(() => {
    const s = document.querySelector("[data-studio-mode]");
    return s ? { mode: s.dataset.studioMode, intro: s.dataset.introStage, focused: s.dataset.focused, locked: s.dataset.locked } : null;
  });

export async function waitStudio(page, predicate, ms, label = "studio state") {
  const t0 = Date.now();
  let last = null;
  while (Date.now() - t0 < ms) {
    last = await studioState(page);
    if (last && predicate(last)) return last;
    await page.waitForTimeout(100);
  }
  throw new Error(`timed out waiting for ${label}; last state ${JSON.stringify(last)}`);
}

/** Goes to the homepage and waits until the studio is in full mode and the intro has finished. */
export async function openStudio(page, baseUrl, ms = 150_000) {
  await page.goto(baseUrl + "/", { waitUntil: "load" });
  const s = await waitStudio(page, (x) => x.mode !== "pending", 30_000, "studio mode");
  if (s.mode === "full") await waitStudio(page, (x) => x.intro === "done", ms, "intro done");
  await page.waitForTimeout(1500);
  return studioState(page);
}

/**
 * Effective pointer-target size of every interactive element in the page: the element's box plus any invisible hit
 * area (pseudo-elements) around it, found by probing outwards with elementFromPoint. Runs in the page.
 */
export const EFFECTIVE_TARGETS = () => {
  const SEL = "a,button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]";
  const probe = (el, dx, dy) => {
    const r = el.getBoundingClientRect();
    const label = el.labels?.[0] || el.closest("label");
    let d = 0;
    for (let step = 1; step <= 30; step++) {
      const x = dx === 0 ? r.left + r.width / 2 : dx > 0 ? r.right + step - 0.5 : r.left - step + 0.5;
      const y = dy === 0 ? r.top + r.height / 2 : dy > 0 ? r.bottom + step - 0.5 : r.top - step + 0.5;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) break;
      const hit = document.elementFromPoint(x, y);
      if (hit && (el === hit || el.contains(hit) || (label && (label === hit || label.contains(hit))))) d = step;
      else break;
    }
    return d;
  };
  const out = [];
  for (const el of document.querySelectorAll(SEL)) {
    const cs = getComputedStyle(el);
    let r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || cs.visibility === "hidden" || el.disabled) continue;
    if (el.closest("[inert],[aria-hidden=true]")) continue;
    el.scrollIntoView({ block: "center", behavior: "instant" }); // the site uses smooth scrolling, so be explicit
    r = el.getBoundingClientRect();
    const inline = cs.display === "inline" && !!el.closest("p,h1,h2,h3,h4,figcaption,dd,dt");
    out.push({
      tag: el.tagName.toLowerCase(),
      text: (el.textContent || el.getAttribute("aria-label") || el.getAttribute("name") || "").trim().replace(/\s+/g, " ").slice(0, 40),
      sr: el.classList.contains("sr-only") || (r.width <= 1 && r.height <= 1) || /^Skip to /.test((el.textContent || "").trim()),
      inline,
      w: Math.round(r.width + probe(el, 1, 0) + probe(el, -1, 0)),
      h: Math.round(r.height + probe(el, 0, 1) + probe(el, 0, -1)),
    });
  }
  return out;
};
