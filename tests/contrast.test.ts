import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * WCAG 2.1 AA text contrast (4.5:1 for normal text) for the two pairs Phase 2J QA found below it. The colours are read from the
 * real design tokens and the real source, so reverting either fix, or moving the text onto another background, fails here.
 */
const root = path.resolve(__dirname, "..");
const read = (rel: string) => readFileSync(path.join(root, rel), "utf8");

const tokens = Object.fromEntries([...read("src/app/globals.css").matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const luminance = (hex: string) => {
  const [r, g, b] = [0, 1, 2].map((i) => channel(hex, i) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** `fg` at opacity `alpha` over `bg`, as the browser composites it. */
const over = (fg: string, alpha: number, bg: string) => "#" + [0, 1, 2].map((i) => Math.round(channel(fg, i) * alpha + channel(bg, i) * (1 - alpha)).toString(16).padStart(2, "0")).join("");

describe("design tokens used below", () => {
  it("resolves the colours the checks need", () => {
    for (const name of ["cream-50", "cream-100", "navy-950"]) expect(tokens[name], name).toMatch(/^#[0-9a-fA-F]{6}$/);
  });
});

describe("Content Studio step numbers (Deliverables, content tone, on cream)", () => {
  const source = read("src/components/services/shared.tsx");
  const accent = /tone === "growth" \? "text-sky-300" : "text-\[(#[0-9a-fA-F]{6})\]"/.exec(source)?.[1];

  it("uses an explicit amber for the content tone", () => {
    expect(accent).toBeDefined();
  });

  it("meets 4.5:1 for 12 px text on the cream panel it sits on", () => {
    expect(ratio(accent!, tokens["cream-50"])).toBeGreaterThanOrEqual(4.5);
  });

  it("is no longer the old #b07a3c, which measured 3.48:1 there", () => {
    expect(accent!.toLowerCase()).not.toBe("#b07a3c");
    expect(ratio("#b07a3c", tokens["cream-50"])).toBeLessThan(4.5);
  });
});

describe("CRM login footnote", () => {
  const source = read("src/app/crm/login/page.tsx");
  const alpha = Number(/text-cream-100\/(\d+)">Authorised staff only\./.exec(source)?.[1]) / 100;

  it("sets its opacity explicitly", () => {
    expect(alpha).toBeGreaterThan(0);
  });

  it("meets 4.5:1 for 12 px text on the near-black sign-in page", () => {
    expect(ratio(over(tokens["cream-100"], alpha, tokens["navy-950"]), tokens["navy-950"])).toBeGreaterThanOrEqual(4.5);
  });

  it("is no lighter than the 'Private CRM' line above it, so the two read as one family", () => {
    const upper = Number(/text-xs text-cream-100\/(\d+)">Private CRM/.exec(source)?.[1]) / 100;
    expect(alpha).toBeGreaterThanOrEqual(upper);
  });
});
