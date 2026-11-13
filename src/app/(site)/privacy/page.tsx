import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container, PageHeader } from "@/components/ui/layout";
import { Badge } from "@/components/ui/section";
import { site } from "@/content/site";
import { getSettings } from "@/lib/server/settings";

export const metadata: Metadata = pageMetadata({
  title: "Privacy notice",
  path: "/privacy",
  description: "How Webly Tech handles the information you share through this website.",
});

/** Visible flag for details that must be confirmed before launch. */
function ToConfirm({ children }: { children: ReactNode }) {
  return <span className="rounded-control bg-signal-amber/15 px-1.5 py-0.5 text-signal-amber">{children}</span>;
}

/**
 * Describes what THIS website actually does (verified: no cookies, no
 * third-party requests, preferences-only browser storage). It is a draft for
 * legal review, not legal advice. Update it whenever you add tools (analytics
 * tags, chat, ad pixels, a newsletter…). Data inventory: docs/PRIVACY-DATA-INVENTORY.md.
 */
const { legal } = site;
/** The notice is built from the resolved contact email (same source as the footer: environment, CRM Settings, defaults). */
const buildSections = (privacyEmail: string | null): { title: string; body: ReactNode }[] => [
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
  {
    title: "What we collect through the project form",
    body: (
      <>
        <p>
          When you send a project brief we receive what you enter: your name and email address; optionally your phone number,
          business name and current website address; the services you are interested in; your business type, goal, budget range
          and timeline; and your project description.
        </p>
        <p>
          We also record which page of our site you came from and, if you arrived from an advertising or social link, the campaign
          tags in that link (for example “utm_source”). We use this only to understand which work brings inquiries.
        </p>
        <p>
          We use your brief only to reply to your inquiry, to manage our conversation with you and, if you ask, to prepare a
          proposal. The checkbox on the form records your agreement to be contacted about it.
        </p>
      </>
    ),
  },
  {
    title: "Where it goes",
    body: (
      <>
        <p>
          The form sends your brief over an encrypted connection to our server, which saves it in our private customer
          relationship management (CRM) system. Only authorised Webly Tech staff can sign in to it. Our team is notified by email,
          and we send you a one-off email confirming we received your brief. We record notes, follow-ups and proposals about our
          conversation with you in the same system.
        </p>
        <p>Your brief is not stored in your browser, not added to marketing lists and never sold.</p>
        <p>Service providers that process it on our behalf:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Our website hosting provider, which runs the server that receives the form.</li>
          <li>Our database provider, which stores the CRM.</li>
          <li>Our email delivery provider, which sends the notification and your confirmation email.</li>
          <li>An automation tool, if we connect one.</li>
        </ul>
        <p>
          <ToConfirm>Provider names and the countries where they process data to be listed before launch</ToConfirm>
        </p>
      </>
    ),
  },
  {
    title: "Server logs and spam protection",
    body: (
      <>
        <p>
          Like any website, our hosting provider records technical request information, such as your IP address, browser type and
          the page requested, in server logs used for security and reliability.{" "}
          <ToConfirm>Log retention period to be confirmed with the hosting provider</ToConfirm>
        </p>
        <p>
          To stop the form being abused, our server briefly keeps your IP address and email address in memory to count recent
          submissions. These counts are not stored in a database and expire within an hour.
        </p>
      </>
    ),
  },
  {
    title: "Cookies and browser storage",
    body: (
      <>
        <p>The public website does not set cookies. Only our staff receive a sign-in cookie when they log in to the private CRM.</p>
        <p>
          It stores a few non-personal settings in your browser so the site remembers them: your sound and reduced-motion
          preferences, whether you have already seen the studio introduction in this session, and, only if analytics is switched
          on, your analytics choice. For the current browser tab only, it also remembers the campaign tags of the link you arrived
          from and the last page you viewed, so they can be sent with a brief. You can clear all of this at any time in your browser
          settings.
        </p>
        <p>Links to our work on Instagram open Instagram&apos;s own website, which has its own privacy policy. We do not embed it in our pages.</p>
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
            Send the request through the{" "}
            <Link href="/contact" className="text-electric-300 underline">
              project form
            </Link>
            . <ToConfirm>Dedicated privacy contact email to be confirmed</ToConfirm>
          </>
        )}
      </p>
    ),
  },
];

export default async function PrivacyPage() {
  const { contactEmail } = await getSettings();
  const sections = buildSections(contactEmail);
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
          {sections.map((s, i) => (
            <section key={s.title} aria-labelledby={`privacy-s${i}`}>
              <h2 id={`privacy-s${i}`} className="text-xl font-semibold text-white">
                {s.title}
              </h2>
              <div className="mt-3 space-y-3 leading-relaxed text-cream-100/75">{s.body}</div>
            </section>
          ))}
        </div>
      </Container>
    </>
  );
}
