import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { emptyInquiry, type Inquiry } from "@/lib/inquiry";
import { startTestDatabase } from "./support/pg";

/**
 * Integration tests against a real PostgreSQL (PGlite) with the real migrations:
 * lead storage, idempotency, duplicate handling, the email outbox and the route.
 */

// Next's cache helpers and after() need a Next runtime; in tests they are no-ops / run inline.
vi.mock("next/cache", () => ({ cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {}, revalidateTag: () => {}, revalidatePath: () => {} }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => unknown) => void Promise.resolve().then(fn) }));

let pg: Awaited<ReturnType<typeof startTestDatabase>>;

beforeAll(async () => {
  // No real DNS in unit tests (the MX gate is exercised separately with a stub).
  process.env.INQUIRY_EMAIL_MX_CHECK = "false";
  pg = await startTestDatabase();
  process.env.DATABASE_URL = pg.url;
}, 60_000);

afterAll(async () => {
  await pg?.stop();
  delete process.env.DATABASE_URL;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  process.env.DATABASE_URL = pg.url;
});

const inquiry = (over: Partial<Inquiry> = {}): Inquiry => ({
  ...emptyInquiry,
  departments: ["content"],
  services: ["Social media management"],
  businessType: "Local or service business",
  goal: "Build brand awareness",
  budget: "₹50,000 to ₹2 lakh",
  timeline: "1 to 3 months",
  description: "Monthly reels and Meta ads for our café in Faridabad.",
  name: "Test Owner",
  email: "owner@cafe.example",
  company: "Test Café",
  consent: true,
  elapsedMs: 20_000,
  ...over,
});

const attr = (submissionId: string) => ({ submissionId, sourcePath: "/services/content-studio", referrer: null, utmSource: "instagram", utmMedium: "paid", utmCampaign: "launch", utmTerm: null, utmContent: null });

async function modules() {
  const { db } = await import("@/lib/server/db");
  const { storeInquiry } = await import("@/lib/server/leads");
  const outbox = await import("@/lib/server/email/outbox");
  return { db: db(), storeInquiry, ...outbox };
}

describe("lead storage", () => {
  it("stores a new lead with attribution and records skipped notifications when email is not configured", async () => {
    const { db, storeInquiry } = await modules();
    const r = await storeInquiry(inquiry({ email: "first@cafe.example" }), attr("sub-aaaaaaaaaaaaaaaa-1"));
    expect(r.outcome).toBe("created");
    expect(r.reference).toMatch(/^WT-/);
    expect(r.emailLogIds).toEqual([]);
    const lead = await db.lead.findUniqueOrThrow({ where: { id: r.leadId }, include: { emailLogs: true, submissions: true, activities: true } });
    expect(lead.stage).toBe("NEW");
    expect(lead.utmSource).toBe("instagram");
    expect(lead.sourcePath).toBe("/services/content-studio");
    expect(lead.submissions).toHaveLength(1);
    expect(lead.activities[0].type).toBe("SUBMISSION");
    // Nothing is claimed as sent: both notifications are SKIPPED with the reason.
    expect(lead.emailLogs.map((e) => e.status).sort()).toEqual(["SKIPPED", "SKIPPED"]);
    expect(lead.emailLogs[0].lastError).toMatch(/not configured|No notification inbox/);
  });

  it("is idempotent: replaying the same submission id never creates a second lead", async () => {
    const { db, storeInquiry } = await modules();
    const a = await storeInquiry(inquiry({ email: "replay@cafe.example" }), attr("sub-replay-000000000001"));
    const b = await storeInquiry(inquiry({ email: "replay@cafe.example" }), attr("sub-replay-000000000001"));
    expect(b.outcome).toBe("replayed");
    expect(b.reference).toBe(a.reference);
    expect(await db.lead.count({ where: { emailNormalized: "replay@cafe.example" } })).toBe(1);
    expect(await db.inquirySubmission.count({ where: { leadId: a.leadId } })).toBe(1);
  });

  it("merges a genuine repeat inquiry into the open lead without losing it", async () => {
    const { db, storeInquiry } = await modules();
    const a = await storeInquiry(inquiry({ email: "Repeat@Cafe.example" }), attr("sub-repeat-000000000001"));
    const b = await storeInquiry(inquiry({ email: "repeat@cafe.example", departments: ["growth"], services: ["Meta Ads"], description: "Also want Google Ads for the new branch." }), attr("sub-repeat-000000000002"));
    expect(b.outcome).toBe("merged");
    expect(b.leadId).toBe(a.leadId);
    const lead = await db.lead.findUniqueOrThrow({ where: { id: a.leadId }, include: { submissions: true } });
    expect(lead.submissionCount).toBe(2);
    expect(lead.departments.sort()).toEqual(["content", "growth"]);
    expect(lead.submissions.map((s) => (s.payload as { description: string }).description)).toContain("Also want Google Ads for the new branch.");
  });

  it("opens a new lead when the earlier one is closed", async () => {
    const { db, storeInquiry } = await modules();
    const a = await storeInquiry(inquiry({ email: "closed@cafe.example" }), attr("sub-closed-000000000001"));
    await db.lead.update({ where: { id: a.leadId }, data: { stage: "WON" } });
    const b = await storeInquiry(inquiry({ email: "closed@cafe.example" }), attr("sub-closed-000000000002"));
    expect(b.outcome).toBe("created");
    expect(b.leadId).not.toBe(a.leadId);
  });
});

