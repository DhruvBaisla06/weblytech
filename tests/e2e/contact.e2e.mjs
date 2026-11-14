/**
 * Inquiry form (B6-T07): the eight-step project configurator on /contact, in a real browser against the production build.
 * Covers client validation, success, the honest demo state, server and network failures, retry, the bot protections the
 * form owns, what leaves the browser, keyboard completion, and mobile layout.
 *
 * Nothing is sent anywhere. The form is only offered when the deployment can store or forward a brief, so this suite starts the
 * server with a delivery channel that points at a loopback discard port (it can never deliver); and every response the form
 * receives, success, "not sent" and each failure, is stubbed in the browser with page.route, so no request ever reaches the
 * real endpoint. The "online briefs are not open yet" page (no channel at all) is covered in inquiry-unavailable.e2e.mjs.
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { launchBrowser, newPage, startServer, VIEWPORTS } from "./helpers.mjs";

let server;
let browser;
before(async () => {
  server = await startServer({ env: { INQUIRY_WEBHOOK_URL: "http://127.0.0.1:9/discard" } });
  browser = await launchBrowser();
});
after(async () => {
  await browser?.close();
  await server?.stop();
});

const DESCRIPTION = "Automated test brief: please ignore. We would like a new website and a lead generation campaign.";
const EMAIL = "form-test@example.invalid";
const ERROR = '[id$="-error"]';
/** Chrome's "preloaded but not used" hint for a route stylesheet that Next prefetched via the header link is not a page problem. */
const realProblems = (problems) => problems.filter((p) => !/was preloaded using link preload but not used/.test(p));
const json = (status, body) => ({ status, contentType: "application/json", body: JSON.stringify(body) });

async function open(vp, opts = {}) {
  const t = await newPage(browser, vp);
  if (opts.api) await t.page.route("**/api/inquiry", opts.api);
  await t.page.goto(server.baseUrl + "/contact", { waitUntil: "load" });
  await t.page.waitForSelector("form");
  // The form ignores submissions faster than three seconds (bot time trap), as the server does.
  await t.page.waitForTimeout(3300);
  return t;
}

const cont = (page) => page.getByRole("button", { name: /^Continue/ });
const send = (page) => page.getByRole("button", { name: "Send project brief" });
const stepText = (page) => page.locator("form").getByText(/^Step \d of 8$/).innerText();
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Fill steps 1 to 7 and stop on the review step. `onStep` runs on every step with the step number (1 to 8). */
async function toReview(page, onStepRaw = async () => {}) {
  const onStep = async (n) => {
    await page.locator("form").getByText(`Step ${n} of 8`, { exact: true }).waitFor();
    // The progress label updates at once, but the step content swaps after its exit animation (AnimatePresence "wait").
    await page.waitForTimeout(450);
    await onStepRaw(n);
  };
  await onStep(1);
  await page.getByText("Growth Lab", { exact: false }).first().click();
  await cont(page).click();
  await onStep(2);
  await page.getByText("Startup", { exact: true }).first().click();
  await cont(page).click();
  await onStep(3);
  await page.getByText("Generate more qualified leads", { exact: true }).first().click();
  await cont(page).click();
  await onStep(4);
  await page.getByText("Not sure yet", { exact: true }).first().click();
  await cont(page).click();
  await onStep(5);
  await page.getByText("Flexible", { exact: true }).first().click();
  await cont(page).click();
  await onStep(6);
  await page.locator('textarea[name="description"]').fill(DESCRIPTION);
  await cont(page).click();
  await onStep(7);
  await page.locator('input[name="name"]').fill("Form Test");
  await page.locator('input[name="email"]').fill(EMAIL);
  await page.locator('input[name="consent"]').check();
  await cont(page).click();
  await send(page).waitFor();
  await onStep(8);
}

const outcome = (page) => page.locator("main").innerText().then((t) => t.replace(/\s+/g, " "));

