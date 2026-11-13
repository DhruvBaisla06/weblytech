import type { ReactNode } from "react";
import { businessHours } from "@/content/site";
import { orderPhones, phoneRole, telHref, whatsappHref } from "@/lib/contact";

/**
 * Published contact details, one component for the footer and the contact page so they can never disagree:
 * email, each phone labelled Primary or Secondary with a call link and (where the owner confirmed it) a WhatsApp link,
 * and the business hours. Server component: no state, no scripts.
 *
 * Accessible names always contain the visible text ("label in name"), and every link keeps the `tap-link` target size.
 * WhatsApp opens in a new tab and says so.
 */
export function ContactDetails({
  email,
  phones,
  className = "",
  labelClassName = "text-cream-100/60",
  children,
}: {
  email: string | null;
  phones: readonly string[];
  className?: string;
  labelClassName?: string;
  /** Extra list items rendered after the hours (for example Instagram or an address). */
  children?: ReactNode;
}) {
  const link = "tap-link transition-colors hover:text-white";
  return (
    <ul className={className}>
      {email && (
        <li>
          <span className={`block text-[0.68rem] font-semibold uppercase tracking-[0.16em] ${labelClassName}`}>Email</span>
          <a href={`mailto:${email}`} className={link}>
            {email}
          </a>
        </li>
      )}
      {orderPhones(phones).map((ph) => {
        const role = phoneRole(ph);
        const wa = whatsappHref(ph);
        return (
          <li key={ph}>
            <span className={`block text-[0.68rem] font-semibold uppercase tracking-[0.16em] ${labelClassName}`}>{role ? `${role} phone` : "Phone"}</span>
            <span className="flex flex-wrap items-center gap-x-5">
              <a href={telHref(ph)} aria-label={`Call ${role ? `${role.toLowerCase()} number ` : ""}${ph}`} className={link}>
                {ph}
              </a>
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${ph} (opens in a new tab)`} className={`${link} text-electric-300`}>
                  WhatsApp <span aria-hidden>↗</span>
                </a>
              )}
            </span>
          </li>
        );
      })}
      <li>
        <span className={`block text-[0.68rem] font-semibold uppercase tracking-[0.16em] ${labelClassName}`}>Hours</span>
        <span className="text-[0.95rem]">{businessHours.label}</span>
      </li>
      {children}
    </ul>
  );
}