describe("email outbox", () => {
  const configure = () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("INQUIRY_EMAIL_FROM", "Webly Tech <hello@test.example>");
    vi.stubEnv("INQUIRY_EMAIL_TO", "team@test.example");
  };

  it("sends the team notification and the prospect confirmation, recording provider ids", async () => {
    configure();
    const sent: { to: string[]; subject: string; text: string; reply_to?: string }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        sent.push(JSON.parse(String(init.body)));
        return new Response(JSON.stringify({ id: `msg_${sent.length}` }), { status: 200 });
      }),
    );
    const { db, storeInquiry, processEmailLog } = await modules();
    const r = await storeInquiry(inquiry({ email: "sent@brand-cafe.com", name: "Asha Verma" }), attr("sub-sent-00000000000001"));
    expect(r.emailLogIds).toHaveLength(2);
    for (const id of r.emailLogIds) expect(await processEmailLog(id)).toBe("SENT");
    const logs = await db.emailLog.findMany({ where: { leadId: r.leadId }, orderBy: { kind: "asc" } });
    expect(logs.every((l) => l.status === "SENT" && l.providerId?.startsWith("msg_"))).toBe(true);
    const team = sent.find((m) => m.to.includes("team@test.example"))!;
    expect(team.reply_to).toBe("sent@brand-cafe.com");
    expect(team.text).toContain("Source page: /services/content-studio");
    const prospect = sent.find((m) => m.to.includes("sent@brand-cafe.com"))!;
    expect(prospect.subject).toContain(r.reference);
    expect(prospect.text).toContain("Hi Asha");
    // Processing again never sends twice.
    expect(await processEmailLog(r.emailLogIds[0])).toBe("NOOP");
  });

  it("records a transient provider failure, schedules a retry and succeeds later", async () => {
    configure();
    let fail = true;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => (fail ? new Response("upstream", { status: 503 }) : new Response(JSON.stringify({ id: "msg_retry" }), { status: 200 }))),
    );
    const { db, storeInquiry, processEmailLog, retryDueEmails } = await modules();
    const r = await storeInquiry(inquiry({ email: "retry@cafe.example" }), attr("sub-retry-0000000000001"));
    expect(await processEmailLog(r.emailLogIds[0])).toBe("FAILED");
    const failed = await db.emailLog.findUniqueOrThrow({ where: { id: r.emailLogIds[0] } });
    expect(failed.lastError).toBe("email provider responded 503");
    expect(failed.nextAttemptAt!.getTime()).toBeGreaterThan(Date.now());
    // Make it due now and let the retry worker pick it up.
    await db.emailLog.update({ where: { id: failed.id }, data: { nextAttemptAt: new Date(Date.now() - 1000) } });
    fail = false;
    const run = await retryDueEmails();
    expect(run.results.SENT).toBeGreaterThanOrEqual(1);
    expect((await db.emailLog.findUniqueOrThrow({ where: { id: failed.id } })).status).toBe("SENT");
    const activity = await db.leadActivity.findMany({ where: { leadId: r.leadId, type: "DELIVERY" } });
    expect(activity.map((a) => a.body).join(" ")).toMatch(/failed, will retry/);
  });

  it("gives up immediately on a permanent rejection (e.g. invalid sender)", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 422 })));
    const { db, storeInquiry, processEmailLog } = await modules();
    const r = await storeInquiry(inquiry({ email: "reject@cafe.example" }), attr("sub-reject-000000000001"));
    expect(await processEmailLog(r.emailLogIds[0])).toBe("GAVE_UP");
    expect((await db.emailLog.findUniqueOrThrow({ where: { id: r.emailLogIds[0] } })).status).toBe("GAVE_UP");
  });

  it("lets staff retry a rejected message after fixing the cause, keeping the attempt history", async () => {
    configure();
    let reject = true;
    vi.stubGlobal("fetch", vi.fn(async () => (reject ? new Response("bad", { status: 403 }) : new Response(JSON.stringify({ id: "msg_after_fix" }), { status: 200 }))));
    const { db, storeInquiry, processEmailLog, requeueEmail } = await modules();
    const r = await storeInquiry(inquiry({ email: "fixed@cafe.example" }), attr("sub-fixed-0000000000001"));
    expect(await processEmailLog(r.emailLogIds[0])).toBe("GAVE_UP");
    reject = false;
    expect(await requeueEmail(r.emailLogIds[0])).toBe("SENT");
    const log = await db.emailLog.findUniqueOrThrow({ where: { id: r.emailLogIds[0] } });
    expect(log).toMatchObject({ status: "SENT", attempts: 2, providerId: "msg_after_fix", lastError: null });
  });
});

