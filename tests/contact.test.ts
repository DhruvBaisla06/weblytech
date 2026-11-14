import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactDetails } from "@/components/contact/ContactDetails";
import { InquiryUnavailable } from "@/components/contact/InquiryUnavailable";
import { ProjectConfigurator } from "@/components/contact/ProjectConfigurator";
import { businessHours, contactDefaults, phoneDirectory } from "@/content/site";
import { orderPhones, phoneRole, primaryPhone, telHref, whatsappHref } from "@/lib/contact";
import { prospectConfirmation, type LeadForEmail } from "@/lib/server/email/templates";

const PRIMARY = "+91 80767 53004";
const SECONDARY = "+91 93110 84846";

describe("contact defaults (OD-02, OD-03)", () => {
  it("publishes contact@weblytech.in and not the old webly.in address", () => {
    expect(contactDefaults.email).toBe("contact@weblytech.in");
    expect(JSON.stringify({ contactDefaults, phoneDirectory, businessHours })).not.toMatch(/webly\.in/);
  });

  it("lists the primary number first, then the secondary", () => {
    expect(contactDefaults.phones).toEqual([PRIMARY, SECONDARY]);
    expect(phoneDirectory.map((p) => p.role)).toEqual(["Primary", "Secondary"]);
  });

  it("states the confirmed business hours", () => {
    expect(businessHours.label).toBe("Monday–Saturday, 10 AM–7 PM IST");
  });

  it("keeps the canonical website address", () => {
    expect(contactDefaults.website).toBe("https://www.weblytech.in");
  });
});

describe("phone helpers", () => {
  it("builds tel: links with digits and a leading plus only", () => {
    expect(telHref(PRIMARY)).toBe("tel:+918076753004");
    expect(telHref(SECONDARY)).toBe("tel:+919311084846");
  });

  it("builds WhatsApp links as https://wa.me/<digits> for both confirmed numbers", () => {
    expect(whatsappHref(PRIMARY)).toBe("https://wa.me/918076753004");
    expect(whatsappHref(SECONDARY)).toBe("https://wa.me/919311084846");
    expect(whatsappHref("+918076753004")).toBe("https://wa.me/918076753004");
  });

  it("never invents a WhatsApp link or a role for a number the owner did not confirm", () => {
    expect(whatsappHref("+91 98765 43210")).toBeNull();
    expect(phoneRole("+91 98765 43210")).toBeNull();
    expect(whatsappHref("not a number")).toBeNull();
  });

  it("matches roles by number, not by position or formatting", () => {
    expect(phoneRole("+918076753004")).toBe("Primary");
    expect(phoneRole("91 93110 84846")).toBe("Secondary");
  });

  it("puts the primary first even if CRM Settings still holds the old order, without changing the input", () => {
    const stale = [SECONDARY, PRIMARY] as const;
    expect(orderPhones(stale)).toEqual([PRIMARY, SECONDARY]);
    expect(stale).toEqual([SECONDARY, PRIMARY]);
    expect(primaryPhone(stale)).toBe(PRIMARY);
    expect(orderPhones([SECONDARY, "+91 98765 43210", PRIMARY])).toEqual([PRIMARY, SECONDARY, "+91 98765 43210"]);
    expect(primaryPhone([])).toBeNull();
  });
});

