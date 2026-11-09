export type DepartmentId = "engineering" | "content" | "growth";

export type Department = {
  id: DepartmentId;
  index: string;
  name: string;
  shortName: string;
  href: string;
  headline: string;
  summary: string;
  services: string[];
  /** Accent used by the 3D lighting and UI highlights. */
  accent: string;
};

export const departments: Department[] = [
  {
    id: "engineering",
    index: "01",
    name: "Digital Engineering",
    shortName: "Engineering",
    href: "/services/digital-engineering",
    headline: "From First Line of Code to the Final Experience.",
    summary:
      "Websites, mobile apps, web applications and custom software, designed and engineered for speed, clarity and scale.",
    services: ["Website development", "Mobile apps", "Web applications", "Custom software"],
    accent: "#5b8cf6",
  },
  {
    id: "content",
    index: "02",
    name: "Content Studio",
    shortName: "Content",
    href: "/services/content-studio",
    headline: "Make Your Brand Impossible to Ignore.",
    summary:
      "Social media management, shoots, editing and design for YouTube, Instagram, Facebook and the platforms your audience lives on.",
    services: ["Social media management", "Photo & video shoots", "Editing & post-production", "Design & creative"],
    accent: "#f4c98a",
  },
  {
    id: "growth",
    index: "03",
    name: "Growth Lab",
    shortName: "Growth",
    href: "/services/growth-lab",
    headline: "Turn Attention Into Revenue.",
    summary:
      "Meta Ads, Google Ads, lead generation, paid acquisition and conversion optimization, measured end to end.",
    services: ["Meta Ads", "Google Ads", "Lead generation", "Conversion optimization"],
    accent: "#7dd3fc",
  },
];

export const departmentById = (id: DepartmentId): Department => {
  const d = departments.find((x) => x.id === id);
  if (!d) throw new Error(`Unknown department: ${id}`);
  return d;
};
