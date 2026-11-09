import type { DepartmentId } from "@/content/departments";

/**
 * PROJECT INQUIRY SCHEMA
 * Shared by the configurator (client) and /api/inquiry (server) so the
 * rules can never drift. The server always re-validates; client checks are
 * a convenience only.
 */
export const businessTypes = [
  "Startup",
  "Local or service business",
  "E-commerce or retail",
  "B2B or SaaS company",
  "Established enterprise",
  "Non-profit or public sector",
  "Other",
] as const;

export const goals = [
  "Launch a new website, app or product",
  "Generate more qualified leads",
  "Increase online sales",
  "Build brand awareness",
  "Improve an existing product or site",
  "Other",
] as const;

/** Ranges only, never prices. In INR because Webly Tech's published contact details and clients are in India. */
export const budgets = ["Under ₹50,000", "₹50,000 to ₹2 lakh", "₹2 lakh to ₹5 lakh", "₹5 lakh to ₹15 lakh", "₹15 lakh+", "Not sure yet"] as const;
export const timelines = ["As soon as possible", "1 to 3 months", "3 to 6 months", "Flexible"] as const;
export const contactMethods = ["Email", "Phone", "Video call"] as const;

export const serviceOptions: Record<DepartmentId, string[]> = {
  engineering: ["Website", "E-commerce", "Web application", "Mobile app", "Custom software", "Automation"],
  content: ["Social media management", "Content strategy", "Brand shoots & photography", "Reels & video production", "Video editing", "Graphic & campaign design"],
  growth: ["Meta Ads", "Google Ads", "Lead generation", "Performance marketing", "Creative testing", "Conversion optimization"],
};

const DEPT_NAMES: Record<DepartmentId, string> = {
  engineering: "Digital Engineering",
  content: "Content Studio",
  growth: "Growth Lab",
};

export type Inquiry = {
  departments: DepartmentId[];
  services: string[];
  businessType: string;
  goal: string;
  budget: string;
  timeline: string;
  description: string;
  existingUrl: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  contactMethod: string;
  consent: boolean;
  /** Honeypot: hidden from people and named so browsers never autofill it; must stay empty. */
  hp: string;
  /** Milliseconds between the form first showing and submit, measured on the client (bot time-trap). */
  elapsedMs: number;
};

/** Sent alongside the inquiry; never shown in the form. */
export type InquiryMeta = {
  /** Random id generated once per form session; makes retries idempotent. */
  submissionId: string;
  sourcePath?: string;
  referrer?: string;
  utm?: Partial<Record<"source" | "medium" | "campaign" | "term" | "content", string>>;
};

export const emptyInquiry: Inquiry = {
  departments: [],
  services: [],
  businessType: "",
  goal: "",
  budget: "",
  timeline: "",
  description: "",
  existingUrl: "",
  name: "",
  email: "",
  company: "",
  phone: "",
  contactMethod: "Email",
  consent: false,
  hp: "",
  elapsedMs: 0,
};

/** Configurator steps, in order. Index = step number used by validateInquiry. */
export const STEPS = ["Services", "Business", "Goal", "Budget", "Timeline", "Details", "Contact", "Review"] as const;

export type InquiryErrors = Partial<Record<keyof Inquiry, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DEPTS: DepartmentId[] = ["engineering", "content", "growth"];
const oneOf = <T extends readonly string[]>(list: T, v: string) => (list as readonly string[]).includes(v);

function validUrl(v: string) {
  if (!v) return true;
  try {
    const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return /\.[a-z]{2,}$/i.test(u.hostname);
  } catch {
    return false;
  }
}

