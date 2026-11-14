import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { deliverySections } from "@/components/privacy/deliverySections";
import type { InquiryDelivery } from "@/lib/server/delivery";

/**
 * The privacy notice may only describe systems that are actually configured. These tests render the configuration-dependent
 * sections for each delivery mode and pin what each is allowed to say. The wording is a draft for legal review; the tests
 * guard against over-claiming (a CRM, stored leads, a confirmation email, a provider) when that system is not set up.
 */
const text = (d: InquiryDelivery) =>
  renderToStaticMarkup(createElement(Fragment, null, ...deliverySections(d).map((s) => createElement("section", { key: s.title }, createElement("h2", null, s.title), s.body))))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

const unavailable: InquiryDelivery = { mode: "unavailable", email: false, webhook: false };
const directEmail: InquiryDelivery = { mode: "direct", email: true, webhook: false };
const directHook: InquiryDelivery = { mode: "direct", email: false, webhook: true };
const dbEmail: InquiryDelivery = { mode: "database", email: true, webhook: false };
const dbOnly: InquiryDelivery = { mode: "database", email: false, webhook: false };

describe("privacy notice, no CRM database and no email delivery configured (today's deployment)", () => {
  const t = text(unavailable);

  it("says online briefs are not open and nothing typed on the site is collected", () => {
    expect(t).toContain("Online project briefs are not open yet");
    expect(t).toContain("does not currently collect project briefs");
    expect(t).toContain("Nothing you type on this website is sent to us");
  });

  it("does not claim a CRM, a database, stored leads, notification or confirmation emails, or an automation tool", () => {
    expect(t).not.toMatch(/CRM|customer relationship|database|saves it|stored|notified by email|confirm(ing|ation)|automation/i);
  });

  it("does not describe the abuse-protection counters of a form that is not there", () => {
    expect(t).not.toMatch(/abused|in memory|submissions/i);
  });

  it("still discloses how email, telephone and WhatsApp contact is handled", () => {
    expect(t).toMatch(/email, telephone or WhatsApp, we receive what you choose to tell us/);
    expect(t).toMatch(/WhatsApp is run by a third party/);
    expect(t).toMatch(/not added to marketing lists and never sold/);
    expect(t).toMatch(/hosting provider records technical request information/);
  });

  it("keeps the owner-confirmation flags instead of inventing provider names or retention periods", () => {
    expect(t).toContain("Provider names and the countries where they process data to be listed before launch");
    expect(t).toContain("Log retention period to be confirmed");
  });
});

describe("privacy notice, direct delivery (no database)", () => {
  it("email only: forwarded by email, not stored, no automatic confirmation, no CRM", () => {
    const t = text(directEmail);
    expect(t).toContain("forwards it by email to our team");
    expect(t).toContain("not saved in a database on this website");
    expect(t).toContain("we do not send you an automatic confirmation email");
    expect(t).toContain("Our email delivery provider");
    expect(t).not.toMatch(/CRM|customer relationship|database provider|automation/i);
    expect(t).toContain("not stored in a database and expire within an hour");
  });

  it("webhook only: names the connected tool, not an email provider", () => {
    const t = text(directHook);
    expect(t).toContain("to an automation or customer-management tool we have connected");
    expect(t).not.toMatch(/email delivery provider|by email to our team|CRM/i);
  });
});

describe("privacy notice, database configured", () => {
  it("with email delivery: CRM, database provider, notification and a possible confirmation", () => {
    const t = text(dbEmail);
    expect(t).toContain("private customer relationship management (CRM) system");
    expect(t).toContain("Our database provider, which stores the CRM");
    expect(t).toContain("Our team is notified by email, and we may send you a one-off email confirming we received your brief");
    expect(t).toContain("Our email delivery provider");
    expect(t).not.toContain("not stored in a database and expire within an hour");
    expect(t).toContain("How long these counts are kept to be confirmed");
  });

  it("without email delivery: never mentions an email provider, notification or confirmation", () => {
    const t = text(dbOnly);
    expect(t).toContain("CRM");
    expect(t).not.toMatch(/notified by email|confirming we received|email delivery provider/i);
  });
});

describe("shape", () => {
  it("returns the same number of sections in every mode, so the page's section numbering is stable", () => {
    const counts = [unavailable, directEmail, directHook, dbEmail, dbOnly].map((d) => deliverySections(d).length);
    expect(new Set(counts).size).toBe(1);
  });
});
