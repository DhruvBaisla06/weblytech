import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { contactDefaults } from "@/content/site";
import { db, isDatabaseConfigured, warnDbFallback } from "@/lib/server/db";

export type ResolvedSettings = {
  contactEmail: string | null;
  phones: string[];
  websiteUrl: string | null;
  instagramUrl: string | null;
  address: string | null;
  notificationEmails: string[];
  sendProspectConfirmation: boolean;
};

export const SETTINGS_TAG = "site-settings";

const list = (v: string | undefined) =>
  (v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * Precedence: environment variables, then CRM settings (database), then the
 * contact details from the company portfolio PDF (src/content/site.ts).
 */
export async function getSettings(): Promise<ResolvedSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  let row: Awaited<ReturnType<typeof readRow>>["row"] = null;
  let failed = false;
  if (isDatabaseConfigured()) ({ row, failed } = await readRow());
  // A fallback caused by an outage is cached briefly so real settings return soon after the database does.
  if (failed) cacheLife("minutes");
  else cacheLife("hours");
  const envPhones = list(process.env.NEXT_PUBLIC_CONTACT_PHONES);
  const envNotify = list(process.env.INQUIRY_EMAIL_TO);
  return {
    contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || row?.contactEmail || contactDefaults.email,
    phones: envPhones.length ? envPhones : row?.phones.length ? row.phones : [...contactDefaults.phones],
    websiteUrl: row?.websiteUrl || contactDefaults.website,
    instagramUrl: row?.instagramUrl || contactDefaults.instagram,
    address: row?.address || null,
    notificationEmails: envNotify.length ? envNotify : (row?.notificationEmails ?? []),
    sendProspectConfirmation: row?.sendProspectConfirmation ?? true,
  };
}

async function readRow() {
  try {
    return { row: await db().siteSettings.findUnique({ where: { id: "site" } }), failed: false };
  } catch (e) {
    // An unreachable database or missing tables must not take the public site down.
    warnDbFallback("settings", e);
    return { row: null, failed: true };
  }
}