describe("POST /api/inquiry with a database", () => {
  function request(body: unknown) {
    const raw = JSON.stringify(body);
    return new Request("http://localhost:3000/api/inquiry", {
      method: "POST",
      headers: { "content-type": "application/json", host: "localhost:3000", origin: "http://localhost:3000", "x-forwarded-for": `10.9.0.${Math.floor(Math.random() * 250)}`, "content-length": String(Buffer.byteLength(raw)) },
      body: raw,
    });
  }

  it("saves the lead and reports success with a reference even when email is not configured", async () => {
    vi.resetModules();
    const { POST } = await import("@/app/api/inquiry/route");
    const res = await POST(request({ ...inquiry({ email: "route@cafe.example" }), meta: { submissionId: "route-0000000000000001", sourcePath: "/work", utm: { source: "google" } } }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toMatchObject({ ok: true, delivered: true, stored: true });
    const { db } = await import("@/lib/server/db");
    const lead = await db().lead.findUniqueOrThrow({ where: { reference: body.reference } });
    expect(lead.sourcePath).toBe("/work");
    expect(lead.utmSource).toBe("google");
  });

  it("returns the same reference for a retried request", async () => {
    vi.resetModules();
    const { POST } = await import("@/app/api/inquiry/route");
    const payload = { ...inquiry({ email: "twice@cafe.example" }), meta: { submissionId: "twice-0000000000000001" } };
    const a = await (await POST(request(payload))).json();
    const b = await (await POST(request(payload))).json();
    expect(b.reference).toBe(a.reference);
  });
});
