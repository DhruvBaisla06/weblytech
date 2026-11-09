#!/usr/bin/env node
/**
 * Send ONE clearly labelled test brief to a running deployment, to confirm that
 * email/webhook delivery really works end to end.
 *
 *   node scripts/send-test-inquiry.mjs https://your-deployment.example you@your-inbox.example
 *
 * Exit code 0 only when the server confirms delivery (delivered: true + reference).
 * Afterwards, CHECK THE INBOX / CRM yourself: the server confirms the provider
 * accepted the message, not that it reached a mailbox.
 * Note: the endpoint allows 3 briefs per email address per hour.
 */
const [, , base, email] = process.argv;
if (!base || !email) {
  console.error("Usage: node scripts/send-test-inquiry.mjs <site origin> <your email for the reply-to>");
  process.exit(2);
}
const origin = new URL(base).origin;
const body = {
  departments: ["engineering"],
  services: ["Website"],
  businessType: "Other",
  goal: "Other",
  budget: "Not sure yet",
  timeline: "Flexible",
  description: "TEST SUBMISSION: delivery check sent with scripts/send-test-inquiry.mjs. Please ignore.",
  existingUrl: "",
  name: "Delivery Test",
  email,
  company: "",
  phone: "",
  contactMethod: "Email",
  consent: true,
  hp: "",
  elapsedMs: 30000,
};
const res = await fetch(`${origin}/api/inquiry`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: origin },
  body: JSON.stringify(body),
});
const json = await res.json().catch(() => null);
console.log(`HTTP ${res.status}`, json);
if (json?.ok && json.delivered) {
  console.log(`\nAccepted by a delivery channel. Reference ${json.reference}. Now confirm it arrived in the inbox/CRM.`);
  process.exit(0);
}
if (json?.ok && !json.delivered) console.log("\nDemo mode: no delivery channel is configured on that deployment. Nothing was sent.");
else console.log("\nNot delivered. Check the server logs for '[inquiry]' lines (they never contain personal data).");
process.exit(1);
