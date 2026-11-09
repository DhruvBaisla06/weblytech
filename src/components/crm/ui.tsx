import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { LeadStage, ProposalStatus } from "@/generated/prisma/client";

/**
 * CRM interface primitives. Denser than the marketing site, same tokens:
 * navy surfaces, electric-blue for primary actions, ruled panels, 3/6px radii.
 * Server-safe (no hooks); interactive pieces live in ./forms.tsx.
 */

export const inputClass =
  "w-full rounded-control border border-white/12 bg-navy-900 px-3 py-2 text-sm text-white placeholder:text-cream-100/35 focus:border-electric-400 focus:outline-none disabled:opacity-50";
export const labelClass = "mb-1.5 block text-xs font-medium text-cream-100/70";

export const btn = {
  primary: "inline-flex h-9 items-center justify-center gap-2 rounded-control bg-electric-500 px-4 text-sm font-semibold text-white hover:bg-electric-400 disabled:opacity-50",
  secondary: "inline-flex h-9 items-center justify-center gap-2 rounded-control border border-white/15 px-4 text-sm text-cream-100 hover:border-white/40 hover:text-white disabled:opacity-50",
  ghost: "inline-flex h-8 items-center justify-center gap-1.5 rounded-control px-2.5 text-sm text-cream-100/75 hover:bg-white/5 hover:text-white disabled:opacity-50",
  danger: "inline-flex h-9 items-center justify-center gap-2 rounded-control border border-signal-red/50 px-4 text-sm text-signal-red hover:bg-signal-red/10 disabled:opacity-50",
};

export function PageTitle({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-white">{title}</h1>
        {description && <p className="mt-1 text-sm text-cream-100/60">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, actions, children, className = "", id }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section aria-labelledby={title && id ? id : undefined} className={`rounded-card border border-white/10 bg-navy-900 ${className}`}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3">
          {title && (
            <h2 id={id} className="text-sm font-semibold text-white">
              {title}
            </h2>
          )}
          {actions}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({ label, value, href, tone = "default", hint }: { label: string; value: number | string; href?: string; tone?: "default" | "alert" | "good"; hint?: string }) {
  const color = tone === "alert" ? "text-signal-amber" : tone === "good" ? "text-signal-green" : "text-white";
  const body = (
    <>
      <p className="text-xs text-cream-100/60">{label}</p>
      <p className={`mt-2 font-mono text-3xl tabular-nums ${color}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-cream-100/45">{hint}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="block bg-navy-900 p-5 hover:bg-navy-850">
      {body}
    </Link>
  ) : (
    <div className="bg-navy-900 p-5">{body}</div>
  );
}

export const STAGES: { id: LeadStage; label: string; color: string }[] = [
  { id: "NEW", label: "New", color: "#5b8cf6" },
  { id: "CONTACTED", label: "Contacted", color: "#93b4fb" },
  { id: "QUALIFIED", label: "Qualified", color: "#a78bfa" },
  { id: "PROPOSAL_SENT", label: "Proposal sent", color: "#f5b544" },
  { id: "WON", label: "Won", color: "#34d399" },
  { id: "LOST", label: "Lost", color: "#8b96b3" },
];
export const stageLabel = (s: LeadStage) => STAGES.find((x) => x.id === s)?.label ?? s;

export function StageBadge({ stage }: { stage: LeadStage }) {
  const s = STAGES.find((x) => x.id === stage)!;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-control border border-white/10 px-2 py-0.5 text-xs text-cream-100">
      <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: s.color }} />
      {s.label}
    </span>
  );
}

export const PROPOSAL_STATUSES: { id: ProposalStatus; label: string }[] = [
  { id: "DRAFT", label: "Draft" },
  { id: "SENT", label: "Sent" },
  { id: "ACCEPTED", label: "Accepted" },
  { id: "DECLINED", label: "Declined" },
  { id: "WITHDRAWN", label: "Withdrawn" },
];

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "amber" | "red" | "green" | "blue" }) {
  const tones = {
    neutral: "border-white/10 text-cream-100/80",
    amber: "border-signal-amber/40 text-signal-amber",
    red: "border-signal-red/50 text-signal-red",
    green: "border-signal-green/40 text-signal-green",
    blue: "border-electric-400/40 text-electric-300",
  };
  return <span className={`inline-flex items-center rounded-control border px-2 py-0.5 text-xs ${tones[tone]}`}>{children}</span>;
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-white/15 p-8 text-center">
      <p className="font-medium text-white">{title}</p>
      {children && <div className="mt-2 text-sm text-cream-100/60">{children}</div>}
    </div>
  );
}

export function Field({ label, htmlFor, error, hint, children, className = "" }: { label: string; htmlFor: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-cream-100/45">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs text-signal-red" id={`${htmlFor}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function Select({ options, ...props }: ComponentProps<"select"> & { options: { value: string; label: string }[] }) {
  return (
    <select {...props} className={`${inputClass} ${props.className ?? ""}`}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
export const fmtDate = (d: Date | null | undefined) => (d ? dateFmt.format(d) : "—");
export const fmtDateTime = (d: Date | null | undefined) => (d ? dateTimeFmt.format(d) : "—");
export const fmtMoney = (minor: number | null | undefined, currency = "INR") =>
  minor == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(minor / 100);
/** yyyy-mm-dd in India time, for <input type="date"> values. */
export const toDateInput = (d: Date | null | undefined) => (d ? new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10) : "");
