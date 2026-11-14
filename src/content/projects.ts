import type { DepartmentId } from "./departments";

/**
 * PORTFOLIO (client-safe types, helpers and the initial records)
 * -------------------------------------------------------------
 * The records below are transcribed from "Webly Tech Portfolio.pdf" (Aug 2026, 30 pages).
 * Nothing is added beyond what the PDF states: brand, Instagram handle, industry,
 * services delivered, featured reel link and (where printed) objective/direction.
 * No results, follower counts, testimonials or logos are included.
 *
 * With a database, the CRM portfolio manager is the source of truth and these
 * records are imported once with `npm run db:seed` (prisma/seed.ts). Without a
 * database the public site renders these records directly.
 * Inventory and open questions: docs/PORTFOLIO_INVENTORY.md. Rules: tests/portfolio.test.ts.
 */

export type WorkType = "client" | "concept" | "capability";
export type ProjectCategory = "web-software" | "social-content" | "shoots-video" | "paid-leadgen" | "branding-creative";

export const projectCategories: { id: ProjectCategory; label: string; description: string }[] = [
  { id: "web-software", label: "Web & software", description: "Websites, web apps and custom software." },
  { id: "social-content", label: "Social media & content", description: "Social media management and content strategy." },
  { id: "shoots-video", label: "Brand shoots & video", description: "Brand shoots, reels and commercial video." },
  { id: "paid-leadgen", label: "Paid ads & lead generation", description: "Meta campaigns and performance marketing." },
  { id: "branding-creative", label: "Branding & creative", description: "Identity, design systems and campaign creative." },
];

export const workTypes: { id: WorkType; label: string; description: string }[] = [
  { id: "client", label: "Portfolio project", description: "A project in Webly Tech's portfolio." },
  { id: "concept", label: "Concept", description: "Speculative or proposal work. Not commissioned or delivered." },
  { id: "capability", label: "Capability showcase", description: "Demonstrates a direction or technique. Not client work." },
];

export type MediaItem = {
  kind: "image" | "video";
  /** Path under /public or an absolute https URL from object storage. */
  src?: string;
  poster?: string;
  alt: string;
  caption: string;
  /** Only true once the asset is approved for publication. */
  approved: boolean;
};

export type VerifiedResult = {
  metric: string;
  value: string;
  context: string;
  /** Source of verification, e.g. "Client's Meta Ads Manager export". */
  verifiedBy: string;
  period: string;
};

export type Project = {
  slug: string;
  title: string;
  /** Brand name, shown publicly for client work. */
  brand: string | null;
  handle: string | null;
  industry: string | null;
  workType: WorkType;
  department: DepartmentId;
  disciplines: DepartmentId[];
  categories: ProjectCategory[];
  summary: string;
  /** Services delivered, as stated by the source. */
  scope: string[];
  overview: string | null;
  /** Objective / creative direction, only where the source states one. */
  approach: string[];
  websiteUrl: string | null;
  instagramUrl: string | null;
  /** "reel" when the link is a specific reel, "profile" when it is the brand's profile. */
  instagramKind: "reel" | "profile" | null;
  year: string | null;
  tint: string;
  featured: boolean;
  media: MediaItem[];
  results: VerifiedResult[];
  /** Provenance, e.g. "Webly Tech Portfolio.pdf, page 7". Internal. */
  source: string | null;
  /** Anything still to confirm. Internal, never rendered publicly. */
  verificationNote: string | null;
  /**
   * Set when a record must not be shown yet: the source is contradictory, or a permission or fact is still to be confirmed.
   * The record is imported as an unpublished draft and never shown publicly. The text is an internal note, never rendered.
   * To restore a held record, remove this property (and, with a database, press Publish in CRM → Portfolio).
   */
  hold?: string | null;
};

