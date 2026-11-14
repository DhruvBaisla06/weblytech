import type { ReactNode } from "react";
import type { InquiryDelivery } from "@/lib/server/delivery";

/** Visible flag for details that must be confirmed before launch. */
export function ToConfirm({ children }: { children: ReactNode }) {
  return <span className="rounded-control bg-signal-amber/15 px-1.5 py-0.5 text-signal-amber">{children}</span>;
}

/**
 * The three privacy-notice sections whose truth depends on how THIS deployment is configured: what is collected through the
 * project form, where a brief goes, and what the abuse protection keeps. They are built from `inquiryDelivery()` so the notice
 * never says a lead is stored in a CRM, that a confirmation email is sent, or that a provider processes the brief when that
 * system is not actually configured, and so it changes with the configuration instead of lagging behind it.
 *
 * Pure (no environment access): the page passes the configuration in, which keeps it testable. Draft wording for legal review:
 * every statement is limited to what the code does; anything that needs the owner's confirmation is flagged with <ToConfirm>.
 */
export type PrivacySection = { title: string; body: ReactNode };

const formFields = (
  <>
    <p>
      When you send a project brief we receive what you enter: your name and email address; optionally your phone number, business name
      and current website address; the services you are interested in; your business type, goal, budget range and timeline; and your
      project description.
    </p>
    <p>
      We also record which page of our site you came from and, if you arrived from an advertising or social link, the campaign tags in
      that link (for example “utm_source”). We use this only to understand which work brings inquiries.
    </p>
    <p>
      We use your brief only to reply to your inquiry, to manage our conversation with you and, if you ask, to prepare a proposal. The
      checkbox on the form records your agreement to be contacted about it.
    </p>
  </>
);

const providersTail = (
  <p>
    <ToConfirm>Provider names and the countries where they process data to be listed before launch</ToConfirm>
  </p>
);

export function deliverySections(d: InquiryDelivery): PrivacySection[] {
  const logs = (
    <p>
      Like any website, our hosting provider records technical request information, such as your IP address, browser type and the page
      requested, in server logs used for security and reliability. <ToConfirm>Log retention period to be confirmed with the hosting provider</ToConfirm>
    </p>
  );

  if (d.mode === "unavailable") {
    return [
      {
        title: "What we collect when you contact us",
        body: (
          <>
            <p>
              Online project briefs are not open yet, so this website does not currently collect project briefs. If you contact us by email,
              telephone or WhatsApp, we receive what you choose to tell us: for example your name, your contact details and your message.
            </p>
            <p>We use it only to reply to you, to manage our conversation with you and, if you ask, to prepare a proposal.</p>
          </>
        ),
      },
      {
        title: "Where it goes",
        body: (
          <>
            <p>
              Nothing you type on this website is sent to us while online briefs are closed. A message you email to our business address
              reaches our business mailbox; calls and WhatsApp messages reach the telephone numbers published on this site. WhatsApp is run
              by a third party, and its own terms and privacy policy apply to messages sent through it.
            </p>
            <p>Your message is not added to marketing lists and never sold.</p>
            <p>Service providers involved:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Our website hosting provider, which runs the server for this site.</li>
              <li>Our email provider, which handles mail sent to our business address.</li>
              <li>WhatsApp, only if you choose to message us there.</li>
            </ul>
            {providersTail}
          </>
        ),
      },
      { title: "Server logs", body: logs },
    ];
  }

  if (d.mode === "direct") {
    const destinations = [d.email ? "by email to our team" : null, d.webhook ? "to an automation or customer-management tool we have connected" : null].filter(Boolean);
    return [
      { title: "What we collect through the project form", body: formFields },
      {
        title: "Where it goes",
        body: (
          <>
            <p>
              The form sends your brief over an encrypted connection to our server, which forwards it {destinations.join(" and ")}. It is
              not saved in a database on this website, and we do not send you an automatic confirmation email.
            </p>
            <p>Your brief is not stored in your browser, not added to marketing lists and never sold.</p>
            <p>Service providers that process it on our behalf:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Our website hosting provider, which runs the server that receives the form.</li>
              {d.email && <li>Our email delivery provider, which sends the notification to our team.</li>}
              {d.webhook && <li>The automation or customer-management tool that receives the brief.</li>}
            </ul>
            {providersTail}
          </>
        ),
      },
      {
        title: "Server logs and spam protection",
        body: (
          <>
            {logs}
            <p>
              To stop the form being abused, our server briefly keeps your IP address and email address in memory to count recent
              submissions. These counts are not stored in a database and expire within an hour.
            </p>
          </>
        ),
      },
    ];
  }

  return [
    { title: "What we collect through the project form", body: formFields },
    {
      title: "Where it goes",
      body: (
        <>
          <p>
            The form sends your brief over an encrypted connection to our server, which saves it in our private customer relationship
            management (CRM) system. Only authorised Webly Tech staff can sign in to it.
            {d.email ? " Our team is notified by email, and we may send you a one-off email confirming we received your brief." : ""} We
            record notes, follow-ups and proposals about our conversation with you in the same system.
          </p>
          <p>Your brief is not stored in your browser, not added to marketing lists and never sold.</p>
          <p>Service providers that process it on our behalf:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Our website hosting provider, which runs the server that receives the form.</li>
            <li>Our database provider, which stores the CRM.</li>
            {d.email && <li>Our email delivery provider, which sends the notification and any confirmation email.</li>}
          </ul>
          {providersTail}
        </>
      ),
    },
    {
      title: "Server logs and spam protection",
      body: (
        <>
          {logs}
          <p>
            To stop the form being abused, our server counts recent submissions from your IP address and email address. These counts are
            kept briefly in our database and in server memory, and are used for nothing else.{" "}
            <ToConfirm>How long these counts are kept to be confirmed</ToConfirm>
          </p>
        </>
      ),
    },
  ];
}