describe("validation", () => {
  it("blocks an empty step with a visible error and does not advance", async () => {
    const { ctx, page, problems } = await open(VIEWPORTS.desktop);
    try {
      await cont(page).click();
      await page.waitForTimeout(300);
      assert.match(await stepText(page), /Step 1 of 8/);
      assert.ok((await page.locator(ERROR).filter({ hasText: /\S/ }).count()) > 0, "an error message is shown");
      assert.deepEqual(realProblems(problems), []);
    } finally {
      await ctx.close();
    }
  });

  it("rejects a description under 20 characters, an invalid email and missing consent", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await page.getByText("Growth Lab").first().click();
      await cont(page).click();
      await page.getByText("Startup", { exact: true }).first().click();
      await cont(page).click();
      await page.getByText("Generate more qualified leads", { exact: true }).first().click();
      await cont(page).click();
      await page.getByText("Not sure yet", { exact: true }).first().click();
      await cont(page).click();
      await page.getByText("Flexible", { exact: true }).first().click();
      await cont(page).click();
      await page.locator('textarea[name="description"]').fill("short");
      await cont(page).click();
      assert.match(await stepText(page), /Step 6 of 8/);
      assert.ok((await page.locator(ERROR).filter({ hasText: /20 characters/ }).count()) === 1, "description error is specific");
      await page.locator('textarea[name="description"]').fill(DESCRIPTION);
      await cont(page).click();
      await page.locator('input[name="name"]').fill("Form Test");
      await page.locator('input[name="email"]').fill("not-an-email");
      await cont(page).click();
      assert.match(await stepText(page), /Step 7 of 8/);
      assert.ok((await page.locator(ERROR).filter({ hasText: /valid email/i }).count()) === 1, "email error is specific");
      assert.ok((await page.locator(ERROR).filter({ hasText: /agree/i }).count()) === 1, "consent error is specific");
      assert.equal(await page.locator('input[name="email"]').getAttribute("aria-invalid"), "true");
    } finally {
      await ctx.close();
    }
  });
});