describe("<ContactDetails> markup (footer and contact page)", () => {
  const html = renderToStaticMarkup(createElement(ContactDetails, { email: "contact@weblytech.in", phones: [SECONDARY, PRIMARY] }));

  it("links the email with mailto:", () => {
    expect(html).toContain('href="mailto:contact@weblytech.in"');
    expect(html).toContain(">contact@weblytech.in</a>");
  });

  it("shows both numbers, primary first, each labelled and with a tel: link", () => {
    expect(html.indexOf("Primary phone")).toBeGreaterThan(-1);
    expect(html.indexOf("Primary phone")).toBeLessThan(html.indexOf("Secondary phone"));
    expect(html.indexOf(PRIMARY)).toBeLessThan(html.indexOf(SECONDARY));
    expect(html).toContain('href="tel:+918076753004"');
    expect(html).toContain('href="tel:+919311084846"');
  });

  it("adds WhatsApp links that open in a new tab safely and say so in their accessible name", () => {
    for (const d of ["918076753004", "919311084846"]) {
      const a = new RegExp(`<a href="https://wa\\.me/${d}"[^>]*>`).exec(html)?.[0] ?? "";
      expect(a, d).toContain('target="_blank"');
      expect(a).toContain('rel="noopener noreferrer"');
      expect(a).toMatch(/aria-label="WhatsApp \+91 [\d ]+ \(opens in a new tab\)"/);
    }
  });

  it("keeps the visible text inside every accessible name and the business hours visible", () => {
    expect(html).toContain('aria-label="Call primary number +91 80767 53004"');
    expect(html).toContain('aria-label="Call secondary number +91 93110 84846"');
    expect(html).toContain("Monday–Saturday, 10 AM–7 PM IST");
    expect(html.match(/class="tap-link /g)?.length).toBe(5);
  });

  it("omits the email row when no email is configured instead of showing a blank one", () => {
    const none = renderToStaticMarkup(createElement(ContactDetails, { email: null, phones: [PRIMARY] }));
    expect(none).not.toContain("mailto:");
    expect(none).toContain("tel:+918076753004");
  });
});

describe("confirmation email (prospect)", () => {
  const lead = { reference: "WT-TEST-1", name: "Test Person", email: "tester@example.invalid", phone: null, company: null, contactMethod: null, departments: ["growth"], services: [], businessType: null, goal: null, budget: null, timeline: null, description: "x", existingUrl: null, summary: null, sourcePath: null, utmSource: null, utmCampaign: null, createdAt: new Date("2026-01-01T00:00:00Z"), submissionCount: 1 } as unknown as LeadForEmail;

  it("names the new email, both numbers (primary first) and the hours, and never the old address", () => {
    const { text } = prospectConfirmation(lead, { email: "contact@weblytech.in", phones: [SECONDARY, PRIMARY] });
    expect(text).toContain(`You can also reach us at contact@weblytech.in · ${PRIMARY} · ${SECONDARY} (Monday–Saturday, 10 AM–7 PM IST).`);
    expect(text).not.toContain("webly.in");
  });

  it("leaves the contact line out when there is nothing to show", () => {
    const { text } = prospectConfirmation(lead, { email: null, phones: [] });
    expect(text).not.toContain("You can also reach us");
  });
});

describe("notice shown instead of the form while online briefs are not open", () => {
  const SENTENCE =
    "Online project briefs are not open yet. To start a project, email contact@weblytech.in or call +91 80767 53004 (Monday–Saturday, 10 AM–7 PM IST).";
  const plain = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const notice = renderToStaticMarkup(createElement(InquiryUnavailable, { email: contactDefaults.email, phones: contactDefaults.phones, hours: businessHours.label }));

  it("says, before anything is asked, exactly what the owner approved", () => {
    expect(plain(notice)).toContain(SENTENCE);
  });

  it("links the approved email with mailto: and the primary number with tel:", () => {
    expect(notice).toContain('href="mailto:contact@weblytech.in"');
    expect(notice).toContain('href="tel:+918076753004"');
  });

  it("lists both numbers, primary first, each with a tel: link and a WhatsApp link that opens safely in a new tab", () => {
    expect(notice).toContain('href="tel:+919311084846"');
    expect(notice.indexOf("tel:+918076753004")).toBeLessThan(notice.indexOf("tel:+919311084846"));
    for (const wa of ["https://wa.me/918076753004", "https://wa.me/919311084846"]) {
      const at = notice.indexOf(`href="${wa}"`);
      expect(at, `${wa} is linked`).toBeGreaterThan(-1);
      const tag = notice.slice(notice.lastIndexOf("<a ", at), notice.indexOf(">", at) + 1);
      expect(tag, wa).toMatch(/target="_blank"/);
      expect(tag, wa).toMatch(/rel="noopener noreferrer"/);
    }
  });

  it("shows the business hours", () => {
    expect(plain(notice)).toContain("Monday–Saturday, 10 AM–7 PM IST");
  });

  it("renders no form, no step counter and no submit control", () => {
    expect(notice).not.toMatch(/<form|<textarea|<input|Step 1 of 8|Send project brief|Continue/);
  });

  it("is what <ProjectConfigurator> renders when delivery is unavailable, with the form left out", () => {
    const html = renderToStaticMarkup(
      createElement(ProjectConfigurator, { deliveryAvailable: false, contact: { email: contactDefaults.email, phone: primaryPhone(contactDefaults.phones), phones: contactDefaults.phones, hours: businessHours.label } }),
    );
    expect(plain(html)).toContain(SENTENCE);
    expect(html).not.toMatch(/<form|Step 1 of 8/);
  });

  it("falls back to the published defaults when the page passes no contact settings", () => {
    const html = renderToStaticMarkup(createElement(ProjectConfigurator, { deliveryAvailable: false }));
    expect(plain(html)).toContain(SENTENCE);
  });

  it("uses the resolved settings (CRM or environment) rather than hard-coded values", () => {
    const html = renderToStaticMarkup(createElement(InquiryUnavailable, { email: "hello@example.test", phones: ["+91 99999 00000"], hours: "Weekdays, 9 AM–5 PM" }));
    expect(plain(html)).toContain("email hello@example.test or call +91 99999 00000 (Weekdays, 9 AM–5 PM).");
    expect(html).not.toContain("weblytech.in");
  });

  it("still gives a usable message when no email or number is configured", () => {
    const html = renderToStaticMarkup(createElement(InquiryUnavailable, { email: null, phones: [], hours: businessHours.label }));
    expect(plain(html)).toContain("Online project briefs are not open yet. To start a project, use the contact details below (Monday–Saturday, 10 AM–7 PM IST).");
    expect(html).not.toContain("mailto:");
  });
});
