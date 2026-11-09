import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyInquiry, type Inquiry } from "@/lib/inquiry";
import { rateLimit } from "@/lib/server/rate-limit";

const valid: Inquiry = {
  ...emptyInquiry,
  departments: ["engineering"],
  services: ["Website"],
  businessType: "Startup",
  goal: "Increase online sales",
  budget: "Under ₹50,000",
  timeline: "Flexible",
  description: "A new website for our bakery with online ordering.",
  name: "Test Person",
  email: "test@example.com",
  consent: true,
  elapsedMs: 30_000,
};

let ipCounter = 0;
/** Each request gets its own IP unless one is given, so tests do not share rate-limit windows. */
function request(body: unknown, headers: Record<string, string> = {}) {
  ipCounter += 1;
  const raw = typeof body === "string" ? body : JSON.stringify(body);
  return new Request("http://localhost:3000/api/inquiry", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "x-forwarded-for": `10.0.0.${ipCounter}`,
      "content-length": String(Buffer.byteLength(raw)),
      ...headers,
    },
    body: raw,
  });
}

async function loadRoute() {
  vi.resetModules();
  return (await import("@/app/api/inquiry/route")).POST;
}

beforeEach(() => {
  // Tests simulate one trusted proxy: the last X-Forwarded-For entry is the client. Without this the route
  // (correctly) ignores the header and every request shares the "unknown" bucket.
  vi.stubEnv("TRUST_PROXY_HOPS", "1");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("rateLimit", () => {
  it("allows up to the limit, then blocks with a retry time", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 60_000).allowed).toBe(true);
    const blocked = rateLimit(key, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    if (!blocked.allowed) expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});

describe("POST /api/inquiry gates", () => {
  it("blocks cross-origin and origin-less requests", async () => {
    const POST = await loadRoute();
    expect((await POST(request(valid, { origin: "https://evil.example" }))).status).toBe(403);
    const noOrigin = request(valid);
    noOrigin.headers.delete("origin");
    expect((await POST(noOrigin)).status).toBe(403);
  });

  it("accepts an extra allowed origin from the environment", async () => {
    vi.stubEnv("INQUIRY_ALLOWED_ORIGINS", "https://staging.example");
    const POST = await loadRoute();
    expect((await POST(request(valid, { origin: "https://staging.example" }))).status).toBe(200);
  });

  it("rejects oversized bodies", async () => {
    const POST = await loadRoute();
    expect((await POST(request({ ...valid, description: "x".repeat(40_000) }))).status).toBe(413);
  });

  it("rejects malformed JSON without leaking details", async () => {
    const POST = await loadRoute();
    const res = await POST(request("{not json"));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Invalid request.");
  });

  it("rejects honeypot and too-fast submissions with a generic message", async () => {
    const POST = await loadRoute();
    const hp = await POST(request({ ...valid, hp: "spam" }));
    const fast = await POST(request({ ...valid, elapsedMs: 500 }));
    expect(hp.status).toBe(400);
    expect(fast.status).toBe(400);
    expect((await hp.json()).error).not.toMatch(/honeypot|bot/i);
  });

  it("returns field errors for invalid data", async () => {
    const POST = await loadRoute();
    const res = await POST(request({ ...valid, email: "nope" }));
    expect(res.status).toBe(422);
    expect((await res.json()).errors.email).toBeDefined();
  });

  it("rate-limits per IP", async () => {
    const POST = await loadRoute();
    const ip = { "x-forwarded-for": "192.0.2.77" };
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await POST(request({ ...valid, email: `ip${i}@example.com` }, ip))).status);
    expect(statuses.slice(0, 5).every((s) => s === 200)).toBe(true);
    expect(statuses[5]).toBe(429);
  });
});

