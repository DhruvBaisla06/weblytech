import { timingSafeEqual } from "node:crypto";

/**
 * Scheduled endpoints authenticate with `Authorization: Bearer <CRON_SECRET>`
 * (the header Vercel Cron sends automatically). Without CRON_SECRET they are disabled.
 */
export function cronAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const got = Buffer.from(request.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}
