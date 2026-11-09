/**
 * End-to-end check of the inquiry pipeline on a running deployment.
 *
 *   DATABASE_URL="<that deployment's database>" node scripts/verify-inquiry-flow.mjs <origin> <your-test-inbox>
 *   npm run verify:inquiry -- https://<preview>.vercel.app you@example.com
 *
 * Steps (all submissions are clearly labelled TEST):
 *   1. submit a brief                          → expects { delivered: true, stored: true, reference }
 *   2. replay the identical request            → must return the SAME reference (idempotency)
 *   3. submit again from the same email        → must join the same lead (repeat-inquiry merge)
 *   4. read the database (read-only queries)   → lead, 2 submissions, outbound messages
 *   5. wait for the outbox                     → every message must reach SENT (= provider accepted, with an id)
 * Exit code 0 only if every check passes. It never prints credentials. It cannot read your inbox:
 * confirm both emails actually arrived, then open the lead in the CRM.
 *
 * Note: the deployment rate-limits 5 inquiries per IP per 10 minutes and 3 per email per hour.
 * Vercel Deployment Protection: set VERCEL_AUTOMATION_BYPASS_SECRET (Project → Settings → Deployment Protection →
 * Protection Bypass for Automation) and it is sent as the x-vercel-protection-bypass header. It is never printed.
 */
import { randomUUID } from "node:crypto";
import pg from "pg";

const [origin, inbox] = process.argv.slice(2);
if (!origin || !inbox || !/^https?:\/\//.test(origin) || !/@/.test(inbox)) {
  console.error("Usage: DATABASE_URL=... node scripts/verify-inquiry-flow.mjs <origin> <test-inbox>");
  process.exit(2);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL (of the same deployment) is required to verify persistence.");
  process.exit(2);
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const brief = (description) => ({
  departments: ["growth"],
  services: ["Lead generation"],
  businessType: "Other",
  goal: "Other",
  budget: "Not sure yet",
  timeline: "Flexible",
  description,
  existingUrl: "",
  name: "TEST SUBMISSION (verification script)",
  email: inbox,
  company: "Webly Tech verification",
  phone: "",
  contactMethod: "Email",
  consent: true,
  hp: "",
  elapsedMs: 15_000,
});

async function post(body) {
  const res = await fetch(new URL("/api/inquiry", origin), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: new URL(origin).origin,
      ...(process.env.VERCEL_AUTOMATION_BYPASS_SECRET ? { "x-vercel-protection-bypass": process.env.VERCEL_AUTOMATION_BYPASS_SECRET } : {}),
    },
    body: JSON.stringify(body),
  });
  if (res.status === 401 && !process.env.VERCEL_AUTOMATION_BYPASS_SECRET) console.log("HTTP 401: the preview is behind Vercel Deployment Protection. Set VERCEL_AUTOMATION_BYPASS_SECRET.");
  return { status: res.status, json: await res.json().catch(() => null) };
}

const stamp = new Date().toISOString();
const id1 = randomUUID();
const first = await post({ ...brief(`TEST SUBMISSION ${stamp}: automated end-to-end verification. Please ignore.`), meta: { submissionId: id1, sourcePath: "/verification", utm: { source: "verification" } } });
check("1. submission accepted and stored", first.status === 200 && first.json?.delivered === true && first.json?.stored === true, `HTTP ${first.status} ${JSON.stringify(first.json)}`);
const reference = first.json?.reference;
if (!reference) {
  console.log("\nStopping: the deployment did not store the inquiry. Check DATABASE_URL on the deployment and its logs.");
  process.exit(1);
}

const replay = await post({ ...brief(`TEST SUBMISSION ${stamp}: automated end-to-end verification. Please ignore.`), meta: { submissionId: id1 } });
check("2. identical retry returns the same reference", replay.json?.reference === reference, `got ${replay.json?.reference}`);

const repeat = await post({ ...brief(`TEST SUBMISSION ${stamp}: repeat inquiry from the same address. Please ignore.`), meta: { submissionId: randomUUID() } });
check("3. repeat inquiry joins the same lead", repeat.json?.reference === reference, `got ${repeat.json?.reference}`);

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  const lead = (await db.query('select id, "submissionCount", "sourcePath", "utmSource", stage from "Lead" where reference = $1', [reference])).rows[0];
  check("4. lead persisted with attribution", !!lead && lead.sourcePath === "/verification" && lead.utmSource === "verification", lead ? `stage ${lead.stage}` : "not found");
  const subs = lead ? (await db.query('select count(*)::int n from "InquirySubmission" where "leadId" = $1', [lead.id])).rows[0].n : 0;
  check("4b. two submissions recorded (replay not duplicated)", subs === 2, `${subs} submission(s)`);

  let logs = [];
  for (let i = 0; i < 30; i++) {
    logs = lead ? (await db.query('select kind, status, attempts, "providerId", "lastError", "toAddress" from "EmailLog" where "leadId" = $1 order by "createdAt"', [lead.id])).rows : [];
    if (logs.length && logs.every((l) => !["PENDING"].includes(l.status))) break;
    await new Promise((r) => setTimeout(r, 2000));
  }
  console.log("\nOutbound messages for this lead:");
  for (const l of logs) console.log(`  ${l.kind.padEnd(22)} ${l.status.padEnd(8)} attempts=${l.attempts} provider=${l.providerId ?? "-"} ${l.lastError ? `error="${l.lastError}"` : ""}`);
  const kinds = new Set(logs.map((l) => l.kind));
  check("5a. team notification queued", kinds.has("AGENCY_NOTIFICATION"));
  check("5b. visitor confirmation queued", kinds.has("PROSPECT_CONFIRMATION"));
  const emailLogs = logs.filter((l) => l.kind !== "CRM_WEBHOOK");
  check("5c. every email accepted by the provider (SENT with provider id)", emailLogs.length > 0 && emailLogs.every((l) => l.status === "SENT" && l.providerId));
} finally {
  await db.end();
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${failed ? `${failed} check(s) failed` : "All checks passed"}. Reference ${reference}.`);
console.log("Manual: confirm both emails arrived in the inboxes, then open the lead in /crm and check its Notifications panel.");
process.exit(failed ? 1 : 0);
