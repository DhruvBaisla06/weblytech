/**
 * Share cards (B6-T01): every public page must advertise an og:image and twitter:image that actually resolve.
 * Next.js serves opengraph-image files at content-hashed URLs, so a hard-coded "/opengraph-image" 404s while the meta
 * tag still looks fine. This suite reads the meta tags from the real HTML and fetches every image URL they name.
 * No browser needed; read-only, so it is also safe against a staging preview via E2E_BASE_URL.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { ROUTES, startServer } from "./helpers.mjs";

let server;
before(async () => {
  server = await startServer();
});
after(async () => {
  await server?.stop();
});

const meta = (html, attr, name) => {
  const tag = html.match(new RegExp(`<meta[^>]+${attr}="${name}"[^>]*>`, "i"))?.[0] ?? "";
  return tag.match(/content="([^"]*)"/i)?.[1] ?? null;
};

/** The image is served by this server; only the path matters (the canonical origin may be localhost or the real domain). */
const localUrl = (url) => {
  const u = new URL(url, server.baseUrl);
  return server.baseUrl + u.pathname;
};

const seen = new Map();

describe("share images resolve", () => {
  for (const [name, route] of ROUTES) {
    it(`${name} (${route}): og:image and twitter:image return a PNG`, async () => {
      const res = await fetch(server.baseUrl + route);
      assert.equal(res.status, 200, "page status");
      const html = await res.text();
      const og = meta(html, "property", "og:image");
      const tw = meta(html, "name", "twitter:image");
      assert.ok(og, "og:image is declared");
      assert.ok(tw, "twitter:image is declared");
      assert.ok(meta(html, "property", "og:image:alt"), "og:image:alt is declared");
      assert.equal(meta(html, "name", "twitter:card"), "summary_large_image");
      for (const [label, url] of [["og:image", og], ["twitter:image", tw]]) {
        const img = await fetch(localUrl(url));
        assert.equal(img.status, 200, `${label} ${url} returns 200`);
        assert.match(img.headers.get("content-type") ?? "", /^image\/png/, `${label} is a PNG`);
        const bytes = (await img.arrayBuffer()).byteLength;
        assert.ok(bytes > 5_000, `${label} is a real image (${bytes} bytes)`);
      }
      seen.set(route, new URL(og, server.baseUrl).pathname);
    });
  }

  it("each service page has its own share card, distinct from the site card", () => {
    const root = seen.get("/");
    const services = ["/services/digital-engineering", "/services/content-studio", "/services/growth-lab"].map((r) => seen.get(r));
    assert.ok(root && services.every(Boolean), "routes were checked");
    assert.equal(new Set([root, ...services]).size, 4, `four distinct share images: ${[root, ...services].join(", ")}`);
  });
});