export const categoryLabel = (id: ProjectCategory | string) => projectCategories.find((c) => c.id === id)?.label ?? id;
export const workTypeLabel = (id: WorkType) => workTypes.find((w) => w.id === id)?.label ?? id;
/** Results render only when every field needed to back them up is present. */
export const verifiedResults = (p: Pick<Project, "results">) => p.results.filter((r) => r.verifiedBy.trim() && r.period.trim());
export const approvedMedia = (p: Pick<Project, "media">) => p.media.filter((m) => m.approved && m.src);

// ───────────────────────────────────────────────────────────── records from the PDF

const FULL = ["Social media management", "Performance marketing", "Meta ads", "Content strategy", "Brand shoots and reel production"];
const FULL_CATS: ProjectCategory[] = ["social-content", "shoots-video", "paid-leadgen"];
const PDF = (page: number) => `Webly Tech Portfolio.pdf, page ${page}`;
/** Printed on the template pages (7–12, 23–25). */
const TEMPLATE_APPROACH = ["Objective: build recall through premium daily content.", "Direction: clean visuals, tight edits, restrained copy."];
/** Printed on the "Creative Direction" pages (18–22). */
const QUIET = ["Creative direction: quiet visuals, strong recall."];

const ig = (path: string) => `https://www.instagram.com/${path}`;

type Seed = Omit<Project, "media" | "results" | "year" | "websiteUrl" | "overview" | "workType"> & Partial<Pick<Project, "workType" | "websiteUrl" | "overview" | "year">>;

