/**
 * Global site configuration. Values that depend on the deployment
 * (contact email, analytics, CRM webhook) come from environment variables
 * so nothing business-critical is hard-coded or invented.
 */
export const site = {
  name: "Webly Tech",
  tagline: "We Build Digital Products That Dominate.",
  description:
    "Webly Tech is a digital studio for engineering, content and growth. Websites, apps and custom software, social content production, and paid acquisition under one roof.",
  /** Optional public contact address. Leave unset until a real inbox exists. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || null,
  /**
   * Legal identity for the privacy notice (the "data controller"). Fill in before
   * launch; while null, the notice shows a visible "to be confirmed" flag.
   */
  legal: {
    entityName: null as string | null,
    address: null as string | null,
    /** How long inquiries are kept, e.g. "24 months after our last contact". Confirm with your legal adviser. */
    inquiryRetention: null as string | null,
  },
  /** Date the privacy notice was last reviewed (YYYY-MM-DD). */
  privacyNoticeUpdated: "2026-10-29",
} as const;

/**
 * Contact details as printed in "Webly Tech Portfolio.pdf" (page 30). Used as defaults;
 * NEXT_PUBLIC_CONTACT_EMAIL / NEXT_PUBLIC_CONTACT_PHONES and CRM → Settings override them.
 * NOTE: the PDF lists the email domain webly.in but the website weblytech.in; confirm which inbox is monitored.
 */
export const contactDefaults = {
  email: "contact@webly.in",
  phones: ["+91 93110 84846", "+91 80767 53004"],
  website: "https://www.weblytech.in",
  instagram: null as string | null,
} as const;

export type NavItem = { label: string; href: string };

export const primaryNav: NavItem[] = [
  { label: "Engineering", href: "/services/digital-engineering" },
  { label: "Content", href: "/services/content-studio" },
  { label: "Growth", href: "/services/growth-lab" },
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const footerNav: { heading: string; items: NavItem[] }[] = [
  {
    heading: "Departments",
    items: [
      { label: "Digital Engineering", href: "/services/digital-engineering" },
      { label: "Content Studio", href: "/services/content-studio" },
      { label: "Growth Lab", href: "/services/growth-lab" },
    ],
  },
  {
    heading: "Studio",
    items: [
      { label: "Home", href: "/" },
      { label: "Work", href: "/work" },
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
    ],
  },
];
