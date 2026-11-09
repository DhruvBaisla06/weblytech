import { connection } from "next/server";
import { cronAuthorized } from "@/lib/server/cron";
import { isDatabaseConfigured } from "@/lib/server/db";
import { retryDueEmails } from "@/lib/server/email/outbox";

/** GET /api/cron/outbox: sends due and failed outbound messages (scheduled; see docs/ENVIRONMENT_SETUP.md). */
export async function GET(request: Request) {
  await connection();
  if (!cronAuthorized(request)) return new Response("Unauthorized", { status: 401 });
  if (!isDatabaseConfigured()) return Response.json({ ok: false, error: "database not configured" }, { status: 503 });
  const result = await retryDueEmails(50);
  return Response.json({ ok: true, ...result }, { headers: { "Cache-Control": "no-store" } });
}
