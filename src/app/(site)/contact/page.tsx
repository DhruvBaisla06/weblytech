import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { ContactDetails } from "@/components/contact/ContactDetails";
import { ProjectConfigurator } from "@/components/contact/ProjectConfigurator";
import { Container } from "@/components/ui/layout";
import { Eyebrow } from "@/components/ui/section";
import { businessHours } from "@/content/site";
import { primaryPhone } from "@/lib/contact";
import { isInquiryDeliveryAvailable } from "@/lib/server/delivery";
import { getSettings } from "@/lib/server/settings";
import { connection } from "next/server";

export const metadata: Metadata = pageMetadata({
  title: "Start a project",
  path: "/contact",
  description: "Contact Webly Tech about your website, app, content or growth project: email, telephone and WhatsApp, with our business hours.",
});

function ConfiguratorFallback() {
  return (
    <div className="rounded-card border border-white/10 bg-navy-850 p-10" aria-busy="true">
      <div className="h-1 w-full rounded-full bg-white/10" />
      <p className="mt-10 text-cream-100/50">Loading the project configurator…</p>
    </div>
  );
}

const expectations = [
  "We read every inquiry ourselves and reply with questions, not a sales script.",
  "If we are not the right fit, we will say so and, where we can, point you somewhere better.",
  "Proposals include scope, timeline, team and cost. No guaranteed outcomes, just a clear plan.",
];

/**
 * Whether the brief can be taken is a property of how THIS deployment is configured at the moment the page is requested, not
 * of how it was configured when it was built, so it is read after `connection()` (request time) inside its own Suspense
 * boundary. A build made without delivery settings therefore still shows the form once they exist, and a build made with
 * them still shows the notice if they are removed. The static shell around it is unaffected.
 */
async function InquiryPanel({ contact }: { contact: { email: string | null; phones: readonly string[] } }) {
  await connection();
  return (
    <ProjectConfigurator
      deliveryAvailable={isInquiryDeliveryAvailable()}
      contact={{ email: contact.email, phone: primaryPhone(contact.phones), phones: contact.phones, hours: businessHours.label }}
    />
  );
}

export default async function ContactPage() {
  // Same source as the footer: environment, then CRM Settings, then the defaults in content/site.ts.
  const contact = await getSettings();
  return (
    <section aria-labelledby="contact-title" className="pt-[calc(var(--header-h)+3.5rem)] pb-24 sm:pt-[calc(var(--header-h)+5rem)]">
      <Container className="grid gap-14 lg:grid-cols-[1fr_1.6fr]">
      <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
        <Eyebrow>Start a project</Eyebrow>
        <h1 id="contact-title" className="heading-display mt-5 text-white">
          Let&apos;s build what moves your business.
        </h1>
        <p className="text-lead-copy mt-6 text-cream-100/70">Tell us about your website, app, content or growth project. You can always reach us directly by email, telephone or WhatsApp.</p>
        <h2 className="mt-12 eyebrow text-cream-100/50">What happens next</h2>
        <ul className="mt-4 space-y-4">
          {expectations.map((e, i) => (
            <li key={e} className="flex gap-4 text-sm leading-relaxed text-cream-100/75">
              <span className="font-mono text-electric-300">{String(i + 1).padStart(2, "0")}</span>
              {e}
            </li>
          ))}
        </ul>
        <div className="mt-12 rounded-card border border-white/10 p-5">
          <h2 id="contact-direct" className="eyebrow text-cream-100/50">
            Prefer to talk? Reach us directly
          </h2>
          <ContactDetails email={contact.contactEmail} phones={contact.phones} className="mt-4 space-y-4 text-sm text-cream-100/80" />
        </div>
        <div className="mt-6 rounded-card border border-white/10 p-5">
          <h2 className="eyebrow text-cream-100/50">Your privacy</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-cream-100/70">
            <li>We use what you send us only to reply to your inquiry and manage our conversation.</li>
            <li>Nothing you type on this site is saved in your browser or sent to analytics.</li>
            <li>Your details are not sold or added to marketing lists.</li>
          </ul>
          <Link href="/privacy" className="mt-3 inline-block text-sm text-electric-300 underline-offset-4 hover:underline">
            Read the privacy notice
          </Link>
        </div>
      </div>
      <Suspense fallback={<ConfiguratorFallback />}>
        <InquiryPanel contact={{ email: contact.contactEmail, phones: contact.phones }} />
      </Suspense>
      </Container>
    </section>
  );
}