/** Validates one configurator step, or everything when step is undefined. */
export function validateInquiry(d: Inquiry, step?: number): InquiryErrors {
  const e: InquiryErrors = {};
  const all = step === undefined;
  if ((all || step === 0) && !d.departments.length) e.departments = "Choose at least one service area.";
  if ((all || step === 1) && !oneOf(businessTypes, d.businessType)) e.businessType = "Choose the option closest to your business.";
  if ((all || step === 2) && !oneOf(goals, d.goal)) e.goal = "Choose your primary goal.";
  if ((all || step === 3) && !oneOf(budgets, d.budget)) e.budget = "Choose a budget range, or “Not sure yet”.";
  if ((all || step === 4) && !oneOf(timelines, d.timeline)) e.timeline = "Choose a timeline.";
  if (all || step === 5) {
    if (d.description.trim().length < 20) e.description = "Please describe the project in at least 20 characters.";
    else if (d.description.length > 4000) e.description = "Please keep the description under 4000 characters.";
    else if ((d.description.match(/https?:\/\//gi) ?? []).length > 3) e.description = "Please include no more than three links.";
    if (!validUrl(d.existingUrl.trim())) e.existingUrl = "Please enter a valid web address, or leave it blank.";
  }
  if (all || step === 6) {
    if (d.name.trim().length < 2) e.name = "Please enter your name.";
    if (!EMAIL.test(d.email.trim())) e.email = "Please enter a valid email address.";
    if (d.phone && !/^[+()\d\s-]{6,20}$/.test(d.phone)) e.phone = "Please enter a valid phone number or leave it blank.";
    if (d.contactMethod === "Phone" && !d.phone) e.phone = "Add a phone number if you prefer a call.";
    if (!oneOf(contactMethods, d.contactMethod)) e.contactMethod = "Choose how we should contact you.";
    if (!d.consent) e.consent = "Please agree so we can contact you about this inquiry.";
  }
  return e;
}

/** First step that has an error (used to send the visitor back to fix it). */
export function firstInvalidStep(errors: InquiryErrors): number {
  const order: (keyof Inquiry)[][] = [
    ["departments", "services"],
    ["businessType"],
    ["goal"],
    ["budget"],
    ["timeline"],
    ["description", "existingUrl"],
    ["name", "email", "company", "phone", "contactMethod", "consent"],
  ];
  const i = order.findIndex((keys) => keys.some((k) => errors[k]));
  return i === -1 ? STEPS.length - 1 : i;
}

/** Plain-language project summary shown at review and sent with the inquiry. */
export function buildSummary(d: Inquiry): string {
  const areas = d.departments.map((x) => DEPT_NAMES[x]);
  const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const services = d.services.length ? ` (${d.services.join(", ")})` : "";
  // Hand-written phrases keep acronyms (B2B, SaaS) intact and read naturally.
  const phrases: Record<string, string> = {
    Startup: "startup",
    "Local or service business": "local or service business",
    "E-commerce or retail": "e-commerce or retail business",
    "B2B or SaaS company": "B2B or SaaS company",
    "Established enterprise": "established enterprise",
    "Non-profit or public sector": "non-profit or public-sector organisation",
    Other: "business",
  };
  const who = phrases[d.businessType] ?? "business";
  const goal = d.goal ? d.goal.charAt(0).toLowerCase() + d.goal.slice(1) : "achieve its goals";
  const budget =
    d.budget === "Not sure yet" ? "an undecided budget" : d.budget ? `a budget of ${d.budget.charAt(0).toLowerCase()}${d.budget.slice(1)}` : "an unspecified budget";
  const timelinePhrases: Record<string, string> = {
    "As soon as possible": "a start as soon as possible",
    "1 to 3 months": "a timeline of 1 to 3 months",
    "3 to 6 months": "a timeline of 3 to 6 months",
    Flexible: "a flexible timeline",
  };
  const timeline = timelinePhrases[d.timeline] ?? "an open timeline";
  const article = /^[aeiou]/i.test(who) ? "An" : "A";
  return `${article} ${who} looking for ${list(areas) || "support"}${services} to ${goal}, with ${budget} and ${timeline}.`;
}

/** Narrow unknown JSON into an Inquiry, dropping unexpected fields and capping lengths. */
export function parseInquiry(input: unknown): Inquiry | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  const str = (k: string, max = 300) => (typeof o[k] === "string" ? (o[k] as string).slice(0, max) : "");
  const arr = (k: string) => (Array.isArray(o[k]) ? (o[k] as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 20) : []);
  return {
    departments: arr("departments").filter((x): x is DepartmentId => DEPTS.includes(x as DepartmentId)),
    services: arr("services")
      .map((s) => s.slice(0, 80))
      .filter((s) => Object.values(serviceOptions).flat().includes(s)),
    businessType: str("businessType"),
    goal: str("goal"),
    budget: str("budget"),
    timeline: str("timeline"),
    description: str("description", 4000),
    existingUrl: str("existingUrl", 300),
    name: str("name", 120),
    email: str("email", 200),
    company: str("company", 160),
    phone: str("phone", 40),
    contactMethod: str("contactMethod", 40),
    consent: o.consent === true,
    hp: str("hp"),
    elapsedMs: typeof o.elapsedMs === "number" && Number.isFinite(o.elapsedMs) ? o.elapsedMs : 0,
  };
}

/**
 * delivered: true means Webly Tech has the inquiry: it was saved to the CRM database,
 * or (without a database) a delivery channel accepted it. Never true otherwise.
 */
export type InquiryResponse =
  | { ok: true; delivered: true; reference: string; stored: boolean }
  | { ok: true; delivered: false; mode: "demo" }
  | { ok: false; error: string; errors?: InquiryErrors; retryAfter?: number };
