import type { Metadata } from "next";
import { changePassword } from "@/app/crm/actions/auth";
import { createUser, resetUserPassword, runOutboxNow, saveSettings, setUserActive, setUserRole } from "@/app/crm/actions/settings";
import { ActionForm, AutoSubmitSelect, ConfirmSubmit, SubmitButton } from "@/components/crm/forms";
import { Field, PageTitle, Panel, Pill, fmtDateTime, inputClass } from "@/components/crm/ui";
import { can, requireUser } from "@/lib/server/auth/dal";
import { PASSWORD_MIN_LENGTH } from "@/lib/server/auth/password";
import { db } from "@/lib/server/db";
import { configurationIssues } from "@/lib/server/delivery";
import { emailConfigured, webhookConfigured } from "@/lib/server/email/provider";
import { getSettings } from "@/lib/server/settings";
import { storageConfigured } from "@/lib/server/storage";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const admin = can(user, "settings:write");
  const settings = admin ? await getSettings() : null;
  const row = admin ? await db().siteSettings.findUnique({ where: { id: "site" } }) : null;
  const users = can(user, "users:manage") ? await db().user.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }], select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, lockedUntil: true } }) : [];
  const audits = can(user, "audit:read") ? await db().auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { actor: { select: { name: true } } } }) : [];
  const outbox = admin ? await db().emailLog.groupBy({ by: ["status"], _count: { _all: true } }) : [];

  const integrations: { name: string; ok: boolean; detail: string }[] = [
    { name: "Database", ok: true, detail: "Connected (DATABASE_URL)." },
    { name: "Email (Resend)", ok: emailConfigured(), detail: emailConfigured() ? "RESEND_API_KEY and INQUIRY_EMAIL_FROM are set. This does not prove the key or sender domain work: each lead's Notifications shows whether Resend accepted its messages." : "Not configured: set RESEND_API_KEY and INQUIRY_EMAIL_FROM. Leads are still saved." },
    { name: "Notification inbox", ok: !!settings?.notificationEmails.length, detail: settings?.notificationEmails.length ? `Sends to ${settings.notificationEmails.join(", ")}${process.env.INQUIRY_EMAIL_TO ? " (from INQUIRY_EMAIL_TO)" : ""}.` : "No inbox: add one below or set INQUIRY_EMAIL_TO." },
    { name: "CRM webhook", ok: webhookConfigured(), detail: webhookConfigured() ? "INQUIRY_WEBHOOK_URL is set (optional)." : "Optional, not configured." },
    { name: "Object storage (media uploads)", ok: storageConfigured(), detail: storageConfigured() ? "STORAGE_* variables are set." : "Not configured: media can be added as /public paths only." },
    { name: "Scheduled retries", ok: !!process.env.CRON_SECRET, detail: process.env.CRON_SECRET ? "CRON_SECRET is set; /api/cron/outbox retries failed messages." : "Set CRON_SECRET and schedule /api/cron/outbox, or use “Retry due messages” below." },
  ];

  return (
    <div className="max-w-5xl space-y-6">
      <PageTitle title="Settings" description={admin ? "Account, contact details, integrations, users and audit history." : "Your account."} />

      <Panel title="Your account" id="account-title">
        <p className="mb-4 text-sm text-cream-100/70">
          {user.name} · {user.email} · {user.role === "ADMIN" ? "Admin" : "Member"}
        </p>
        <ActionForm action={changePassword} resetOnSuccess className="grid gap-4 sm:grid-cols-3">
          <Field label="Current password" htmlFor="current">
            <input id="current" name="current" type="password" autoComplete="current-password" required className={inputClass} />
          </Field>
          <Field label="New password" htmlFor="next" hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}>
            <input id="next" name="next" type="password" autoComplete="new-password" required minLength={PASSWORD_MIN_LENGTH} className={inputClass} />
          </Field>
          <Field label="Confirm new password" htmlFor="confirm">
            <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className={inputClass} />
          </Field>
          <div className="sm:col-span-3">
            <SubmitButton>Change password</SubmitButton>
          </div>
        </ActionForm>
      </Panel>

      {admin && settings && (
        <>
          <Panel title="Integrations" id="integrations-title">
            {configurationIssues().length > 0 && (
              <div role="alert" className="mb-4 rounded-card border border-signal-amber/40 bg-signal-amber/10 p-4 text-sm text-cream-100/85">
                <p className="font-medium text-signal-amber">Configuration problems (variable names only)</p>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {configurationIssues().map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            )}
            <ul className="divide-y divide-white/10">
              {integrations.map((i) => (
                <li key={i.name} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm text-white">{i.name}</p>
                    <p className="text-xs text-cream-100/60">{i.detail}</p>
                  </div>
                  {i.ok ? <Pill tone="green">Ready</Pill> : <Pill tone="amber">Action needed</Pill>}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4 text-sm text-cream-100/70">
              <span>Outbox:</span>
              {outbox.length ? outbox.map((o) => <Pill key={o.status}>{`${o.status.toLowerCase().replace("_", " ")}: ${o._count._all}`}</Pill>) : <span>empty</span>}
              <ActionForm action={runOutboxNow}>
                <SubmitButton variant="secondary" pendingLabel="Sending…">
                  Retry due messages
                </SubmitButton>
              </ActionForm>
            </div>
          </Panel>

          <Panel title="Contact and notifications" id="contact-title">
            <p className="mb-4 text-sm text-cream-100/65">
              Shown in the site footer, the privacy notice and confirmation emails. Defaults come from the company portfolio PDF. Environment variables (NEXT_PUBLIC_CONTACT_EMAIL,
              NEXT_PUBLIC_CONTACT_PHONES, INQUIRY_EMAIL_TO) override these.
            </p>
            <ActionForm action={saveSettings} className="grid gap-4 sm:grid-cols-2">
              <Field label="Public contact email" htmlFor="s-email">
                <input id="s-email" name="contactEmail" type="email" defaultValue={row?.contactEmail ?? settings.contactEmail ?? ""} className={inputClass} />
              </Field>
              <Field label="Phone numbers" htmlFor="s-phones" hint="Comma separated.">
                <input id="s-phones" name="phones" defaultValue={(row?.phones.length ? row.phones : settings.phones).join(", ")} className={inputClass} />
              </Field>
              <Field label="Website" htmlFor="s-web">
                <input id="s-web" name="websiteUrl" type="url" defaultValue={row?.websiteUrl ?? settings.websiteUrl ?? ""} className={inputClass} />
              </Field>
              <Field label="Instagram profile" htmlFor="s-ig">
                <input id="s-ig" name="instagramUrl" type="url" defaultValue={row?.instagramUrl ?? ""} placeholder="https://www.instagram.com/…" className={inputClass} />
              </Field>
              <Field label="Business address (optional)" htmlFor="s-addr" className="sm:col-span-2">
                <input id="s-addr" name="address" defaultValue={row?.address ?? ""} className={inputClass} />
              </Field>
              <Field label="Send new-inquiry notifications to" htmlFor="s-notify" hint="Comma separated. Must be monitored inboxes." className="sm:col-span-2">
                <input id="s-notify" name="notificationEmails" defaultValue={row?.notificationEmails.join(", ") ?? ""} className={inputClass} />
              </Field>
              <label className="flex items-center gap-2 text-sm text-cream-100/85 sm:col-span-2">
                <input type="checkbox" name="sendProspectConfirmation" defaultChecked={row?.sendProspectConfirmation ?? true} className="accent-electric-500" />
                Send a one-off confirmation email to each person who submits the project form
              </label>
              <div className="sm:col-span-2">
                <SubmitButton>Save settings</SubmitButton>
              </div>
            </ActionForm>
          </Panel>
        </>
      )}

      {can(user, "users:manage") && (
        <Panel title="Users" id="users-title">
          <ul className="mb-6 divide-y divide-white/10">
            {users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-white">
                    {u.name} {!u.active && <Pill>Deactivated</Pill>} {u.lockedUntil && u.lockedUntil > new Date() && <Pill tone="amber">Locked</Pill>}
                  </p>
                  <p className="text-xs text-cream-100/55">
                    {u.email} · last sign-in {fmtDateTime(u.lastLoginAt)}
                  </p>
                </div>
                <form action={setUserRole}>
                  <input type="hidden" name="userId" value={u.id} />
                  <AutoSubmitSelect name="role" label={`Role of ${u.name}`} defaultValue={u.role} options={[{ value: "MEMBER", label: "Member" }, { value: "ADMIN", label: "Admin" }]} />
                </form>
                {u.id !== user.id && (
                  <>
                    <ActionForm action={resetUserPassword}>
                      <input type="hidden" name="userId" value={u.id} />
                      <ConfirmSubmit variant="ghost" message={`Reset ${u.name}'s password and sign them out everywhere?`}>
                        Reset password
                      </ConfirmSubmit>
                    </ActionForm>
                    <form action={setUserActive}>
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="active" value={String(!u.active)} />
                      <ConfirmSubmit variant="ghost" message={u.active ? `Deactivate ${u.name}? They are signed out immediately.` : `Reactivate ${u.name}?`}>
                        {u.active ? "Deactivate" : "Reactivate"}
                      </ConfirmSubmit>
                    </form>
                  </>
                )}
              </li>
            ))}
          </ul>
          <ActionForm action={createUser} resetOnSuccess className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-[1fr_1fr_auto_auto]">
            <Field label="Name" htmlFor="u-name">
              <input id="u-name" name="name" required className={inputClass} />
            </Field>
            <Field label="Email" htmlFor="u-email">
              <input id="u-email" name="email" type="email" required className={inputClass} />
            </Field>
            <Field label="Role" htmlFor="u-role">
              <select id="u-role" name="role" defaultValue="MEMBER" className={inputClass}>
                <option value="MEMBER">Member</option>
                <option value="ADMIN">Admin</option>
              </select>
            </Field>
            <div className="flex items-end">
              <SubmitButton>Add user</SubmitButton>
            </div>
          </ActionForm>
        </Panel>
      )}

      {can(user, "audit:read") && (
        <Panel title="Audit log (latest 50)" id="audit-title">
          <ol className="space-y-2 text-sm">
            {audits.map((a) => (
              <li key={a.id} className="grid gap-1 sm:grid-cols-[150px_160px_1fr]">
                <span className="text-xs text-cream-100/50">{fmtDateTime(a.createdAt)}</span>
                <span className="text-cream-100/80">{a.actor?.name ?? "System"}</span>
                <span className="break-all font-mono text-xs text-cream-100/70">
                  {a.action} {a.entityType}
                  {a.entityId ? `:${a.entityId}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </div>
  );
}
