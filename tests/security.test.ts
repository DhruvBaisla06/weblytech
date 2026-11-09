import { afterEach, describe, expect, it, vi } from "vitest";
import { parseMeta } from "@/lib/server/attribution";
import { can } from "@/lib/server/auth/dal";
import { DUMMY_HASH, hashPassword, passwordProblem, verifyPassword } from "@/lib/server/auth/password";
import { cronAuthorized } from "@/lib/server/cron";
import { csvCell } from "@/lib/server/crm/csv";
import { isAllowedMediaUrl, presignUrl } from "@/lib/server/storage";

afterEach(() => vi.unstubAllEnvs());

describe("passwords", () => {
  it("hashes with scrypt and verifies only the right password", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("correct horse battery stapl", hash)).toBe(false);
  });

  it("produces a different hash each time (random salt)", async () => {
    expect(await hashPassword("same password here")).not.toBe(await hashPassword("same password here"));
  });

  it("never verifies against the timing-equaliser hash", async () => {
    expect(await verifyPassword("", DUMMY_HASH)).toBe(false);
    expect(await verifyPassword("anything at all", DUMMY_HASH)).toBe(false);
  });

  it("rejects short, common or email-derived passwords", () => {
    expect(passwordProblem("short")).toMatch(/12/);
    expect(passwordProblem("password1234567")).toMatch(/common/);
    expect(passwordProblem("ananya.mehta-2026!", "ananya.mehta@x.example")).toMatch(/email/);
    expect(passwordProblem("Teal-Kettle-Orbit-58")).toBeNull();
  });
});

describe("role permissions", () => {
  it("lets members work leads and portfolio drafts but not export, delete, publish or manage users", () => {
    const member = { role: "MEMBER" as const };
    expect(can(member, "leads:write")).toBe(true);
    expect(can(member, "portfolio:write")).toBe(true);
    for (const p of ["leads:export", "leads:delete", "portfolio:publish", "settings:write", "users:manage", "audit:read"] as const) expect(can(member, p)).toBe(false);
  });
  it("gives admins every permission", () => {
    for (const p of ["leads:read", "leads:export", "leads:delete", "portfolio:publish", "settings:write", "users:manage", "audit:read"] as const) expect(can({ role: "ADMIN" }, p)).toBe(true);
  });
});

describe("object storage presigning", () => {
  it("matches the AWS Signature V4 worked example (presigned GET)", () => {
    const url = presignUrl({
      method: "GET",
      endpoint: "https://s3.amazonaws.com",
      bucket: "examplebucket",
      key: "test.txt",
      region: "us-east-1",
      accessKeyId: "AKIAIOSFODNN7EXAMPLE",
      secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      expiresSeconds: 86400,
      now: new Date("2013-05-24T00:00:00Z"),
      virtualHosted: true,
    });
    expect(url).toContain("X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404");
  });

  it("only accepts media from /public or the configured storage origin", () => {
    vi.stubEnv("STORAGE_PUBLIC_URL", "https://media.studio.example");
    expect(isAllowedMediaUrl("/work/brand/hero.webp")).toBe(true);
    expect(isAllowedMediaUrl("https://media.studio.example/portfolio/x.jpg")).toBe(true);
    expect(isAllowedMediaUrl("https://evil.example/x.jpg")).toBe(false);
    expect(isAllowedMediaUrl("/work/../../etc/passwd.jpg")).toBe(false);
    expect(isAllowedMediaUrl("javascript:alert(1)")).toBe(false);
  });
});

describe("CSV export", () => {
  it("quotes values and neutralises spreadsheet formulas", () => {
    expect(csvCell('He said "hi"')).toBe('"He said ""hi"""');
    expect(csvCell("=HYPERLINK(1)")).toBe(`"'=HYPERLINK(1)"`);
    expect(csvCell("+91 93110")).toBe(`"'+91 93110"`);
    expect(csvCell(["a", "b"])).toBe('"a; b"');
    expect(csvCell(null)).toBe('""');
  });
});

describe("cron authorisation", () => {
  const req = (auth?: string) => new Request("http://x/api/cron/outbox", { headers: auth ? { authorization: auth } : {} });
  it("is disabled without a strong CRON_SECRET", () => {
    expect(cronAuthorized(req("Bearer anything"))).toBe(false);
    vi.stubEnv("CRON_SECRET", "short");
    expect(cronAuthorized(req("Bearer short"))).toBe(false);
  });
  it("accepts only the exact bearer token", () => {
    vi.stubEnv("CRON_SECRET", "a-long-random-secret-value-123");
    expect(cronAuthorized(req("Bearer a-long-random-secret-value-123"))).toBe(true);
    expect(cronAuthorized(req("Bearer a-long-random-secret-value-124"))).toBe(false);
    expect(cronAuthorized(req())).toBe(false);
  });
});

describe("inquiry attribution parsing", () => {
  it("keeps valid fields, trims lengths and ignores bad paths", () => {
    const m = parseMeta({ meta: { submissionId: "abcdefghijklmnop-1234", sourcePath: "/services/growth-lab", utm: { source: "instagram", campaign: "x".repeat(500) } } });
    expect(m.submissionId).toBe("abcdefghijklmnop-1234");
    expect(m.sourcePath).toBe("/services/growth-lab");
    expect(m.utmSource).toBe("instagram");
    expect(m.utmCampaign).toHaveLength(160);
    expect(parseMeta({ meta: { sourcePath: "https://evil.example" } }).sourcePath).toBeNull();
  });
  it("generates a server id when the client id is missing or malformed", () => {
    expect(parseMeta({}).submissionId).toMatch(/^[0-9a-f-]{36}$/);
    expect(parseMeta({ meta: { submissionId: "<script>" } }).submissionId).toMatch(/^[0-9a-f-]{36}$/);
  });
});
