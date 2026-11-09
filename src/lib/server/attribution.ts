import { randomUUID } from "node:crypto";

export type Attribution = {
  submissionId: string;
  sourcePath: string | null;
  referrer: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmTerm: string | null;
  utmContent: string | null;
};

const clip = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

/** Attribution sent by the form. Everything is optional except a well-formed submission id. */
export function parseMeta(body: unknown): Attribution {
  const meta = body && typeof body === "object" ? (body as { meta?: unknown }).meta : undefined;
  const m = meta && typeof meta === "object" ? (meta as Record<string, unknown>) : {};
  const utm = m.utm && typeof m.utm === "object" ? (m.utm as Record<string, unknown>) : {};
  const id = typeof m.submissionId === "string" && /^[A-Za-z0-9-]{16,64}$/.test(m.submissionId) ? m.submissionId : randomUUID();
  const path = clip(m.sourcePath, 300);
  return {
    submissionId: id,
    sourcePath: path && path.startsWith("/") ? path : null,
    referrer: clip(m.referrer, 300),
    utmSource: clip(utm.source, 120),
    utmMedium: clip(utm.medium, 120),
    utmCampaign: clip(utm.campaign, 160),
    utmTerm: clip(utm.term, 120),
    utmContent: clip(utm.content, 160),
  };
}

