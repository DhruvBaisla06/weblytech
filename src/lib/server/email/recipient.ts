import "server-only";
import { promises as dns } from "node:dns";

/**
 * RECIPIENT CHECKS for the prospect confirmation email.
 *
 * The confirmation goes to an address typed into a public form, so without checks the form could be used to
 * make our sending domain mail arbitrary people. A failed check never rejects the lead (the inquiry is still
 * stored and the team notified): it only prevents us from emailing that address.
 */
const RESERVED_TLDS = new Set(["invalid", "test", "example", "localhost", "local", "internal", "lan", "home", "corp", "onion", "arpa"]);
const RESERVED_DOMAINS = new Set(["example.com", "example.org", "example.net"]);
// Well-known throwaway inboxes. Not exhaustive, so this is a speed bump, not a guarantee.
const DISPOSABLE = new Set([
  "mailinator.com", "guerrillamail.com", "guerrillamail.net", "10minutemail.com", "10minutemail.net", "tempmail.com", "temp-mail.org",
  "throwawaymail.com", "yopmail.com", "trashmail.com", "getnada.com", "sharklasers.com", "maildrop.cc", "dispostable.com",
  "fakeinbox.com", "mintemail.com", "mohmal.com", "emailondeck.com", "tempail.com", "moakt.com",
]);

export type RecipientCheck = { ok: true } | { ok: false; reason: string };

export function assessRecipient(email: string): RecipientCheck {
  const e = email.trim().toLowerCase();
  if (e.length > 254) return { ok: false, reason: "address too long" };
  if (/[\s,;<>()[\]\\"\u0000-\u001f]/.test(e)) return { ok: false, reason: "address contains unsafe characters" };
  const at = e.lastIndexOf("@");
  if (at < 1 || at !== e.indexOf("@")) return { ok: false, reason: "malformed address" };
  const local = e.slice(0, at);
  const domain = e.slice(at + 1);
  if (local.length > 64) return { ok: false, reason: "address too long" };
  const labels = domain.split(".");
  if (labels.length < 2 || labels.some((l) => !/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(l))) return { ok: false, reason: "malformed domain" };
  const tld = labels[labels.length - 1];
  if (!/^([a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld)) return { ok: false, reason: "malformed domain" };
  if (RESERVED_TLDS.has(tld) || RESERVED_DOMAINS.has(domain)) return { ok: false, reason: "reserved or non-routable domain" };
  if (DISPOSABLE.has(domain)) return { ok: false, reason: "disposable email domain" };
  return { ok: true };
}

const TIMEOUT_MS = 2500;
const withTimeout = <T,>(p: Promise<T>) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(Object.assign(new Error("dns timeout"), { code: "ETIMEOUT" })), TIMEOUT_MS))]);

/**
 * True if the domain can receive mail: it has MX records, or (RFC 5321 implicit MX) an address record.
 * Fails OPEN: a DNS timeout or server failure never blocks a confirmation. Only a definitive "no such domain /
 * no records" does. Disable with INQUIRY_EMAIL_MX_CHECK=false.
 */
export async function domainAcceptsMail(domain: string): Promise<boolean> {
  if (process.env.INQUIRY_EMAIL_MX_CHECK === "false") return true;
  const definitive = (e: unknown) => ["ENOTFOUND", "ENODATA"].includes((e as { code?: string })?.code ?? "");
  try {
    const mx = await withTimeout(dns.resolveMx(domain));
    // A single MX with an empty exchange is the RFC 7505 "null MX": the domain explicitly accepts no mail.
    return mx.length > 0 && !(mx.length === 1 && mx[0].exchange === "");
  } catch (e) {
    if (!definitive(e)) return true;
  }
  try {
    const a = await withTimeout(dns.resolve4(domain));
    return a.length > 0;
  } catch (e) {
    return !definitive(e);
  }
}

export const envNumber = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
