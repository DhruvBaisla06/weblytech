import { primaryPhone, telHref } from "@/lib/contact";
import { ContactDetails } from "./ContactDetails";

/**
 * Shown on /contact instead of the eight-step brief while this deployment cannot store or forward a brief (no database and
 * no delivery channel; see inquiryDelivery() in lib/server/delivery.ts). The visitor learns this BEFORE answering anything,
 * and gets every direct way to reach the studio: the approved email, both telephone numbers with their WhatsApp links, and
 * the business hours. Pure markup (no state, no scripts), so it works without JavaScript.
 */
export function InquiryUnavailable({ email, phones, hours }: { email: string | null; phones: readonly string[]; hours: string }) {
  const phone = primaryPhone(phones);
  const link = "text-electric-300 underline underline-offset-4 hover:text-white";
  return (
    <section aria-labelledby="inquiry-unavailable-title" className="rounded-card border border-white/10 bg-navy-850 p-8 sm:p-10">
      <h2 id="inquiry-unavailable-title" className="heading-headline text-white">
        Online project briefs are not open yet.
      </h2>
      <p className="mt-4 text-lg leading-relaxed text-cream-100/80">
        {email || phone ? (
          <>
            To start a project,{" "}
            {email && (
              <>
                email{" "}
                <a href={`mailto:${email}`} className={link}>
                  {email}
                </a>
              </>
            )}
            {email && phone ? " or " : ""}
            {phone && (
              <>
                call{" "}
                <a href={telHref(phone)} className={link}>
                  {phone}
                </a>
              </>
            )}{" "}
            ({hours}).
          </>
        ) : (
          <>To start a project, use the contact details below ({hours}).</>
        )}
      </p>
      <div className="mt-8 rounded-card border border-white/10 p-5">
        <h3 className="eyebrow text-cream-100/50">Contact details</h3>
        <ContactDetails email={email} phones={phones} className="mt-4 space-y-4 text-sm text-cream-100/80" />
      </div>
    </section>
  );
}
