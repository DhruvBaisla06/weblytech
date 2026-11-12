import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { activeMetrics, aboutClosing, aboutOpening, divisions, metrics, milestones, processSteps, values, type Metric } from "@/content/about";
import { leaders } from "@/content/leadership";

const root = path.resolve(__dirname, "..");
/** Every public string on the About page, in one blob, for wording rules. */
const publicCopy = JSON.stringify({ aboutOpening, aboutClosing, divisions, values, processSteps, leaders, milestones: milestones.filter((m) => m.confirmed) });

describe("About content (T09)", () => {
  it("uses the approved spelling Aaryan, never Aryan", () => {
    expect(publicCopy).not.toMatch(/\bAryan\b/i);
    expect(leaders.map((l) => l.name)).toContain("Aaryan Goyal");
  });

  it("keeps the three leaders, designations and photographs the owner supplied", () => {
    expect(leaders.map((l) => [l.name, l.designation])).toEqual([
      ["Vaibhav Dhanuka", "Co-Founder & CEO, Webly Technologies"],
      ["Aaryan Goyal", "Co-Founder & Director, Webly Technologies"],
      ["Aayush Goyal", "Co-Founder & CEO, Webly Tech"],
    ]);
    for (const l of leaders) {
      expect(existsSync(path.join(root, "public", l.photo.src)), l.photo.src).toBe(true);
      expect(l.photo.alt.length).toBeGreaterThan(20);
      expect(l.quote.length).toBeGreaterThan(10);
    }
  });

  it("uses Webly Technologies only in the two designations the owner listed that way, and Webly Tech everywhere else", () => {
    const rest = leaders.slice(0, 2).reduce((text, l) => text.replace(l.designation, ""), publicCopy);
    expect(rest).not.toMatch(/Technologies/);
    expect(leaders[2].designation).toBe("Co-Founder & CEO, Webly Tech");
  });

  it("confirms only the founding year", () => {
    const confirmed = milestones.filter((m) => m.confirmed);
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0].year).toBe("2024");
    for (const m of milestones.filter((x) => !x.confirmed)) expect(m.year).toBeUndefined();
    expect(JSON.stringify(milestones)).not.toMatch(/\b(19|20)(?!24\b)\d\d\b/);
  });

  it("keeps every unverified metric switched off", () => {
    expect(metrics.every((m) => !m.enabled)).toBe(true);
    expect(activeMetrics()).toEqual([]);
  });

  it("publishes a metric only when it is enabled with a verification source and period", () => {
    const base: Metric = { id: "x", value: "1", label: "x", enabled: true };
    expect(activeMetrics([base])).toEqual([]);
    expect(activeMetrics([{ ...base, verifiedBy: "Invoice register" }])).toEqual([]);
    expect(activeMetrics([{ ...base, verifiedBy: "Invoice register", period: "2024" }, { ...base, id: "y", enabled: false, verifiedBy: "a", period: "b" }])).toHaveLength(1);
  });

  it("carries the approved six-step process in order", () => {
    expect(processSteps.map((s) => s.label.toUpperCase())).toEqual(["DISCOVER", "SHOOT", "CREATE", "LAUNCH", "OPTIMISE", "SCALE"]);
  });

  it("does not name restricted work, claim legal status, compare with competitors or guarantee results", () => {
    expect(publicCopy).not.toMatch(/Omaxe|ALT\.F/i);
    expect(publicCopy).not.toMatch(/\b(Pvt|Private Limited|LLP|registered)\b/i);
    expect(publicCopy).not.toMatch(/better than|unlike other|other agencies|competitor/i);
    expect(publicCopy).not.toMatch(/guarantee(d)? (results|roi|leads|sales)/i);
  });

  it("states that advertising results are not guaranteed on Growth Lab", () => {
    expect(divisions.find((d) => d.id === "growth")?.note).toMatch(/never guaranteed/i);
  });

  it("links the closing call to action to the contact page", () => {
    expect(aboutClosing.href).toBe("/contact");
    expect(aboutClosing.cta).toBe("Let's Build Something That Moves Your Business.");
  });

  it("ships the supplied photographs as optimised WebP, not originals", () => {
    for (const l of leaders) expect(l.photo.src.endsWith(".webp")).toBe(true);
    const sizeOf = (p: string) => readFileSync(path.join(root, "public", p)).length;
    for (const l of leaders) expect(sizeOf(l.photo.src)).toBeLessThan(150_000);
  });
});
