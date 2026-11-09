"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { audit } from "@/lib/server/audit";
import { assertUser } from "@/lib/server/auth/dal";
import { DUMMY_HASH, hashPassword, passwordProblem, verifyPassword } from "@/lib/server/auth/password";
import { createSession, destroySession, revokeUserSessions } from "@/lib/server/auth/session";
import { db, isDatabaseConfigured } from "@/lib/server/db";
import { rateLimit } from "@/lib/server/rate-limit";

export type FormState = { ok: boolean; error?: string; message?: string; fieldErrors?: Record<string, string> } | null;

const LOCK_AFTER = 5;
const LOCK_MINUTES = 15;
const GENERIC = "Email or password is incorrect.";

const LoginSchema = z.object({ email: z.email().max(200), password: z.string().min(1).max(200) });

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  if (!isDatabaseConfigured()) return { ok: false, error: "The CRM database is not configured yet. See docs/ENVIRONMENT_SETUP.md." };
  const parsed = LoginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { ok: false, error: GENERIC };
  const email = parsed.data.email.trim().toLowerCase();

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const ipCheck = rateLimit(`login-ip:${ip}`, 20, 15 * 60_000);
  const emailCheck = rateLimit(`login-email:${email}`, 10, 15 * 60_000);
  if (!ipCheck.allowed || !emailCheck.allowed) return { ok: false, error: "Too many sign-in attempts. Please wait a few minutes and try again." };

  const user = await db().user.findUnique({ where: { email } });
  // Always run one hash so response time does not reveal whether the account exists.
  const valid = await verifyPassword(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !user.active) return { ok: false, error: GENERIC };
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    // Only someone who knows the password learns the account is locked; everyone else sees the generic message.
    return { ok: false, error: valid ? "This account is temporarily locked after several failed attempts. Try again in 15 minutes." : GENERIC };
  }
  if (!valid) {
    const failed = user.failedLogins + 1;
    await db().user.update({
      where: { id: user.id },
      data: { failedLogins: failed, lockedUntil: failed >= LOCK_AFTER ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null },
    });
    if (failed >= LOCK_AFTER) await audit({ actorId: null, action: "auth.locked", entityType: "User", entityId: user.id });
    return { ok: false, error: GENERIC };
  }

  await db().user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  await createSession(user.id);
  await audit({ actorId: user.id, action: "auth.login", entityType: "User", entityId: user.id });
  redirect("/crm");
}

export async function logout() {
  if (isDatabaseConfigured()) {
    const user = await assertUser().catch(() => null);
    await destroySession();
    if (user) await audit({ actorId: user.id, action: "auth.logout", entityType: "User", entityId: user.id });
  }
  redirect("/crm/login");
}

const ChangePassword = z.object({ current: z.string().min(1).max(200), next: z.string().max(200), confirm: z.string().max(200) });

export async function changePassword(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser();
  const p = ChangePassword.safeParse({ current: form.get("current"), next: form.get("next"), confirm: form.get("confirm") });
  if (!p.success) return { ok: false, error: "Please fill in every field." };
  if (p.data.next !== p.data.confirm) return { ok: false, fieldErrors: { confirm: "The new passwords do not match." } };
  const problem = passwordProblem(p.data.next, me.email);
  if (problem) return { ok: false, fieldErrors: { next: problem } };
  const user = await db().user.findUniqueOrThrow({ where: { id: me.id } });
  if (!(await verifyPassword(p.data.current, user.passwordHash))) return { ok: false, fieldErrors: { current: "Your current password is incorrect." } };
  await db().user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(p.data.next) } });
  // Sign out every other device.
  await revokeUserSessions(me.id, true);
  await audit({ actorId: me.id, action: "auth.password_changed", entityType: "User", entityId: me.id });
  return { ok: true, message: "Password updated. Other devices were signed out." };
}
