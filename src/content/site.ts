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
 * Published phone numbers, in display order. Roles, hours and WhatsApp support were confirmed by the owner (OD-03).
 * Roles and WhatsApp support are looked up by NUMBER, not by position, so a list that CRM Settings has reordered (or
 * that still holds the old order) is never mislabelled. A number that is not listed here gets no label and no WhatsApp link.
 */
export const phoneDirectory = [
  { number: "+91 80767 53004", role: "Primary", whatsapp: true },
  { number: "+91 93110 84846", role: "Secondary", whatsapp: true },
] as const;

/** Business hours (OD-03). One line, reused by the footer, the contact page, the not-sent message and the confirmation email. */
export const businessHours = {
  days: "Monday–Saturday",
  time: "10 AM–7 PM",
  timezone: "IST",
  label: "Monday–Saturday, 10 AM–7 PM IST",
} as const;

/**
 * Contact defaults. Email (OD-02) and phones (OD-03) were confirmed by the owner. Precedence at run time:
 * NEXT_PUBLIC_CONTACT_EMAIL / NEXT_PUBLIC_CONTACT_PHONES, then CRM → Settings (database), then these defaults.
 * An existing database keeps its own values until CRM → Settings is updated (see docs/DEPLOYMENT.md, "Contact details and CRM Settings").
 * contact@webly.in (printed in the old portfolio PDF) is NOT published: whether it receives mail is not established.
 */
export const contactDefaults = {
  email: "contact@weblytech.in",
  phones: phoneDirectory.map((p) => p.number) as string[],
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
