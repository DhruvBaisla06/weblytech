import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { emptyInquiry, type Inquiry } from "@/lib/inquiry";
import { startTestDatabase } from "./support/pg";

/**
 * Phase 0.1 abuse protection: trusted client IP, shared (database) rate limiting,
 * recipient validation and the daily / per-recipient caps on prospect confirmations.
 */
vi.mock("next/cache", () => ({ cacheTag: () => {}, cacheLife: () => {}, updateTag: () => {}, revalidateTag: () => {}, revalidatePath: () => {} }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => unknown) => void Promise.resolve().then(fn) }));

const headers = (h: Record<string, string>) => ({ get: (n: string) => h[n.toLowerCase()] ?? null });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("trusted client IP", () => {
  it("on Vercel uses the platform header and ignores a spoofed X-Forwarded-For", async () => {
    vi.stubEnv("VERCEL", "1");
    const { trustedClientIp } = await import("@/lib/server/client-ip");
    expect(trustedClientIp(headers({ "x-vercel-forwarded-for": "203.0.113.7", "x-forwarded-for": "1.2.3.4, 203.0.113.7" }))).toBe("203.0.113.7");
    expect(trustedClientIp(headers({ "x-forwarded-for": "6.6.6.6" }))).toBe("unknown");
  });

  it("self-hosted: trusts only the entry N hops from the right, never the client-supplied left side", async () => {
    const { trustedClientIp } = await import("@/lib/server/client-ip");
    const h = headers({ "x-forwarded-for": "9.9.9.9, 198.51.100.4" });
    expect(trustedClientIp(h)).toBe("unknown"); // no trusted proxy configured
    vi.stubEnv("TRUST_PROXY_HOPS", "1");
    expect(trustedClientIp(h)).toBe("198.51.100.4");
    vi.stubEnv("TRUST_PROXY_HOPS", "2");
    expect(trustedClientIp(h)).toBe("9.9.9.9");
    vi.stubEnv("TRUST_PROXY_HOPS", "3");
    expect(trustedClientIp(h)).toBe("unknown");
    vi.stubEnv("TRUST_PROXY_HOPS", "1");
    expect(trustedClientIp(headers({ "x-forwarded-for": "not-an-ip" }))).toBe("unknown");
  });

  it("keys IPv6 clients by /64", async () => {
    const { normalizeIp } = await import("@/lib/server/client-ip");
    expect(normalizeIp("2001:db8:1:2:aaaa:bbbb:cccc:dddd")).toBe(normalizeIp("2001:0db8:0001:0002::1"));
    expect(normalizeIp("2001:db8:1:3::1")).not.toBe(normalizeIp("2001:db8:1:2::1"));
    expect(normalizeIp("::ffff:203.0.113.9")).toBe("203.0.113.9");
    expect(normalizeIp("203.0.113.9")).toBe("203.0.113.9");
  });
});

describe("recipient assessment", () => {
  it("accepts ordinary addresses and rejects reserved, disposable and malformed ones", async () => {
    const { assessRecipient } = await import("@/lib/server/email/recipient");
    expect(assessRecipient("asha.verma@brand-cafe.com").ok).toBe(true);
    expect(assessRecipient("Asha+brief@Brand-Cafe.IN").ok).toBe(true);
    for (const bad of ["a@b.invalid", "a@example.com", "a@foo.test", "a@mailinator.com", "a@localhost", "a b@x.com", "a@x", "a@@x.com", "a,b@x.com", "a@x.c0m", "<a>@x.com", `a@${"x".repeat(70)}.com`, "x@-bad.com"]) {
      expect(assessRecipient(bad).ok, bad).toBe(false);
    }
  });

  it("MX check fails open on resolver errors and closed only on definitive absence", async () => {
    vi.resetModules();
    const resolveMx = vi.fn();
    const resolve4 = vi.fn();
    vi.doMock("node:dns", () => ({ promises: { resolveMx, resolve4 } }));
    const { domainAcceptsMail } = await import("@/lib/server/email/recipient");
    resolveMx.mockResolvedValueOnce([{ exchange: "mx.brand.com", priority: 10 }]);
    expect(await domainAcceptsMail("brand.com")).toBe(true);
    resolveMx.mockRejectedValueOnce(Object.assign(new Error("x"), { code: "ENOTFOUND" }));
    resolve4.mockRejectedValueOnce(Object.assign(new Error("x"), { code: "ENOTFOUND" }));
    expect(await domainAcceptsMail("nonexistent-domain.com")).toBe(false);
    resolveMx.mockRejectedValueOnce(Object.assign(new Error("x"), { code: "ESERVFAIL" }));
    expect(await domainAcceptsMail("flaky.com")).toBe(true);
    resolveMx.mockResolvedValueOnce([{ exchange: "", priority: 0 }]);
    expect(await domainAcceptsMail("null-mx.com")).toBe(false);
    resolveMx.mockRejectedValueOnce(Object.assign(new Error("x"), { code: "ENODATA" }));
    resolve4.mockResolvedValueOnce(["192.0.2.1"]);
    expect(await domainAcceptsMail("implicit-mx.com")).toBe(true);
    vi.doUnmock("node:dns");
  });
});

