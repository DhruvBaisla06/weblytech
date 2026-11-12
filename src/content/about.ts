/**
 * Copy and data for /about (T09). Only the founding year (2024) is confirmed. Every other milestone and every metric is
 * a placeholder until the owner supplies a source (OD-27). Placeholders are never rendered in production.
 */

export const aboutOpening = {
  descriptor: "Creative Growth Agency",
  /** One entry per rendered line; `accent` lines are drawn in electric blue. */
  headline: [{ text: "We Build Digital" }, { text: "Products That" }, { text: "Dominate.", accent: true }],
  headlineText: "We Build Digital Products That Dominate.",
};

export const aboutClosing = {
  cta: "Let's Build Something That Moves Your Business.",
  href: "/contact",
};

/* ---------------- Our story ---------------- */

export type MilestoneTrack = "business" | "work" | "growth";
export type Milestone = {
  track: MilestoneTrack;
  /** Confirmed milestones have a year and text. Placeholders carry only the owner's suggested theme. */
  confirmed: boolean;
  year?: string;
  title: string;
  text?: string;
};

export const storyTracks: { id: MilestoneTrack; label: string; scope: string }[] = [
  { id: "business", label: "Business", scope: "Foundation, expansion, partnerships" },
  { id: "work", label: "Work", scope: "Major projects, clients, campaigns, launches" },
  { id: "growth", label: "Growth", scope: "Team, businesses served, industries, international presence" },
];

export const milestones: Milestone[] = [
  { track: "business", confirmed: true, year: "2024", title: "Webly Tech is founded", text: "The company was founded in 2024." },
  // Placeholders. Suggested themes come from the owner; none is a verified fact.
  { track: "business", confirmed: false, title: "Expansion", text: "Owner theme: technology expansion into software development, APIs and automation." },
  { track: "business", confirmed: false, title: "Partnerships", text: "Owner theme: international clients and partnerships." },
  { track: "work", confirmed: false, title: "Major projects and launches", text: "Awaiting verified projects, clients, campaigns and launch dates." },
  { track: "growth", confirmed: false, title: "Team and operations", text: "Owner theme: building an in-house team and expanding operations." },
  { track: "growth", confirmed: false, title: "Reach", text: "Awaiting verified businesses served, industries covered and international presence." },
];

/* ---------------- Our impact ---------------- */

export type Metric = {
  id: string;
  /** Number or word shown large, for example "500+". */
  value: string;
  label: string;
  /** The owner switches a metric on only with all three of enabled, verifiedBy and period. */
  enabled: boolean;
  verifiedBy?: string;
  period?: string;
};

export const metrics: Metric[] = [
  { id: "projects", value: "10,000+", label: "Projects delivered", enabled: false },
  { id: "businesses", value: "500+", label: "Businesses served", enabled: false },
  { id: "industries", value: "15+", label: "Industries covered", enabled: false },
  { id: "international", value: "International", label: "Client partnerships", enabled: false },
];

/** A metric is public only when it is enabled AND carries a verification source and period. */
export function activeMetrics(list: Metric[] = metrics): Metric[] {
  return list.filter((m) => m.enabled && Boolean(m.verifiedBy?.trim()) && Boolean(m.period?.trim()));
}

/* ---------------- Three divisions ---------------- */

export type DivisionStory = {
  id: "engineering" | "content" | "growth";
  kicker: string;
  services: string[];
  stack?: string[];
  note?: string;
};

export const divisions: DivisionStory[] = [
  {
    id: "engineering",
    kicker: "Build",
    services: [
      "Website development",
      "Software development",
      "Android and iOS app development",
      "E-commerce development",
      "Product engineering",
      "API development and integrations",
      "Technical audits",
      "Business automation",
      "AI-powered automation and AI agents",
    ],
    stack: ["Next.js", "React", "Node.js", "TypeScript", "PostgreSQL", "React Native", "Flutter"],
  },
  {
    id: "content",
    kicker: "Create",
    services: [
      "Social media management",
      "Brand shoots",
      "Photography",
      "Videography",
      "Video production",
      "Reels and short-form content",
      "Editing and post-production",
      "Creative and graphic design",
      "Instagram management",
      "Facebook management",
      "YouTube management",
      "LinkedIn management",
    ],
  },
  {
    id: "growth",
    kicker: "Grow",
    services: [
      "Meta Ads",
      "Google Ads",
      "Lead generation",
      "Performance marketing",
      "Campaign strategy",
      "Campaign analytics",
      "Performance tracking and reporting",
      "Campaign optimisation",
    ],
    note: "Advertising results are never guaranteed.",
  },
];

/* ---------------- Philosophy ---------------- */

export const values = [
  "Strategic thinking",
  "Creative execution",
  "Technology-led solutions",
  "Consistency",
  "Innovation",
  "Meaningful business value",
  "Long-term relationships",
];

export const processSteps = [
  { id: "discover", label: "Discover", text: "Understand the business, the audience and the goal." },
  { id: "shoot", label: "Shoot", text: "Capture the photography and video the brand needs." },
  { id: "create", label: "Create", text: "Design, write, edit and build the work." },
  { id: "launch", label: "Launch", text: "Release the product, content or campaign." },
  { id: "optimise", label: "Optimise", text: "Review how it performs and refine it." },
  { id: "scale", label: "Scale", text: "Extend what works across more channels and products." },
];