const seeds: Seed[] = [
  {
    slug: "world-of-wellness-and-skin",
    title: "World of Wellness & Skin",
    brand: "World of Wellness & Skin",
    handle: "@worldofwellnessandskin",
    industry: "Wellness clinic",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and brand-shoot reel production for a wellness and skin clinic.",
    scope: FULL,
    approach: TEMPLATE_APPROACH,
    instagramUrl: ig("reels/DY2ZxpNP7xt/"),
    instagramKind: "reel",
    tint: "#3b82f6",
    featured: true,
    source: PDF(7),
    verificationNote: "The same reel link is reused on pages 23–25 of the PDF; confirm it belongs to this brand.",
  },
  {
    slug: "parryah-infra",
    title: "Parryah Infra",
    brand: "Parryah Infra",
    handle: "@parryahinfra",
    industry: "Property seller",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social content, Meta advertising and reel production for a property seller.",
    scope: FULL,
    approach: TEMPLATE_APPROACH,
    instagramUrl: ig("reel/DZNawWXp7jw/"),
    instagramKind: "reel",
    tint: "#16a34a",
    featured: true,
    source: PDF(8),
    verificationNote: null,
  },
  {
    slug: "tama-brewberry",
    title: "Tama Brewery & World Kitchen",
    brand: "Tama Brewery & World Kitchen",
    handle: "@tamabreweryandworldkitchen",
    industry: "Luxury café",
    department: "content",
    disciplines: ["content"],
    categories: ["social-content", "shoots-video"],
    summary: "Brand shoots and social media management for a luxury aesthetic café.",
    scope: ["Brand shoots", "Social media management"],
    approach: TEMPLATE_APPROACH,
    instagramUrl: ig("reels/Cu9Uc1nMO9L/"),
    instagramKind: "reel",
    tint: "#ea580c",
    featured: true,
    source: PDF(9),
    verificationNote: "Name corrected from the PDF headline “Tama Brewberry”: the brand's logo on page 9 reads “TAMA BREWERY & WORLD KITCHEN” and the handle is @tamabreweryandworldkitchen. Slug kept for stable URLs.",
  },
  {
    slug: "soha-group",
    title: "SOHA Group",
    brand: "SOHA Group",
    handle: "@sohagroupofficial",
    industry: "Real estate",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media, performance marketing and brand-shoot production for a real estate company.",
    scope: FULL,
    approach: TEMPLATE_APPROACH,
    instagramUrl: ig("sohagroupofficial/"),
    instagramKind: "profile",
    tint: "#ca8a04",
    featured: true,
    source: PDF(10),
    verificationNote: "The PDF links to the brand profile rather than a specific reel.",
  },
  {
    slug: "omaxe-ltd",
    title: "Omaxe Ltd",
    brand: "Omaxe Ltd",
    handle: "@omaxeltd",
    industry: "Real estate",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media, Meta advertising and reel production for a real estate developer.",
    scope: FULL,
    approach: TEMPLATE_APPROACH,
    instagramUrl: ig("reels/DZ1QP3pDYjF/"),
    instagramKind: "reel",
    tint: "#dc2626",
    featured: true,
    source: PDF(11),
    verificationNote: "Listed company: confirm the scope (e.g. a specific project or campaign) and permission to name it.",
    hold: "Omaxe Ltd is held until public naming permission, the actual services delivered, the agency relationship and media rights are confirmed (owner decision OD-08).",
  },
  {
    slug: "nourished-with-ruchika-chawla",
    title: "Nourished with Ruchika Chawla",
    brand: "Nourished with Ruchika Chawla",
    handle: "@nourishedwithruchikachawla",
    industry: "Nutritionist",
    department: "content",
    disciplines: ["content", "engineering"],
    categories: ["social-content", "shoots-video", "web-software"],
    summary: "Social media management, content strategy, reel production and website development for a nutritionist.",
    scope: ["Social media management", "Content strategy", "Reel production", "Website development"],
    approach: TEMPLATE_APPROACH,
    instagramUrl: ig("reels/C3cf_qrPKwD/"),
    instagramKind: "reel",
    tint: "#65a30d",
    featured: true,
    source: PDF(12),
    verificationNote: "Website URL not given in the PDF; add it to show the website work.",
  },
  {
    slug: "bullzfy",
    title: "Bullzfy",
    brand: "Bullzfy",
    handle: "@bullzfy",
    industry: null,
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, performance marketing, Meta advertising and reel production for Bullzfy.",
    scope: FULL,
    approach: [],
    instagramUrl: ig("bullzfy/"),
    instagramKind: "profile",
    tint: "#b45309",
    featured: false,
    source: PDF(13),
    verificationNote: "Industry not stated in the PDF (imagery suggests markets/trading); add it. Handle confirmed by the PDF's link to instagram.com/bullzfy.",
  },
  {
    slug: "elementum-education",
    title: "Elementum Education",
    brand: "Elementum Education",
    handle: null,
    industry: "Education",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and reel production for an education brand.",
    scope: FULL,
    approach: [],
    instagramUrl: ig("reels/DUNybRSEwqP/"),
    instagramKind: "reel",
    tint: "#0891b2",
    featured: false,
    source: PDF(14),
    verificationNote: "Handle read from a phone mock-up in the PDF; verify spelling. Handle @elementum.education was read from a phone mock-up in the PDF, so it is hidden until confirmed.",
  },
  {
    slug: "syncfit",
    title: "Syncfit",
    brand: "Syncfit",
    handle: null,
    industry: null,
    department: "content",
    disciplines: ["content", "growth", "engineering"],
    categories: [...FULL_CATS, "web-software"],
    summary: "Social media, performance marketing, brand shoots, reel production and website development for Syncfit.",
    scope: [...FULL, "Website development"],
    approach: [],
    instagramUrl: ig("reels/C3VB4GjPmmv/"),
    instagramKind: "reel",
    tint: "#64748b",
    featured: false,
    source: PDF(15),
    verificationNote: "Industry not stated in the PDF; add it. Website URL not given in the PDF. Handle @syncfit.in was read from a phone mock-up in the PDF, so it is hidden until confirmed.",
  },
  {
    slug: "neem-and-clay",
    title: "Neem & Clay",
    brand: "Neem & Clay",
    handle: null,
    industry: null,
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, performance marketing, Meta advertising and reel production for Neem & Clay.",
    scope: FULL,
    approach: [],
    instagramUrl: ig("reels/DWgXerxo_F_/"),
    instagramKind: "reel",
    tint: "#15803d",
    featured: false,
    source: PDF(16),
    verificationNote: "Industry not stated in the PDF; add it. Handle @neemandclay was read from a phone mock-up in the PDF, so it is hidden until confirmed.",
  },
  {
    slug: "cerise-clothing",
    title: "Cerise Clothing",
    brand: "Cerise Clothing",
    handle: null,
    industry: "Clothing brand",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and brand-shoot production for a clothing brand.",
    scope: FULL,
    approach: [],
    instagramUrl: ig("reels/DXEo9FWkWIT/"),
    instagramKind: "reel",
    tint: "#db2777",
    featured: false,
    source: PDF(17),
    verificationNote: "Handle @ceriseclothing.in was read from a phone mock-up in the PDF, so it is hidden until confirmed.",
  },
  {
    slug: "misfits",
    title: "Misfits",
    brand: "Misfits",
    handle: "@_misfits_official",
    industry: "Clothing brand",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and reel production for a clothing brand.",
    scope: FULL,
    approach: QUIET,
    instagramUrl: ig("reels/DLcxP3CzuH7/"),
    instagramKind: "reel",
    tint: "#eab308",
    featured: false,
    source: PDF(18),
    verificationNote: null,
  },
  {
    slug: "alt-f-coworking",
    title: "ALT.F Coworking",
    brand: "ALT.F Coworking",
    handle: "@alt.f_coworking",
    industry: "Coworking spaces",
    department: "engineering",
    disciplines: ["engineering"],
    categories: ["web-software"],
    summary: "Finance software development for a coworking-space operator.",
    scope: ["Finance software development"],
    approach: QUIET,
    instagramUrl: ig("reels/DLCFtw8pk2S/"),
    instagramKind: "reel",
    tint: "#475569",
    featured: false,
    source: PDF(19),
    verificationNote: "The PDF lists “Finance Software Development” as the service but links to an Instagram reel. Confirm the actual scope.",
    hold: "Service claim conflicts with the linked work. Not published until the scope is confirmed.",
  },
  {
    slug: "fourine-enterprise",
    title: "Fourine Enterprise",
    brand: "Fourine Enterprise",
    handle: "@fourine.enterprise",
    industry: "Clothing brand",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and brand-shoot production for a clothing brand.",
    scope: FULL,
    approach: QUIET,
    instagramUrl: ig("reels/DH0pzjDoy1t/"),
    instagramKind: "reel",
    tint: "#f97316",
    featured: false,
    source: PDF(20),
    verificationNote: null,
  },
  {
    slug: "mojoji",
    title: "Mojoji",
    brand: "Mojoji",
    handle: "@mojoji.in",
    industry: "Clothing brand",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and reel production for a clothing brand.",
    scope: FULL,
    approach: QUIET,
    instagramUrl: ig("reels/C22BpmVJtC-/"),
    instagramKind: "reel",
    tint: "#be123c",
    featured: false,
    source: PDF(21),
    verificationNote: null,
  },
  {
    slug: "faridabad-realty",
    title: "Faridabad Realty",
    brand: "Faridabad Realty",
    handle: "@faridabadrealty",
    industry: "Real estate",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and reel production for a real estate company.",
    scope: FULL,
    approach: QUIET,
    instagramUrl: ig("reels/DVWX5xhgUil/"),
    instagramKind: "reel",
    tint: "#0284c7",
    featured: false,
    source: PDF(22),
    verificationNote: null,
  },
  {
    slug: "everyday-fitness-faridabad",
    title: "Everyday Fitness Faridabad",
    brand: "Everyday Fitness Faridabad",
    handle: null,
    industry: "Fitness club",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and reel production for a fitness club.",
    scope: FULL,
    approach: TEMPLATE_APPROACH,
    instagramUrl: null,
    instagramKind: null,
    tint: "#facc15",
    featured: false,
    source: PDF(23),
    verificationNote: "The PDF's reel link on this page is the World of Wellness & Skin reel. Supply the correct reel link. Handle read from a phone mock-up. Handle @everyday_fitness_faridabad was read from a phone mock-up in the PDF, so it is hidden until confirmed.",
  },
  {
    slug: "fitfuel-fitness-faridabad",
    title: "Fitfuel Fitness Faridabad",
    brand: "Fitfuel Fitness Faridabad",
    handle: null,
    industry: "Fitness club",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and reel production for a fitness club.",
    scope: FULL,
    approach: TEMPLATE_APPROACH,
    instagramUrl: null,
    instagramKind: null,
    tint: "#a16207",
    featured: false,
    source: PDF(24),
    verificationNote: "The PDF's reel link on this page is the World of Wellness & Skin reel. Supply the correct reel link. Handle read from a phone mock-up. Handle @_fitfuel_fitness_faridabad was read from a phone mock-up in the PDF, so it is hidden until confirmed.",
  },
  {
    slug: "the-vault-fitness-combat",
    title: "The Vault Fitness Combat",
    brand: "The Vault Fitness Combat",
    handle: null,
    industry: "Combat fitness gym",
    department: "content",
    disciplines: ["content", "growth"],
    categories: FULL_CATS,
    summary: "Social media management, Meta advertising and brand-shoot production for a combat fitness gym.",
    scope: FULL,
    approach: TEMPLATE_APPROACH,
    instagramUrl: null,
    instagramKind: null,
    tint: "#92400e",
    featured: false,
    source: PDF(25),
    verificationNote: "The PDF's reel link on this page is the World of Wellness & Skin reel. Supply the correct reel link. Handle read from a phone mock-up. Handle @thevaultfitnesscombat was read from a phone mock-up in the PDF, so it is hidden until confirmed.",
  },
];

