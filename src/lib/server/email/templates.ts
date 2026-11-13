/**
 * Plain-text email templates. Plain text keeps visitor input inert (no HTML
 * injection) and renders reliably in every client. Copy makes no promises about
 * response times, prices or outcomes.
 */
import { businessHours } from "@/content/site";
import { orderPhones } from "@/lib/contact";

export type LeadForEmail = {
  reference: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  contactMethod: string | null;
  departments: string[];
  services: string[];
  businessType: string | null;
  goal: string | null;
  budget: string | null;
  timeline: string | null;
  existingUrl: string | null;
  description: string;
  summary: string | null;
  sourcePath: string | null;
  utmSource: string | null;
  utmCampaign: string | null;
  createdAt: Date;
};

const line = (k: string, v: string | null | undefined) => `${k}: ${v && v.trim() ? v : "—"}`;
const DEPT: Record<string, string> = { engineering: "Digital Engineering", content: "Content Studio", growth: "Growth Lab" };
const depts = (xs: string[]) => xs.map((x) => DEPT[x] ?? x).join(" + ") || "General";

/** Strips line breaks so user input can never inject extra headers into a subject. */
const oneLine = (s: string, max = 80) => s.replace(/[\r\n]+/g, " ").slice(0, max);

export function agencyNotification(l: LeadForEmail, opts: { crmUrl: string | null; repeat: boolean }) {
  const subject = `${opts.repeat ? "Repeat inquiry" : "New inquiry"} ${l.reference}: ${oneLine(l.company || l.name, 60)} (${depts(l.departments)})`;
  const text = [
    `${opts.repeat ? "A repeat inquiry was added to an existing lead" : "A new project inquiry arrived"} (${l.reference}).`,
    "",
    l.summary ?? "",
    "",
    line("Name", l.name),
    line("Email", l.email),
    line("Phone", l.phone),
    line("Company / brand", l.company),
    line("Prefers", l.contactMethod),
    "",
    line("Departments", depts(l.departments)),
    line("Services", l.services.join(", ")),
    line("Business type", l.businessType),
    line("Goal", l.goal),
    line("Budget", l.budget),
    line("Timeline", l.timeline),
    line("Existing site", l.existingUrl),
    "",
    "Project details:",
    l.description,
    "",
    line("Source page", l.sourcePath),
    line("Campaign", [l.utmSource, l.utmCampaign].filter(Boolean).join(" / ")),
    `Received ${l.createdAt.toISOString()}.`,
    ...(opts.crmUrl ? ["", `Open in CRM: ${opts.crmUrl}`] : []),
  ].join("\n");
  return { subject, text, replyTo: l.email };
}

export function prospectConfirmation(l: LeadForEmail, contact: { email: string | null; phones: string[] }) {
  const subject = `We received your project brief (${l.reference})`;
  const reach = [contact.email, ...orderPhones(contact.phones)].filter(Boolean).join(" · ");
  const text = [
    `Hi ${oneLine(l.name, 60).split(" ")[0]},`,
    "",
    "Thank you for sending your project brief to Webly Tech. This email confirms we received it.",
    "",
    `Your reference: ${l.reference}`,
    "",
    "What you told us:",
    l.summary ?? depts(l.departments),
    "",
    "Our team reads every brief and will reply personally using the contact details you provided.",
    "If you need to add anything, simply reply to this email.",
    ...(reach ? ["", `You can also reach us at ${reach} (${businessHours.label}).`] : []),
    "",
    "Webly Tech",
    "",
    "You are receiving this one-off email because you submitted the project form on our website. We will not add you to any mailing list.",
  ].join("\n");
  return { subject, text };
}

export function followUpDigest(tasks: { title: string; dueAt: Date; leadName: string | null; reference: string | null }[], crmUrl: string | null) {
  const subject = `${tasks.length} follow-up${tasks.length === 1 ? "" : "s"} due`;
  const text = [
    "Follow-ups that are due or overdue:",
    "",
    ...tasks.map((t) => `• ${t.dueAt.toISOString().slice(0, 10)}  ${t.title}${t.leadName ? ` (${t.leadName}${t.reference ? `, ${t.reference}` : ""})` : ""}`),
    ...(crmUrl ? ["", `Open tasks: ${crmUrl}`] : []),
  ].join("\n");
  return { subject, text };
}

export function proposalStatus(p: { title: string; status: string; reference: string; leadName: string }, crmUrl: string | null) {
  const subject = `Proposal ${p.status.toLowerCase().replace("_", " ")}: ${oneLine(p.title, 60)} (${p.reference})`;
  const text = [`The proposal “${p.title}” for ${p.leadName} (${p.reference}) is now ${p.status.toLowerCase()}.`, ...(crmUrl ? ["", `Open lead: ${crmUrl}`] : [])].join("\n");
  return { subject, text };
}
