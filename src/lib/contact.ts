import { phoneDirectory } from "@/content/site";

/**
 * Pure helpers for published phone numbers (safe on the server and in the browser).
 * Roles and WhatsApp support come from `phoneDirectory` and are matched by digits, so formatting and list order never matter.
 */
export const digitsOnly = (phone: string) => phone.replace(/\D/g, "");

export type PhoneRole = (typeof phoneDirectory)[number]["role"];

const entry = (phone: string) => phoneDirectory.find((p) => digitsOnly(p.number) === digitsOnly(phone)) ?? null;

/** "Primary" or "Secondary" for a confirmed number, otherwise null. */
export const phoneRole = (phone: string): PhoneRole | null => entry(phone)?.role ?? null;

/** `tel:` link target: keeps a leading plus and digits only. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/**
 * WhatsApp click-to-chat link (`https://wa.me/<country code + number, digits only>`), only for numbers the owner confirmed
 * support WhatsApp. Any other number returns null: a link is never guessed.
 */
export function whatsappHref(phone: string): string | null {
  if (!entry(phone)?.whatsapp) return null;
  const d = digitsOnly(phone);
  return d.length >= 10 && d.length <= 15 ? `https://wa.me/${d}` : null;
}

/** Primary first, then Secondary, then any other number in the order given. Does not change the input. */
export function orderPhones(phones: readonly string[]): string[] {
  const rank = (p: string) => {
    const role = phoneRole(p);
    return role === "Primary" ? 0 : role === "Secondary" ? 1 : 2;
  };
  return phones.map((p, i) => ({ p, i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i).map((x) => x.p);
}

/** The number to name when only one can be shown. */
export const primaryPhone = (phones: readonly string[]): string | null => orderPhones(phones)[0] ?? null;