describe("outcomes", () => {
  it("success: shows the thank-you and reference only when the server says delivered, and sends the expected fields", async () => {
    let posted;
    const { ctx, page, problems } = await open(VIEWPORTS.desktop, {
      api: (route) => {
        posted = JSON.parse(route.request().postData());
        return route.fulfill(json(200, { ok: true, delivered: true, stored: true, reference: "WT-TEST-0001" }));
      },
    });
    try {
      await toReview(page);
      await send(page).click();
      await page.getByText("Thank you. Your brief is with us.").waitFor();
      assert.match(await outcome(page), /Reference WT-TEST-0001/);
      assert.equal(posted.consent, true);
      assert.equal(posted.hp, "");
      assert.ok(posted.elapsedMs >= 3000, `time trap measured on the client (${posted.elapsedMs} ms)`);
      assert.deepEqual(posted.departments, ["growth"]);
      assert.equal(posted.email, EMAIL);
      assert.ok(posted.meta?.submissionId, "idempotency id is sent");
      assert.deepEqual(realProblems(problems), []);
    } finally {
      await ctx.close();
    }
  });

  for (const vp of [VIEWPORTS.desktop, VIEWPORTS.mobile]) {
    it(`${vp.name}: defensive fallback: if the server answers "demo mode", the form says the brief was NOT sent`, async () => {
      // The page only offers the form when delivery is configured, so this answer should not happen; if configuration changes
      // between page load and submit it can, and the visitor must never be told it worked.
      const { ctx, page } = await open(vp, { api: (route) => route.fulfill(json(200, { ok: true, delivered: false, mode: "demo" })) });
      try {
        await toReview(page);
        await send(page).click();
        await page.getByText("Your brief is complete, but was not sent.").waitFor();
        const text = await outcome(page);
        assert.match(text, /demonstration mode/);
        assert.doesNotMatch(text, /Thank you\. Your brief is with us/);
        assert.ok((await page.locator('main a[href^="mailto:"]').count()) >= 1, "offers the real contact email as the fallback");
        // OD-02 / OD-03: the fallback names the confirmed email, the PRIMARY phone and the business hours.
        const fb = page.locator("main [role=status]");
        assert.equal(await fb.locator('a[href="mailto:contact@weblytech.in"]').count(), 1, "confirmed email, as a mailto link");
        assert.equal(await fb.locator('a[href="tel:+918076753004"]').count(), 1, "primary phone, as a tel link");
        assert.match(text, /primary number/);
        assert.match(text, /Monday–Saturday, 10 AM–7 PM IST/);
        assert.doesNotMatch(text, /webly\.in/, "the old address is not offered");
      } finally {
        await ctx.close();
      }
    });
  }

  it("server error: shows an error with Try again, never success, and a retry can succeed", async () => {
    let calls = 0;
    const { ctx, page } = await open(VIEWPORTS.desktop, {
      api: (route) => {
        calls++;
        return calls === 1
          ? route.fulfill(json(503, { ok: false, error: "We could not save your inquiry right now. Nothing was sent. Please try again in a few minutes." }))
          : route.fulfill(json(200, { ok: true, delivered: true, stored: true, reference: "WT-TEST-RETRY" }));
      },
    });
    try {
      await toReview(page);
      await send(page).click();
      const alert = page.locator('form [role="alert"]');
      await alert.waitFor();
      assert.match(await alert.innerText(), /Your brief was not sent/);
      assert.match(await alert.innerText(), /Nothing was sent/);
      assert.doesNotMatch(await outcome(page), /Thank you/);
      await alert.getByRole("button", { name: "Try again" }).click();
      await page.getByText("Thank you. Your brief is with us.").waitFor();
      assert.equal(calls, 2);
    } finally {
      await ctx.close();
    }
  });

  it("rate limit (429): explains it and offers a retry", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop, { api: (route) => route.fulfill(json(429, { ok: false, error: "Too many inquiries from this connection. Please try again later.", retryAfter: 600 })) });
    try {
      await toReview(page);
      await send(page).click();
      const alert = page.locator('form [role="alert"]');
      await alert.waitFor();
      assert.match(await alert.innerText(), /Too many inquiries/);
      assert.equal(await alert.getByRole("button", { name: "Try again" }).count(), 1);
    } finally {
      await ctx.close();
    }
  });

  it("server-side validation (422): returns the visitor to the step with the problem", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop, { api: (route) => route.fulfill(json(422, { ok: false, error: "Please fix the highlighted fields.", errors: { email: "Please enter a valid email address." } })) });
    try {
      await toReview(page);
      await send(page).click();
      await page.locator('form [role="alert"]').waitFor();
      assert.match(await stepText(page), /Step 7 of 8/);
      // The step content swaps after its exit animation, so wait for the message instead of counting immediately.
      await page.locator(ERROR).filter({ hasText: /valid email/i }).waitFor({ timeout: 5000 });
    } finally {
      await ctx.close();
    }
  });

  it("network failure: says nothing was sent and offers a retry", async () => {
    const { ctx, page } = await open(VIEWPORTS.mobile, { api: (route) => route.abort() });
    try {
      await toReview(page);
      await send(page).click();
      const alert = page.locator('form [role="alert"]');
      await alert.waitFor();
      assert.match(await alert.innerText(), /could not reach the server/i);
      assert.match(await alert.innerText(), /nothing was sent/i);
      assert.doesNotMatch(await outcome(page), /Thank you/);
    } finally {
      await ctx.close();
    }
  });
});

