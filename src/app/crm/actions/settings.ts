"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { audit } from "@/lib/server/audit";
import { assertUser } from "@/lib/server/auth/dal";
import { hashPassword, passwordProblem } from "@/lib/server/auth/password";
import { revokeUserSessions } from "@/lib/server/auth/session";
import { db } from "@/lib/server/db";
import { retryDueEmails } from "@/lib/server/email/outbox";
import { SETTINGS_TAG } from "@/lib/server/settings";
import type { FormState } from "./auth";

const list = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);

const SettingsSchema = z.object({
  contactEmail: z.union([z.email(), z.literal("")]),
  phones: z.array(z.string().regex(/^[+()\d\s-]{6,24}$/, "Phone numbers may contain digits, spaces, +, - and brackets.")).max(5),
  websiteUrl: z.union([z.url({ protocol: /^https$/ }), z.literal("")]),
  instagramUrl: z.union([z.url({ protocol: /^https$/ }), z.literal("")]),
  address: z.string().trim().max(300),
  notificationEmails: z.array(z.email("Each notification address must be a valid email.")).max(10),
  sendProspectConfirmation: z.boolean(),
});

export async function saveSettings(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("settings:write");
  const p = SettingsSchema.safeParse({
    contactEmail: String(form.get("contactEmail") ?? "").trim(),
    phones: list(form.get("phones")),
    websiteUrl: String(form.get("websiteUrl") ?? "").trim(),
    instagramUrl: String(form.get("instagramUrl") ?? "").trim(),
    address: String(form.get("address") ?? ""),
    notificationEmails: list(form.get("notificationEmails")),
    sendProspectConfirmation: form.get("sendProspectConfirmation") === "on",
  });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the settings." };
  const d = p.data;
  const data = {
    contactEmail: d.contactEmail || null,
    phones: d.phones,
    websiteUrl: d.websiteUrl || null,
    instagramUrl: d.instagramUrl || null,
    address: d.address || null,
    notificationEmails: d.notificationEmails,
    sendProspectConfirmation: d.sendProspectConfirmation,
    updatedById: me.id,
  };
  await db().siteSettings.upsert({ where: { id: "site" }, create: { id: "site", ...data }, update: data });
  await audit({ actorId: me.id, action: "settings.update", entityType: "SiteSettings", entityId: "site", meta: { fields: Object.keys(data) } });
  updateTag(SETTINGS_TAG);
  revalidatePath("/crm/settings");
  return { ok: true, message: "Settings saved. Environment variables, where set, still take precedence." };
}

// ───────────────────────────────────────────────────────────── users

const NewUser = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(200),
  role: z.enum(["ADMIN", "MEMBER"]),
});

/** Creates a user with a random temporary password, shown once to the admin to pass on securely. */
export async function createUser(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("users:manage");
  const p = NewUser.safeParse({ name: form.get("name"), email: form.get("email"), role: form.get("role") });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the fields." };
  const temp = tempPassword();
  try {
    const u = await db().user.create({ data: { name: p.data.name, email: p.data.email.toLowerCase(), role: p.data.role, passwordHash: await hashPassword(temp) } });
    await audit({ actorId: me.id, action: "user.create", entityType: "User", entityId: u.id, meta: { role: p.data.role } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { ok: false, error: "A user with that email already exists." };
    throw e;
  }
  revalidatePath("/crm/settings");
  return { ok: true, message: `User created. Temporary password (shown once, share it privately and ask them to change it): ${temp}` };
}

export async function resetUserPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("users:manage");
  const userId = z.string().min(1).max(40).parse(form.get("userId"));
  const temp = tempPassword();
  await db().user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(temp), failedLogins: 0, lockedUntil: null } });
  await revokeUserSessions(userId);
  await audit({ actorId: me.id, action: "user.password_reset", entityType: "User", entityId: userId });
  revalidatePath("/crm/settings");
  return { ok: true, message: `Password reset and sessions signed out. Temporary password (shown once): ${temp}` };
}

export async function setUserActive(form: FormData) {
  const me = await assertUser("users:manage");
  const userId = z.string().min(1).max(40).parse(form.get("userId"));
  const active = form.get("active") === "true";
  if (userId === me.id && !active) throw new Error("You cannot deactivate your own account.");
  if (!active) {
    const target = await db().user.findUniqueOrThrow({ where: { id: userId }, select: { role: true } });
    if (target.role === "ADMIN" && (await db().user.count({ where: { role: "ADMIN", active: true } })) <= 1) throw new Error("Keep at least one active admin.");
  }
  await db().user.update({ where: { id: userId }, data: { active } });
  if (!active) await revokeUserSessions(userId);
  await audit({ actorId: me.id, action: active ? "user.activate" : "user.deactivate", entityType: "User", entityId: userId });
  revalidatePath("/crm/settings");
}

export async function setUserRole(form: FormData) {
  const me = await assertUser("users:manage");
  const userId = z.string().min(1).max(40).parse(form.get("userId"));
  const role = z.enum(["ADMIN", "MEMBER"]).parse(form.get("role"));
  if (userId === me.id && role !== "ADMIN") throw new Error("You cannot remove your own admin role.");
  await db().user.update({ where: { id: userId }, data: { role } });
  await audit({ actorId: me.id, action: "user.role", entityType: "User", entityId: userId, meta: { role } });
  revalidatePath("/crm/settings");
}

/** 16 random characters from an unambiguous alphabet; always passes the password policy. */
function tempPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(16);
  const pw = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return passwordProblem(pw) ? tempPassword() : pw;
}

// ───────────────────────────────────────────────────────────── outbox

export async function runOutboxNow(): Promise<FormState> {
  const me = await assertUser("settings:write");
  const r = await retryDueEmails(50);
  await audit({ actorId: me.id, action: "email.retry_due", entityType: "EmailLog", meta: r });
  revalidatePath("/crm", "layout");
  return { ok: true, message: r.checked ? `Processed ${r.checked} message(s): ${Object.entries(r.results).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(", ")}.` : "Nothing was due." };
}
