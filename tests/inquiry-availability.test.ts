import { afterEach, describe, expect, it, vi } from "vitest";
import { inquiryDelivery, isInquiryDeliveryAvailable } from "@/lib/server/delivery";

/**
 * The contact page shows the eight-step brief only when a submitted brief would be stored or forwarded. This pins that decision
 * to the same configuration the inquiry route uses, one row per combination that matters. No network, no database: only
 * environment variables are read, and only as booleans.
 */
const KEYS = ["DATABASE_URL", "RESEND_API_KEY", "INQUIRY_EMAIL_FROM", "INQUIRY_EMAIL_TO", "INQUIRY_WEBHOOK_URL"] as const;
type Key = (typeof KEYS)[number];

/** Starts from "nothing configured" (ignoring whatever the machine running the tests has) and applies the given variables. */
function configure(env: Partial<Record<Key, string>>) {
  for (const k of KEYS) vi.stubEnv(k, env[k] ?? "");
}

const KEY = "re_testkey_0123456789";
const FROM = "Webly Tech <contact@weblytech.in>";
const TO = "contact@weblytech.in";

afterEach(() => vi.unstubAllEnvs());

describe("inquiry delivery availability", () => {
  const cases: { name: string; env: Partial<Record<Key, string>>; expected: { mode: "database" | "direct" | "unavailable"; email: boolean; webhook: boolean } }[] = [
    { name: "nothing configured", env: {}, expected: { mode: "unavailable", email: false, webhook: false } },
    { name: "a webhook only", env: { INQUIRY_WEBHOOK_URL: "https://crm.example/hook" }, expected: { mode: "direct", email: false, webhook: true } },
    { name: "a complete email setup, no database", env: { RESEND_API_KEY: KEY, INQUIRY_EMAIL_FROM: FROM, INQUIRY_EMAIL_TO: TO }, expected: { mode: "direct", email: true, webhook: false } },
    { name: "email key and sender but no recipient, no database (cannot deliver)", env: { RESEND_API_KEY: KEY, INQUIRY_EMAIL_FROM: FROM }, expected: { mode: "unavailable", email: false, webhook: false } },
    { name: "email key only (half-finished setup)", env: { RESEND_API_KEY: KEY }, expected: { mode: "unavailable", email: false, webhook: false } },
    { name: "recipient only", env: { INQUIRY_EMAIL_TO: TO }, expected: { mode: "unavailable", email: false, webhook: false } },
    { name: "email and webhook together", env: { RESEND_API_KEY: KEY, INQUIRY_EMAIL_FROM: FROM, INQUIRY_EMAIL_TO: TO, INQUIRY_WEBHOOK_URL: "https://crm.example/hook" }, expected: { mode: "direct", email: true, webhook: true } },
    { name: "a database alone (leads are stored; no email goes out)", env: { DATABASE_URL: "postgresql://u:p@db.example/x" }, expected: { mode: "database", email: false, webhook: false } },
    { name: "a database with the email provider (recipient comes from CRM settings)", env: { DATABASE_URL: "postgresql://u:p@db.example/x", RESEND_API_KEY: KEY, INQUIRY_EMAIL_FROM: FROM }, expected: { mode: "database", email: true, webhook: false } },
    { name: "a database and a webhook (the webhook is only a fallback, not the route)", env: { DATABASE_URL: "postgresql://u:p@db.example/x", INQUIRY_WEBHOOK_URL: "https://crm.example/hook" }, expected: { mode: "database", email: false, webhook: false } },
  ];

  for (const c of cases) {
    it(`${c.name} → ${c.expected.mode}`, () => {
      configure(c.env);
      expect(inquiryDelivery()).toEqual(c.expected);
      expect(isInquiryDeliveryAvailable()).toBe(c.expected.mode !== "unavailable");
    });
  }

  it("treats an empty variable the same as an unset one", () => {
    configure({});
    vi.stubEnv("INQUIRY_WEBHOOK_URL", "");
    expect(isInquiryDeliveryAvailable()).toBe(false);
  });

  it("is re-evaluated on every call, so it follows the configuration at request time", () => {
    configure({});
    expect(isInquiryDeliveryAvailable()).toBe(false);
    configure({ INQUIRY_WEBHOOK_URL: "https://crm.example/hook" });
    expect(isInquiryDeliveryAvailable()).toBe(true);
    configure({});
    expect(isInquiryDeliveryAvailable()).toBe(false);
  });

  it("exposes booleans and a mode only, never a variable value", () => {
    configure({ RESEND_API_KEY: KEY, INQUIRY_EMAIL_FROM: FROM, INQUIRY_EMAIL_TO: TO, INQUIRY_WEBHOOK_URL: "https://crm.example/secret-hook" });
    const text = JSON.stringify(inquiryDelivery());
    expect(text).not.toContain(KEY);
    expect(text).not.toContain("secret-hook");
    expect(text).not.toContain(TO);
  });
});