describe("what stays in the browser", () => {
  it("answers are never written to local or session storage", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await toReview(page);
      const dump = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }));
      for (const secret of [EMAIL, "Form Test", "lead generation campaign"]) assert.ok(!dump.includes(secret), `storage does not contain "${secret}"`);
    } finally {
      await ctx.close();
    }
  });

  it("the honeypot is hidden from people and assistive tech and is not reachable with Tab", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await toReview(page, async (n) => {
        if (n !== 7) return;
        const hp = page.locator('input[name="contact_notes_hp"]');
        assert.equal(await hp.count(), 1);
        assert.equal(await hp.getAttribute("tabindex"), "-1");
        assert.equal(await hp.evaluate((e) => e.closest("[aria-hidden]")?.getAttribute("aria-hidden")), "true");
        assert.equal(await hp.evaluate((e) => e.getBoundingClientRect().left < -100), true, "positioned off screen");
        const seen = [];
        await page.locator('input[name="name"]').focus();
        for (let i = 0; i < 12; i++) {
          await page.keyboard.press("Tab");
          seen.push(await page.evaluate(() => document.activeElement?.getAttribute("name")));
        }
        assert.ok(!seen.includes("contact_notes_hp"), `Tab order never lands on the honeypot: ${seen.join(", ")}`);
      });
    } finally {
      await ctx.close();
    }
  });
});

describe("keyboard", () => {
  it("the whole form can be completed from the keyboard", async () => {
    let posted;
    const { ctx, page } = await open(VIEWPORTS.desktop, {
      api: (route) => {
        posted = JSON.parse(route.request().postData());
        return route.fulfill(json(200, { ok: true, delivered: true, stored: true, reference: "WT-KEYS" }));
      },
    });
    try {
      const pick = async (name) => {
        await page.locator(`input[name="${name}"]`).first().focus();
        await page.keyboard.press("Space");
      };
      await page.locator('form input[type="checkbox"]').first().focus();
      await page.keyboard.press("Space");
      await page.keyboard.press("Enter"); // implicit submission advances the step
      await page.waitForFunction(() => /Step 2 of 8/.test(document.querySelector("form")?.textContent ?? ""));
      for (const [name, nextStep] of [["businessType", 3], ["goal", 4], ["budget", 5], ["timeline", 6]]) {
        await pick(name);
        await page.keyboard.press("Enter");
        await page.waitForFunction((n) => new RegExp(`Step ${n} of 8`).test(document.querySelector("form")?.textContent ?? ""), nextStep);
      }
      await page.locator('textarea[name="description"]').focus();
      await page.keyboard.type(DESCRIPTION);
      await cont(page).focus();
      await page.keyboard.press("Enter");
      await page.locator('input[name="name"]').waitFor();
      await page.locator('input[name="name"]').focus();
      await page.keyboard.type("Keyboard Test");
      await page.keyboard.press("Tab");
      await page.keyboard.type(EMAIL);
      await page.locator('input[name="consent"]').focus();
      await page.keyboard.press("Space");
      await cont(page).focus();
      await page.keyboard.press("Enter");
      await send(page).waitFor();
      await send(page).focus();
      await page.keyboard.press("Enter");
      await page.getByText("Thank you. Your brief is with us.").waitFor();
      assert.equal(posted.name, "Keyboard Test");
      assert.equal(posted.consent, true);
    } finally {
      await ctx.close();
    }
  });
});

/** Focus helpers: describe what has focus, and sample it every frame for a while. */
const describeFocus = (page) =>
  page.evaluate(() => {
    const e = document.activeElement;
    if (!e || e === document.body) return "BODY";
    return `${e.tagName}${e.tagName === "H2" ? ":" + e.textContent.trim().slice(0, 24) : ""}`;
  });
const sampleFocus = (page, ms) =>
  page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        const seen = [];
        const t0 = performance.now();
        const tick = () => {
          const e = document.activeElement;
          const d = !e || e === document.body ? "BODY" : e.tagName === "H2" ? "H2:" + e.textContent.trim().slice(0, 24) : e.tagName;
          if (seen[seen.length - 1] !== d) seen.push(d);
          if (performance.now() - t0 < ms) requestAnimationFrame(tick);
          else resolve(seen);
        };
        tick();
      }),
    ms,
  );