describe("with a database", () => {
  let pg: Awaited<ReturnType<typeof startTestDatabase>>;
  beforeAll(async () => {
    process.env.INQUIRY_EMAIL_MX_CHECK = "false";
    pg = await startTestDatabase();
    process.env.DATABASE_URL = pg.url;
  }, 60_000);
  afterAll(async () => {
    await pg?.stop();
    delete process.env.DATABASE_URL;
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
    email: "owner@brand-cafe.com",
    company: "Test Café",
    consent: true,
    elapsedMs: 20_000,
    ...over,
  });
  const attr = (submissionId: string) => ({ submissionId, sourcePath: "/contact", referrer: null, utmSource: null, utmMedium: null, utmCampaign: null, utmTerm: null, utmContent: null });
  const configure = () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("INQUIRY_EMAIL_FROM", "Webly Tech <hello@test.example>");
    vi.stubEnv("INQUIRY_EMAIL_TO", "team@test.example");
    vi.stubEnv("DATABASE_URL", pg.url);
    const sent: { to: string[] }[] = [];
    vi.stubGlobal("fetch", vi.fn(async (_u: string, init: RequestInit) => (sent.push(JSON.parse(String(init.body))), new Response(JSON.stringify({ id: `m${sent.length}` }), { status: 200 }))));
    return sent;
  };
  const mods = async () => {
    const { db } = await import("@/lib/server/db");
    const { storeInquiry } = await import("@/lib/server/leads");
    const outbox = await import("@/lib/server/email/outbox");
    return { db: db(), storeInquiry, ...outbox };
  };

  it("shared limiter is enforced across separate module instances (simulating separate serverless instances)", async () => {
    vi.stubEnv("DATABASE_URL", pg.url);
    const results: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      vi.resetModules(); // a fresh module graph has an empty in-memory limiter, like a new instance
      const { sharedRateLimit } = await import("@/lib/server/rate-limit");
      results.push((await sharedRateLimit("test-multi", 3, 60_000)).allowed);
    }
    expect(results).toEqual([true, true, true, false]);
    const { sharedRateLimit } = await import("@/lib/server/rate-limit");
    const r = await sharedRateLimit("test-multi", 3, 60_000);
    expect(r.allowed).toBe(false);
    if (!r.allowed) expect(r.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("shared limiter window resets", async () => {
    vi.stubEnv("DATABASE_URL", pg.url);
    const { sharedRateLimit } = await import("@/lib/server/rate-limit");
    expect((await sharedRateLimit("test-window", 1, 1000)).allowed).toBe(true);
    expect((await sharedRateLimit("test-window", 1, 1000)).allowed).toBe(false);
    await new Promise((r) => setTimeout(r, 1300));
    expect((await sharedRateLimit("test-window", 1, 1000)).allowed).toBe(true);
  });

  it("is atomic under concurrency: exactly `limit` of N parallel calls are allowed", async () => {
    vi.stubEnv("DATABASE_URL", pg.url);
    const { sharedRateLimit } = await import("@/lib/server/rate-limit");
    const out = await Promise.all(Array.from({ length: 12 }, () => sharedRateLimit("test-atomic", 5, 60_000)));
    expect(out.filter((r) => r.allowed)).toHaveLength(5);
  });

  it("falls back to memory without a database", async () => {
    vi.resetModules();
    vi.stubEnv("DATABASE_URL", "");
    delete process.env.DATABASE_URL;
    const { sharedRateLimit } = await import("@/lib/server/rate-limit");
    expect((await sharedRateLimit("nodb", 1, 60_000)).allowed).toBe(true);
    expect((await sharedRateLimit("nodb", 1, 60_000)).allowed).toBe(false);
    process.env.DATABASE_URL = pg.url;
  });

  it("stores the lead but does NOT email a reserved or disposable recipient (no relay), and records why", async () => {
    const sent = configure();
    const { db, storeInquiry, processEmailLog } = await mods();
    for (const [i, email] of ["victim@mailinator.com", "x@nowhere.invalid"].entries()) {
      const r = await storeInquiry(inquiry({ email }), attr(`sub-relay-0000000000000${i}`));
      const results: string[] = [];
      for (const id of r.emailLogIds) results.push(await processEmailLog(id));
      expect(results.sort()).toEqual(["SENT", "SKIPPED"]); // team notification sent, prospect confirmation skipped
      const logs = await db.emailLog.findMany({ where: { leadId: r.leadId, kind: "PROSPECT_CONFIRMATION" } });
      expect(logs[0].status).toBe("SKIPPED");
      expect(logs[0].lastError).toMatch(/not sent/i);
      expect(await db.lead.count({ where: { id: r.leadId } })).toBe(1);
    }
    expect(sent.every((m) => m.to.includes("team@test.example"))).toBe(true);
  });

  it("sends at most one confirmation per address per 24h", async () => {
    const sent = configure();
    const { db, storeInquiry, processEmailLog } = await mods();
    const a = await storeInquiry(inquiry({ email: "dup@brand-cafe.com" }), attr("sub-dup-000000000000001"));
    for (const id of a.emailLogIds) await processEmailLog(id);
    await db.lead.update({ where: { id: a.leadId }, data: { stage: "LOST" } }); // so the second inquiry creates a new lead
    const b = await storeInquiry(inquiry({ email: "Dup@Brand-Cafe.com" }), attr("sub-dup-000000000000002"));
    const results: string[] = [];
    for (const id of b.emailLogIds) results.push(await processEmailLog(id));
    expect(results.sort()).toEqual(["SENT", "SKIPPED"]);
    expect(sent.filter((m) => m.to.includes("dup@brand-cafe.com") || m.to.includes("Dup@Brand-Cafe.com"))).toHaveLength(1);
  });

  it("two concurrent confirmations to the same address: exactly one is sent (claim-first gate)", async () => {
    const sent = configure();
    const { db, storeInquiry, processEmailLog } = await mods();
    const email = `race${Date.now()}@brand-cafe.com`;
    const a = await storeInquiry(inquiry({ email }), attr("sub-race-0000000000000a"));
    const b = await storeInquiry(inquiry({ email }), attr("sub-race-0000000000000b"));
    const confirmations = await db.emailLog.findMany({ where: { kind: "PROSPECT_CONFIRMATION", leadId: a.leadId } });
    expect(confirmations).toHaveLength(2);
    expect(b.leadId).toBe(a.leadId); // merged into one lead, but two queued confirmations
    const results = await Promise.all(confirmations.map((c) => processEmailLog(c.id)));
    expect(results.filter((r) => r === "SENT")).toHaveLength(1);
    expect(results.filter((r) => r === "SKIPPED")).toHaveLength(1);
    expect(sent.filter((m) => m.to.includes(email))).toHaveLength(1);
  });

  it("enforces the daily confirmation cap, and a later manual retry works once the window allows", async () => {
    const sent = configure();
    const { db, storeInquiry, processEmailLog, requeueEmail } = await mods();
    await db.emailLog.deleteMany({ where: { kind: "PROSPECT_CONFIRMATION" } }); // isolate this test's counts (test database only)
    vi.stubEnv("INQUIRY_CONFIRMATION_DAILY_CAP", "2");
    const outcomes: string[] = [];
    let skippedId = "";
    for (let i = 0; i < 4; i++) {
      const r = await storeInquiry(inquiry({ email: `cap${i}@brand-cafe.com` }), attr(`sub-cap-00000000000000${i}`));
      for (const id of r.emailLogIds) {
        const log = await db.emailLog.findUniqueOrThrow({ where: { id } });
        const res = await processEmailLog(id);
        if (log.kind === "PROSPECT_CONFIRMATION") {
          outcomes.push(res);
          if (res === "SKIPPED") skippedId = id;
        }
      }
    }
    expect(outcomes).toEqual(["SENT", "SENT", "SKIPPED", "SKIPPED"]);
    expect(sent.filter((m) => m.to[0].startsWith("cap"))).toHaveLength(2);
    // Raising the cap and retrying sends it (the gate re-runs on manual retry; it cannot be bypassed, only satisfied).
    vi.stubEnv("INQUIRY_CONFIRMATION_DAILY_CAP", "10");
    expect(await requeueEmail(skippedId)).toBe("SENT");
  });

  it("route: shared limits return 429 and rotating X-Forwarded-For cannot mint new buckets", async () => {
    vi.stubEnv("DATABASE_URL", pg.url);
    vi.resetModules();
    const POST = (await import("@/app/api/inquiry/route")).POST;
    const body = (email: string) => JSON.stringify({ ...inquiry({ email }), submissionId: "sub-route-00000000000000" + Math.random().toString(36).slice(2, 8) });
    const req = (email: string, xff: string) => {
      const raw = body(email);
      return new Request("http://localhost:3000/api/inquiry", { method: "POST", headers: { "content-type": "application/json", host: "localhost:3000", origin: "http://localhost:3000", "x-forwarded-for": xff, "content-length": String(Buffer.byteLength(raw)) }, body: raw });
    };
    const statuses: number[] = [];
    // No trusted proxy configured: all requests land in the "unknown" bucket no matter what X-Forwarded-For says.
    for (let i = 0; i < 7; i++) statuses.push((await POST(req(`rot${i}@brand-cafe.com`, `198.51.100.${i}`))).status);
    expect(statuses.slice(0, 5)).not.toContain(429);
    expect(statuses.slice(5)).toEqual([429, 429]);
  });
});