describe("POST /api/inquiry delivery outcomes", () => {
  it("reports demo mode when no channel is configured (never a false success)", async () => {
    const POST = await loadRoute();
    const body = await (await POST(request(valid))).json();
    expect(body).toEqual({ ok: true, delivered: false, mode: "demo" });
  });

  it("delivers a signed webhook and returns a reference", async () => {
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "https://crm.example/hook");
    vi.stubEnv("INQUIRY_WEBHOOK_SECRET", "s3cret");
    const fetchMock = vi.fn(async () => new Response("ok", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const POST = await loadRoute();
    const res = await POST(request({ ...valid, email: "signed@example.com" }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.delivered).toBe(true);
    expect(body.reference).toMatch(/^WT-[A-Z0-9]+-[A-F0-9]{4}$/);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://crm.example/hook");
    const sent = String(init.body);
    const signature = (init.headers as Record<string, string>)["X-Webly-Signature"];
    expect(signature).toBe(`sha256=${createHmac("sha256", "s3cret").update(sent).digest("hex")}`);
    const payload = JSON.parse(sent);
    expect(payload.reference).toBe(body.reference);
    expect(payload.summary).toContain("startup");
    expect(payload).not.toHaveProperty("hp");
    expect(payload).not.toHaveProperty("elapsedMs");
  });

  it("sends plain-text email through Resend with reply-to set to the visitor", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("INQUIRY_EMAIL_TO", "a@studio.example, b@studio.example");
    vi.stubEnv("INQUIRY_EMAIL_FROM", "Webly <in@studio.example>");
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const POST = await loadRoute();
    expect((await POST(request({ ...valid, email: "mail@example.com", description: "<script>alert(1)</script> a real project brief" }))).status).toBe(200);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    const email = JSON.parse(String(init.body));
    expect(email.to).toEqual(["a@studio.example", "b@studio.example"]);
    expect(email.reply_to).toBe("mail@example.com");
    expect(email).not.toHaveProperty("html");
    expect(email.text).toContain("<script>"); // shown literally in plain text, never rendered
  });

  it("returns 502 (no success) when every configured channel fails", async () => {
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "https://crm.example/hook");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 500 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const POST = await loadRoute();
    const res = await POST(request({ ...valid, email: "fail@example.com" }));
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.ok).toBe(false);
    expect(JSON.stringify(body)).not.toMatch(/crm\.example|500/);
  });

  it("succeeds if at least one channel accepts", async () => {
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "https://crm.example/hook");
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("INQUIRY_EMAIL_TO", "a@studio.example");
    vi.stubEnv("INQUIRY_EMAIL_FROM", "in@studio.example");
    vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response("", { status: url.includes("resend") ? 200 : 503 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const POST = await loadRoute();
    const body = await (await POST(request({ ...valid, email: "partial@example.com" }))).json();
    expect(body.delivered).toBe(true);
  });
});

describe("delivery configuration checks", () => {
  it("flags a half-configured email channel by variable name only", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_secret_value");
    vi.resetModules();
    const { configurationIssues } = await import("@/lib/server/delivery");
    const issues = configurationIssues();
    expect(issues[0]).toMatch(/missing INQUIRY_EMAIL_TO, INQUIRY_EMAIL_FROM/);
    expect(issues.join(" ")).not.toContain("re_secret_value");
  });

  it("flags insecure or invalid webhook URLs", async () => {
    vi.resetModules();
    const { configurationIssues } = await import("@/lib/server/delivery");
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "http://crm.example/hook");
    expect(configurationIssues()).toContain("INQUIRY_WEBHOOK_URL should use https://");
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "nope");
    expect(configurationIssues()).toContain("INQUIRY_WEBHOOK_URL is not a valid URL");
  });

  it("checks key format, sender address and the resend.dev testing domain", async () => {
    vi.resetModules();
    const { configurationIssues } = await import("@/lib/server/delivery");
    vi.stubEnv("RESEND_API_KEY", "sk_live_wrongprovider");
    vi.stubEnv("INQUIRY_EMAIL_TO", "team@studio.example, not-an-email");
    vi.stubEnv("INQUIRY_EMAIL_FROM", "Webly Tech <onboarding@resend.dev>");
    const issues = configurationIssues();
    expect(issues).toContain("RESEND_API_KEY does not look like a Resend key (expected re_…)");
    expect(issues).toContain("INQUIRY_EMAIL_TO contains an invalid address");
    expect(issues.join(" ")).toMatch(/resend\.dev/);
    vi.stubEnv("INQUIRY_EMAIL_FROM", "Webly Tech <not an address>");
    expect(configurationIssues()).toContain('INQUIRY_EMAIL_FROM must be an address or "Name <address>"');
  });

  it("does not require INQUIRY_EMAIL_TO when a database provides the inbox setting", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://u:p@127.0.0.1:1/db");
    vi.stubEnv("RESEND_API_KEY", "re_test_0123456789abcdef");
    vi.stubEnv("INQUIRY_EMAIL_FROM", "Webly Tech <hello@mail.studio.example>");
    vi.resetModules();
    const { configurationIssues } = await import("@/lib/server/delivery");
    expect(configurationIssues()).toEqual([]);
  });

  it("reports nothing when fully configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_0123456789abcdef");
    vi.stubEnv("INQUIRY_EMAIL_TO", "a@b.example");
    vi.stubEnv("INQUIRY_EMAIL_FROM", "c@d.example");
    vi.resetModules();
    const { configurationIssues } = await import("@/lib/server/delivery");
    expect(configurationIssues()).toEqual([]);
  });
});
