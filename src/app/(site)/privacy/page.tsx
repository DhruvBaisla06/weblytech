import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { deliverySections, ToConfirm } from "@/components/privacy/deliverySections";
import { Container, PageHeader } from "@/components/ui/layout";
import { Badge } from "@/components/ui/section";
import { site } from "@/content/site";
import { inquiryDelivery } from "@/lib/server/delivery";
import { getSettings } from "@/lib/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Privacy notice",
  path: "/privacy",
  description: "How Webly Tech handles the information you share through this website.",
});

/**
 * Describes what THIS website actually does (verified: no cookies, no
 * third-party requests, preferences-only browser storage). It is a draft for
 * legal review, not legal advice. Update it whenever you add tools (analytics
 * tags, chat, ad pixels, a newsletter…). Data inventory: docs/PRIVACY-DATA-INVENTORY.md.
 */
const { legal } = site;
/** The notice is built from the resolved contact email (same source as the footer: environment, CRM Settings, defaults). */
type Section = { title: string; body: ReactNode };
const buildEarlySections = (): Section[] => [
  {
    title: "Who is responsible for your information",
    body: (
      <p>
        {legal.entityName ? legal.entityName : <ToConfirm>Legal business name to be confirmed</ToConfirm>}
        {", "}
        {legal.address ? legal.address : <ToConfirm>business address to be confirmed</ToConfirm>}. We decide how and why the information
        described here is used.
      </p>
    ),
  },
];

/** Sections that follow the configuration-dependent block; they read the same in every configuration. */
const buildLaterSections = (privacyEmail: string | null): Section[] => [
  {
    title: "Cookies and browser storage",
    body: (
      <>
        <p>The public website does not set cookies. Only our staff receive a sign-in cookie when they log in to the private CRM.</p>
        <p>
          It stores a few non-personal settings in your browser so the site remembers them: your sound and reduced-motion
          preferences, whether you have already seen the studio introduction in this session, and, only if analytics is switched
          on, your analytics choice. For the current browser tab only, it also remembers the campaign tags of the link you arrived
          from and the last page you viewed, so they can be included if you send a project brief. You can clear all of this at any time in your browser
          settings.
        </p>
        <p>The public website does not embed social media content.</p>
      </>
    ),
  },
  {
    title: "Analytics",
    body: (
      <p>
        Analytics is currently switched off. If we switch it on, we will ask for your permission first and update this notice. With
        permission we would record anonymous events, such as which pages are visited and whether a form was submitted, and never
        what you type into forms. Browsers that send a Global Privacy Control signal are treated as having declined. You can change
        your choice at any time from “Privacy settings” in the footer.
      </p>
    ),
  },
  {
    title: "How long we keep your information",
    body: (
      <p>
        We keep inquiries for{" "}
        {legal.inquiryRetention ? legal.inquiryRetention : <ToConfirm>retention period to be confirmed</ToConfirm>}. If we work
        together, project records are kept for the duration of the relationship and any legally required record-keeping period.
      </p>
    ),
  },
  {
    title: "Your choices and rights",
    body: (
      <p>
        You can ask us what information we hold about you, ask us to correct or delete it, or withdraw your agreement to be
        contacted. Depending on where you live, you may have further rights, including the right to complain to a data protection
        authority.{" "}
        {privacyEmail ? (
          <>
            Email{" "}
            <a href={`mailto:${privacyEmail}`} className="text-electric-300 underline">
              {privacyEmail}
            </a>
            .
          </>
        ) : (
          <>
            Use the details on our{" "}
            <Link href="/contact" className="text-electric-300 underline">
              contact page
            </Link>
            . <ToConfirm>Dedicated privacy contact email to be confirmed</ToConfirm>
          </>
        )}
      </p>
    ),
  },
];

const EARLY = buildEarlySections();

/**
 * The sections whose truth depends on how this deployment is configured (what the form collects, where a brief goes, what the
 * abuse protection keeps). Read after `connection()` so they follow the configuration at request time, not at build time.
 */
async function DeliveryPrivacySections() {
  await connection();
  return deliverySections(inquiryDelivery()).map((s, i) => <PrivacySection key={s.title} index={EARLY.length + i} section={s} />);
}

function PrivacySection({ index, section }: { index: number; section: Section }) {
  return (
    <section aria-labelledby={`privacy-s${index}`}>
      <h2 id={`privacy-s${index}`} className="text-xl font-semibold text-white">
        {section.title}
      </h2>
      <div className="mt-3 space-y-3 leading-relaxed text-cream-100/75">{section.body}</div>
    </section>
  );
}

/** Reserves roughly the height of the configuration-dependent block so the sections after it do not jump when it streams in. */
function DeliveryFallback() {
  return <div aria-hidden className="min-h-136" />;
}

export default async function PrivacyPage() {
  const { contactEmail } = await getSettings();
  const later = buildLaterSections(contactEmail);
  // Three configuration-dependent sections sit between the early and the later ones; later ids continue after them.
  const laterOffset = EARLY.length + 3;
  return (
    <>
      <PageHeader id="privacy-title" eyebrow="Privacy" title="How we handle your information." intro="Plain language, describing what this website actually does.">
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Badge>Draft for legal review before launch</Badge>
          <span className="text-sm text-cream-100/55">Last updated {site.privacyNoticeUpdated}</span>
        </div>
      </PageHeader>
      <Container size="narrow" className="pb-24">
        <div className="space-y-12">
          {EARLY.map((s, i) => (
            <PrivacySection key={s.title} index={i} section={s} />
          ))}
          <Suspense fallback={<DeliveryFallback />}>
            <DeliveryPrivacySections />
          </Suspense>
          {later.map((s, i) => (
            <PrivacySection key={s.title} index={laterOffset + i} section={s} />
          ))}
        </div>
      </Container>
    </>
  );
}
