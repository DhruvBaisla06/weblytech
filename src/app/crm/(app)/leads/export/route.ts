import { connection } from "next/server";
import { audit } from "@/lib/server/audit";
import { AuthError, assertUser } from "@/lib/server/auth/dal";
import { csvCell } from "@/lib/server/crm/csv";
import { leadWhere, parseLeadFilters } from "@/lib/server/crm/queries";
import { db } from "@/lib/server/db";

/**
 * GET /crm/leads/export: CSV of the leads matching the current filters.
 * Admins only (leads:export); every export is audited.
 */
const COLUMNS = [
  "reference",
  "createdAt",
  "stage",
  "name",
  "email",
  "phone",
  "company",
  "departments",
  "services",
  "businessType",
  "goal",
  "budget",
  "timeline",
  "contactMethod",
  "existingUrl",
  "description",
  "sourcePath",
  "referrer",
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "assignedTo",
  "nextFollowUpAt",
  "submissionCount",
  "lostReason",
] as const;

export async function GET(request: Request) {
  await connection();
  // Fetch Metadata: only same-origin requests (the Export button) may download; blocks cross-site triggering.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return new Response("Cross-site request blocked", { status: 403 });
  let me;
  try {
    me = await assertUser("leads:export");
  } catch (e) {
    const status = e instanceof AuthError ? e.status : 401;
    return new Response(status === 403 ? "Not permitted" : "Not signed in", { status });
  }
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const where = leadWhere(parseLeadFilters(sp), me.id);
  const leads = await db().lead.findMany({ where, orderBy: { createdAt: "desc" }, take: 10_000, include: { assignedTo: { select: { name: true } } } });

  const lines = [COLUMNS.join(",")];
  for (const l of leads) {
    const row: Record<(typeof COLUMNS)[number], unknown> = { ...l, assignedTo: l.assignedTo?.name ?? "" };
    lines.push(COLUMNS.map((c) => csvCell(row[c])).join(","));
  }
  await audit({ actorId: me.id, action: "lead.export", entityType: "Lead", meta: { count: leads.length, filters: sp } });

  const stamp = new Date().toISOString().slice(0, 10);
  // BOM so Excel opens UTF-8 (₹, names) correctly.
  return new Response("﻿" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="webly-leads-${stamp}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
