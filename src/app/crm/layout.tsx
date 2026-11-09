import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "CRM", template: "%s | Webly CRM" },
  robots: { index: false, follow: false, nocache: true },
};

/** Private CRM root: no marketing chrome, no analytics, no consent banner. */
export default function CrmRootLayout({ children }: LayoutProps<"/crm">) {
  return <div className="min-h-svh bg-navy-950 text-cream-100">{children}</div>;
}
