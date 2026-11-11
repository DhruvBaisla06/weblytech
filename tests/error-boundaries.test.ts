import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ErrorState, errorDigest } from "@/components/layout/ErrorState";
import SiteError from "@/app/(site)/error";
import CrmError from "@/app/crm/error";
import GlobalError from "@/app/global-error";

/**
 * Error boundary fallbacks (W1 / P11). These render the fallback UI on the server and check what a visitor sees:
 * a recovery action, a way home, a reference for support, and never the raw error message or stack.
 * (Triggering a real thrown error in the browser needs a throwing route, which the site deliberately does not ship.)
 */
const SECRET = "connection refused to postgres://app:hunter2@10.0.0.5/db";
const boom = Object.assign(new Error(SECRET), { digest: "d1g3st-42", stack: `Error: ${SECRET}\n    at secretFunction (/srv/app/server.js:10:5)` });
const noop = () => {};

describe("ErrorState", () => {
  it("offers a retry button and a way home, as an alert", () => {
    const html = renderToStaticMarkup(createElement(ErrorState, { retry: noop }));
    expect(html).toContain('role="alert"');
    expect(html).toContain("Try again");
    expect(html).toMatch(/<a[^>]+href="\/"[^>]*>Back to the studio/);
    expect(html).toContain("<h1");
  });

  it("shows the reference digest only when there is one", () => {
    expect(renderToStaticMarkup(createElement(ErrorState, { retry: noop }))).not.toContain("Reference:");
    expect(renderToStaticMarkup(createElement(ErrorState, { retry: noop, digest: "abc123" }))).toContain("Reference: abc123");
  });

  it("errorDigest reads only a string digest", () => {
    expect(errorDigest(boom)).toBe("d1g3st-42");
    expect(errorDigest(new Error("x"))).toBeUndefined();
    expect(errorDigest({ digest: 123 })).toBeUndefined();
    expect(errorDigest(null)).toBeUndefined();
    expect(errorDigest("text")).toBeUndefined();
  });
});

describe("route and global boundaries never leak the error message or stack", () => {
  const cases: [string, () => string][] = [
    ["site error page", () => renderToStaticMarkup(createElement(SiteError, { error: boom, retry: noop }))],
    ["CRM error page", () => renderToStaticMarkup(createElement(CrmError, { error: boom, retry: noop }))],
    ["global error page", () => renderToStaticMarkup(createElement(GlobalError, { error: boom, retry: noop }))],
  ];
  for (const [name, render] of cases) {
    it(name, () => {
      const html = render();
      expect(html).toContain("Try again");
      expect(html).toContain("d1g3st-42"); // the digest matches the server log entry
      expect(html).not.toContain("hunter2");
      expect(html).not.toContain("postgres://");
      expect(html).not.toContain("secretFunction");
      expect(html).not.toContain("server.js");
    });
  }

  it("the CRM boundary links back to the dashboard and the global one renders its own document shell", () => {
    expect(renderToStaticMarkup(createElement(CrmError, { error: boom, retry: noop }))).toMatch(/href="\/crm"/);
    const global = renderToStaticMarkup(createElement(GlobalError, { error: boom, retry: noop }));
    expect(global).toMatch(/^<html lang="en">/);
    expect(global).toContain("<body");
  });
});