/** All records transcribed from the PDF (client work as presented there), including held ones. Original media is not in the PDF. */
export const projects: Project[] = seeds.map((s) => ({
  workType: "client",
  websiteUrl: null,
  overview: null,
  year: null,
  media: [],
  results: [],
  ...s,
}));

/** Records the public site may show without a database: everything not on hold for manual review. */
export const publishableProjects: Project[] = projects.filter((p) => !p.hold);

// ───────────────────────────────────────────────────────────── what the public site may show

/**
 * Visibility of third-party and unconfirmed material on the public portfolio (owner decision, 2026-11-14).
 * Naming a brand was approved by the owner, but that is NOT permission to show its Instagram handle or to link to Instagram
 * content, so both stay OFF until the owner separately approves them. Turning one on is a deliberate, reviewed code change.
 * The stored data (here and in the CRM) is never altered: this only decides what is rendered.
 */
export const PORTFOLIO_VISIBILITY: { showHandles: boolean; showInstagramLinks: boolean } = { showHandles: false, showInstagramLinks: false };

/**
 * Direction lines that the PDF prints word for word on many pages. They are template copy, not text about a specific project,
 * so they are not shown. A project whose direction text is anything else is project-specific and is shown.
 */
const GENERIC_DIRECTION_LINES: ReadonlySet<string> = new Set([...TEMPLATE_APPROACH, ...QUIET]);

/**
 * The version of a project that is allowed on the public site. Pure: it returns a copy and never changes the record, so the
 * source records, the database rows and the CRM keep every field. Every public read goes through `getPortfolio()`, which applies this.
 */
export function toPublicProject(p: Project, visibility = PORTFOLIO_VISIBILITY): Project {
  const genericDirectionOnly = p.approach.length > 0 && p.approach.every((line) => GENERIC_DIRECTION_LINES.has(line));
  return {
    ...p,
    handle: visibility.showHandles ? p.handle : null,
    instagramUrl: visibility.showInstagramLinks ? p.instagramUrl : null,
    instagramKind: visibility.showInstagramLinks ? p.instagramKind : null,
    approach: genericDirectionOnly ? [] : p.approach,
    // Provenance and review notes are for the team (they stay in the source records and the CRM) and are never public. They can
    // contain handles and Instagram addresses, and the archive passes whole project objects to the browser, so they must not
    // travel with a public project. Database rows already arrive without them (see toProject in src/lib/server/portfolio.ts).
    source: null,
    verificationNote: null,
  };
}