describe("focus management (N1)", () => {
  for (const reduced of [false, true]) {
    const mode = reduced ? "reduced motion" : "full motion";

    it(`${mode}: forward and backward moves focus to the new heading and never to <body> or the old heading`, async () => {
      const { ctx, page } = await newPage(browser, VIEWPORTS.desktop, reduced ? { reducedMotion: "reduce" } : {});
      try {
        await page.goto(server.baseUrl + "/contact", { waitUntil: "load" });
        await page.waitForSelector("form");
        await page.waitForTimeout(3300);
        const heading = () => page.evaluate(() => document.querySelector("form h2")?.textContent.trim().slice(0, 24));
        /** Perform a step change and report what had focus on every frame. `strict`: focus may never touch <body>. */
        const move = async (label, action, strict) => {
          const oldHeading = await heading();
          const sampling = sampleFocus(page, 1500);
          await action();
          const seen = await sampling;
          const newHeading = await heading();
          assert.notEqual(newHeading, oldHeading, `${label}: the step changed`);
          // seen[0] is the state before the action (the old heading may legitimately hold focus then); it must not be re-focused afterwards.
          assert.ok(!seen.slice(1).includes(`H2:${oldHeading}`), `${label}: the old heading was never focused after the action: ${seen.join(" > ")}`);
          assert.equal(seen.at(-1), `H2:${newHeading}`, `${label}: ends on the new heading: ${seen.join(" > ")}`);
          if (strict) assert.ok(!seen.includes("BODY"), `${label}: focus never fell to the body: ${seen.join(" > ")}`);
        };
        await page.getByText("Growth Lab").first().click();
        await move("forward 1 to 2", () => cont(page).click(), true);
        await page.getByText("Startup", { exact: true }).first().click();
        await move("forward 2 to 3", () => cont(page).click(), true);
        // The Back button stays mounted going from step 3 to 2, so focus must never leave the page's controls.
        await move("backward 3 to 2", () => page.getByRole("button", { name: /Back/ }).click(), true);
        // Going back to step 1 removes the Back button itself (it is not rendered on the first step), so focus is on <body> for the
        // brief exit animation: that is allowed, but it must still end on the new heading and never on the old one.
        await move("backward 2 to 1", () => page.getByRole("button", { name: /Back/ }).click(), false);
      } finally {
        await ctx.close();
      }
    });
  }

  it("a validation error puts focus on the first invalid field and leaves it there", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await cont(page).click(); // nothing chosen on step 1
      await page.waitForTimeout(300);
      const onField = () => page.evaluate(() => document.activeElement?.tagName === "INPUT" && !!document.activeElement.closest('[data-field="departments"]'));
      assert.ok(await onField(), "focus landed on the first invalid field");
      await page.waitForTimeout(1000);
      assert.ok(await onField(), "focus did not move again");
    } finally {
      await ctx.close();
    }
  });

  it("typing after an error never pulls focus away from the field", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop, {
      api: (route) => route.fulfill(json(503, { ok: false, error: "We could not save your inquiry right now. Nothing was sent." })),
    });
    try {
      await toReview(page);
      await send(page).click();
      await page.locator('form [role="alert"]').waitFor();
      await page.waitForTimeout(500);
      assert.notEqual(await describeFocus(page), "BODY", "after the error, focus is on a real element");
      await page.getByRole("button", { name: /^Edit\s*Contact$/ }).first().click();
      await page.locator('input[name="email"]').waitFor();
      await page.waitForTimeout(800);
      await page.locator('input[name="email"]').focus();
      await page.keyboard.type("x");
      await page.waitForTimeout(800);
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "email", "focus stayed in the email field while the error cleared");
    } finally {
      await ctx.close();
    }
  });

  it("a server-side validation error returns focus to the heading of the step with the problem", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop, {
      api: (route) => route.fulfill(json(422, { ok: false, error: "Please fix the highlighted fields.", errors: { email: "Please enter a valid email address." } })),
    });
    try {
      await toReview(page);
      const sampling = sampleFocus(page, 1800);
      await send(page).click();
      const seen = await sampling;
      assert.match(seen.at(-1), /^H2:How can we reach you/, `ends on the contact step heading: ${seen.join(" > ")}`);
    } finally {
      await ctx.close();
    }
  });

  it("a network failure leaves focus on a real element in the form, not on <body>", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop, { api: (route) => route.abort() });
    try {
      await toReview(page);
      await send(page).click();
      await page.locator('form [role="alert"]').waitFor();
      await page.waitForTimeout(600);
      assert.match(await describeFocus(page), /^H2:Review your project/);
    } finally {
      await ctx.close();
    }
  });

  it("a successful submission moves focus to the thank-you heading", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop, { api: (route) => route.fulfill(json(200, { ok: true, delivered: true, stored: true, reference: "WT-FOCUS" })) });
    try {
      await toReview(page);
      await send(page).click();
      await page.getByText("Thank you. Your brief is with us.").waitFor();
      await page.waitForTimeout(400);
      assert.match(await describeFocus(page), /^H2:Thank you/);
    } finally {
      await ctx.close();
    }
  });

  it("focus the visitor moved elsewhere during the animation is not taken back", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await page.getByText("Growth Lab").first().click();
      await cont(page).click();
      await page.locator('header a[href="/work"]').first().focus(); // moved away while the step is animating out
      await page.waitForTimeout(1200);
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("href")), "/work");
    } finally {
      await ctx.close();
    }
  });

  it("the new heading is announced: it is the focused h2, it has tabindex -1 and it names the form", async () => {
    const { ctx, page } = await open(VIEWPORTS.desktop);
    try {
      await page.getByText("Growth Lab").first().click();
      await cont(page).click();
      await page.waitForTimeout(900);
      const r = await page.evaluate(() => {
        const form = document.querySelector("form");
        const label = document.getElementById(form.getAttribute("aria-labelledby"));
        const active = document.activeElement;
        return { sameHeading: label === active, tag: active.tagName, tabindex: active.getAttribute("tabindex"), headings: form.querySelectorAll("h2").length, name: label?.textContent.trim() };
      });
      assert.deepEqual({ sameHeading: r.sameHeading, tag: r.tag, tabindex: r.tabindex, headings: r.headings }, { sameHeading: true, tag: "H2", tabindex: "-1", headings: 1 });
      assert.match(r.name, /What kind of business/);
    } finally {
      await ctx.close();
    }
  });
});

describe("mobile layout", () => {
  for (const width of [320, 360, 390, 768]) {
    it(`${width}px: no horizontal overflow on any step or in the error state`, async () => {
      const vp = { name: `w${width}`, viewport: { width, height: 800 }, context: { hasTouch: true, isMobile: true } };
      const { ctx, page } = await open(vp, { api: (route) => route.abort() });
      try {
        const widths = [];
        await toReview(page, async () => widths.push(await overflow(page)));
        await send(page).click();
        await page.locator('form [role="alert"]').waitFor();
        widths.push(await overflow(page));
        assert.deepEqual(widths.filter((w) => w > 0), [], `overflow per step: ${widths.join(", ")}`);
      } finally {
        await ctx.close();
      }
    });
  }

  it("390px: step controls are at least 44px tall", async () => {
    const { ctx, page } = await open(VIEWPORTS.mobile);
    try {
      const small = await page.evaluate(() => [...document.querySelectorAll("form button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5).map((b) => `${b.textContent.trim().slice(0, 20)} ${Math.round(b.getBoundingClientRect().height)}px`));
      assert.deepEqual(small, []);
    } finally {
      await ctx.close();
    }
  });
});
