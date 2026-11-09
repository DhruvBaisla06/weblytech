import { describe, expect, it } from "vitest";
import { buildSummary, emptyInquiry, firstInvalidStep, parseInquiry, validateInquiry, type Inquiry } from "@/lib/inquiry";

const valid: Inquiry = {
  ...emptyInquiry,
  departments: ["growth"],
  services: ["Meta Ads"],
  businessType: "B2B or SaaS company",
  goal: "Generate more qualified leads",
  budget: "₹50,000 to ₹2 lakh",
  timeline: "1 to 3 months",
  description: "Meta campaigns and a landing page for a new service launch.",
  name: "Ada Lovelace",
  email: "ada@example.com",
  consent: true,
  elapsedMs: 30_000,
};

describe("validateInquiry", () => {
  it("accepts a complete inquiry", () => {
    expect(validateInquiry(valid)).toEqual({});
  });

  it("validates one step at a time", () => {
    expect(validateInquiry(emptyInquiry, 0)).toHaveProperty("departments");
    expect(Object.keys(validateInquiry(emptyInquiry, 1))).toEqual(["businessType"]);
    expect(Object.keys(validateInquiry(emptyInquiry, 2))).toEqual(["goal"]);
  });

  it("rejects values outside the allowed option lists", () => {
    const e = validateInquiry({ ...valid, goal: "World domination", budget: "$1" });
    expect(e.goal).toBeDefined();
    expect(e.budget).toBeDefined();
  });

  it("checks description length, link count and website format", () => {
    expect(validateInquiry({ ...valid, description: "short" }).description).toMatch(/20 characters/);
    const spam = "Visit https://a.test https://b.test https://c.test https://d.test now";
    expect(validateInquiry({ ...valid, description: spam }).description).toMatch(/three links/);
    expect(validateInquiry({ ...valid, existingUrl: "not a url" }).existingUrl).toBeDefined();
    expect(validateInquiry({ ...valid, existingUrl: "mystore.com" }).existingUrl).toBeUndefined();
  });

  it("requires consent, a valid email and a phone when phone contact is preferred", () => {
    const e = validateInquiry({ ...valid, consent: false, email: "nope", contactMethod: "Phone", phone: "" });
    expect(e.consent).toBeDefined();
    expect(e.email).toBeDefined();
    expect(e.phone).toMatch(/phone number/);
  });
});

describe("firstInvalidStep", () => {
  it("points at the earliest step with an error", () => {
    expect(firstInvalidStep({ goal: "x", email: "y" })).toBe(2);
    expect(firstInvalidStep({ consent: "x" })).toBe(6);
    expect(firstInvalidStep({})).toBe(7);
  });
});

describe("buildSummary", () => {
  it("writes a natural sentence that keeps acronyms", () => {
    expect(buildSummary(valid)).toBe(
      "A B2B or SaaS company looking for Growth Lab (Meta Ads) to generate more qualified leads, with a budget of ₹50,000 to ₹2 lakh and a timeline of 1 to 3 months.",
    );
  });

  it("uses 'An' before vowels and handles undecided budgets", () => {
    const s = buildSummary({ ...valid, businessType: "E-commerce or retail", budget: "Not sure yet" });
    expect(s.startsWith("An e-commerce or retail business")).toBe(true);
    expect(s).toContain("an undecided budget");
  });

  it("phrases every timeline naturally", () => {
    expect(buildSummary({ ...valid, timeline: "Flexible" })).toContain("and a flexible timeline.");
    expect(buildSummary({ ...valid, timeline: "As soon as possible" })).toContain("and a start as soon as possible.");
  });

  it("lowercases option labels mid-sentence", () => {
    expect(buildSummary({ ...valid, budget: "Under ₹50,000" })).toContain("a budget of under ₹50,000");
  });
});

describe("parseInquiry", () => {
  it("drops unknown fields, unknown services and invalid departments", () => {
    const parsed = parseInquiry({ ...valid, departments: ["growth", "hacking"], services: ["Meta Ads", "Free money"], admin: true });
    expect(parsed?.departments).toEqual(["growth"]);
    expect(parsed?.services).toEqual(["Meta Ads"]);
    expect(parsed).not.toHaveProperty("admin");
  });

  it("caps field lengths and coerces types", () => {
    const parsed = parseInquiry({ ...valid, name: "x".repeat(1000), consent: "yes", elapsedMs: "lots" });
    expect(parsed?.name.length).toBe(120);
    expect(parsed?.consent).toBe(false);
    expect(parsed?.elapsedMs).toBe(0);
  });

  it("rejects non-objects", () => {
    expect(parseInquiry(null)).toBeNull();
    expect(parseInquiry("string")).toBeNull();
  });
});
