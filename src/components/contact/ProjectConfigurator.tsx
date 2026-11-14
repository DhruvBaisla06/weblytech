"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { departments, type DepartmentId } from "@/content/departments";
import { businessHours, contactDefaults } from "@/content/site";
import { phoneRole, primaryPhone, telHref } from "@/lib/contact";
import { readAttribution } from "@/lib/attribution";
import { track } from "@/lib/analytics";
import {
  budgets,
  buildSummary,
  businessTypes,
  contactMethods,
  emptyInquiry,
  firstInvalidStep,
  goals,
  serviceOptions,
  STEPS,
  timelines,
  validateInquiry,
  type Inquiry,
  type InquiryErrors,
  type InquiryResponse,
} from "@/lib/inquiry";
import { usePreferences } from "@/lib/preferences";
import { Arrow, Button } from "@/components/ui/button";
import { InquiryUnavailable } from "./InquiryUnavailable";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "delivered"; reference: string }
  | { kind: "demo" }
  | { kind: "error"; message: string; retryable: boolean };

const fieldBase =
  "mt-2 w-full rounded-control border bg-navy-950 px-4 py-3 text-sm text-white placeholder:text-cream-100/30 focus:border-electric-400 focus:outline-none focus:ring-2 focus:ring-electric-400/40";

const headings = [
  "Which services do you need?",
  "What kind of business are you?",
  "What is your primary goal?",
  "What budget have you allocated?",
  "When do you want to start?",
  "What else should we know?",
  "How can we reach you?",
  "Review your project brief",
];

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 text-sm text-red-300">
      {message}
    </p>
  );
}

/** Large single-choice options (radio semantics, keyboard-native). */
function OptionCards({
  name,
  legend,
  options,
  value,
  onChange,
  error,
  columns = 2,
}: {
  name: keyof Inquiry;
  legend: string;
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  error?: string;
  columns?: 2 | 3;
}) {
  return (
    <fieldset data-field={name} aria-describedby={error ? `${name}-error` : undefined}>
      <legend className="sr-only">{legend}</legend>
      <div className={`grid gap-3 sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : ""}`}>
        {options.map((o) => (
          <label
            key={o}
            className={`flex cursor-pointer items-center gap-3 rounded-card border p-4 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-electric-400 ${
              value === o ? "border-electric-400 bg-electric-500/15 text-white" : "border-white/15 text-cream-100/80 hover:border-white/35"
            }`}
          >
            <input type="radio" name={name} value={o} checked={value === o} onChange={() => onChange(o)} className="sr-only" />
            <span aria-hidden className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${value === o ? "border-electric-400" : "border-white/30"}`}>
              {value === o && <span className="h-2 w-2 rounded-full bg-electric-400" />}
            </span>
            {o}
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  );
}

/**
 * Multi-step project configurator → /api/inquiry.
 * Answers live in one state object, so going back and forth never loses
 * anything. Nothing is persisted to storage (personal data stays in memory).
 */
/**
 * Contact details shown if the brief could not be sent. The /contact page passes the same resolved settings as the footer
 * (environment, CRM Settings, defaults); the content defaults are only a fallback if a caller passes nothing.
 */
export type FallbackContact = { email: string | null; phone: string | null; phones?: readonly string[]; hours: string };

/**
 * Decides, before anything is asked, whether the brief can be taken at all. `deliveryAvailable` comes from the server
 * (isInquiryDeliveryAvailable): when this deployment can neither store nor forward a brief, the visitor gets the honest
 * contact notice instead of eight steps whose answers would go nowhere. The form below still handles an "unsent" response
 * as a defensive fallback (for example if configuration changes between page render and submit).
 */
export function ProjectConfigurator({ contact, deliveryAvailable }: { contact?: FallbackContact; deliveryAvailable: boolean }) {
  if (!deliveryAvailable) {
    return (
      <InquiryUnavailable
        email={contact ? contact.email : contactDefaults.email}
        phones={contact?.phones ?? (contact?.phone ? [contact.phone] : contactDefaults.phones)}
        hours={contact?.hours ?? businessHours.label}
      />
    );
  }
  return <ConfiguratorForm contact={contact} />;
}

function ConfiguratorForm({ contact }: { contact?: FallbackContact }) {
  const fallbackEmail = contact ? contact.email : contactDefaults.email;
  const fallbackPhone = contact ? contact.phone : primaryPhone(contactDefaults.phones);
  const fallbackHours = contact?.hours ?? businessHours.label;
  const params = useSearchParams();
  const { reducedMotion } = usePreferences();
  const preset = params.get("service");
  const [data, setData] = useState<Inquiry>(() => ({
    ...emptyInquiry,
    departments: departments.some((d) => d.id === preset) ? [preset as DepartmentId] : [],
  }));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  /** Key of the heading that should take focus as soon as it is mounted; null when no focus move is pending. */
  const pendingFocusKey = useRef<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const startedAt = useRef<number | null>(null);
  /** One id per form session: a retried or double-submitted brief is stored once (server-side idempotency). */
  const submissionId = useRef<string | null>(null);
  const completedTracked = useRef(false);
  const uid = useId();
  const last = STEPS.length - 1;

  useEffect(() => {
    startedAt.current = performance.now();
    submissionId.current = crypto.randomUUID();
  }, []);

  // Focus management. A step change, an error appearing, or a result moves focus to the matching heading (not on first load, and
  // not when an error merely clears). Steps swap through AnimatePresence "wait": the OLD heading stays mounted while it animates
  // out, so focusing "the heading" at once would focus an element that is about to disappear and focus would fall to <body>.
  // Instead the move is pending until a heading carrying the NEW key is mounted (see setHeading), and it is skipped if the
  // visitor has meanwhile moved focus to somewhere else on the page.
  const headingKey = status.kind === "delivered" || status.kind === "demo" ? `outcome:${status.kind}` : `step:${step}`;
  const focusPendingHeading = useCallback(() => {
    const el = headingRef.current;
    const key = pendingFocusKey.current;
    if (!key || !el || !el.isConnected || el.dataset.focusKey !== key) return;
    pendingFocusKey.current = null;
    const active = document.activeElement;
    const scope = el.closest("form");
    if (active && active !== document.body && scope && !scope.contains(active)) return; // focus was moved elsewhere: leave it
    el.focus();
  }, []);
  const setHeading = useCallback(
    (el: HTMLHeadingElement | null) => {
      headingRef.current = el;
      if (el) focusPendingHeading();
    },
    [focusPendingHeading],
  );
  const previous = useRef({ step, kind: status.kind });
  useEffect(() => {
    const was = previous.current;
    previous.current = { step, kind: status.kind };
    const stepChanged = was.step !== step;
    const enteredError = was.kind !== "error" && status.kind === "error";
    const enteredOutcome = was.kind !== status.kind && (status.kind === "delivered" || status.kind === "demo");
    if (!stepChanged && !enteredError && !enteredOutcome) return;
    pendingFocusKey.current = headingKey;
    focusPendingHeading();
  }, [step, status.kind, headingKey, focusPendingHeading]);

  const set = <K extends keyof Inquiry>(key: K, value: Inquiry[K]) => {
    setData((d) => ({ ...d, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
    if (status.kind === "error") setStatus({ kind: "idle" });
  };

  const toggleDept = (id: DepartmentId) => {
    const has = data.departments.includes(id);
    setData((d) => ({
      ...d,
      departments: has ? d.departments.filter((x) => x !== id) : [...d.departments, id],
      services: has ? d.services.filter((s) => !serviceOptions[id].includes(s)) : d.services,
    }));
    setErrors((e) => ({ ...e, departments: undefined }));
  };
  const toggleService = (s: string) => set("services", data.services.includes(s) ? data.services.filter((x) => x !== s) : [...data.services, s]);

  const focusFirstError = (errs: InquiryErrors) => {
    const key = Object.keys(errs).find((k) => errs[k as keyof Inquiry]);
    if (!key) return;
    requestAnimationFrame(() => {
      formRef.current?.querySelector<HTMLElement>(`[data-field="${key}"] input, [data-field="${key}"] textarea, [name="${key}"]`)?.focus();
    });
  };

  const goTo = (n: number) => {
    setStep(n);
    if (n === last && !completedTracked.current) {
      completedTracked.current = true;
      // Non-identifying answers only.
      track("configurator_completed", { departments: data.departments.join(","), business: data.businessType, goal: data.goal });
    }
  };

  const next = () => {
    const errs = Object.fromEntries(Object.entries(validateInquiry(data, step)).filter(([, v]) => v)) as InquiryErrors;
    if (Object.keys(errs).length) {
      setErrors(errs);
      focusFirstError(errs);
      return;
    }
    setErrors({});
    track("configurator_step", { step: step + 1, stepLabel: STEPS[step] });
    goTo(Math.min(step + 1, last));
  };

  const submit = async () => {
    const errs = validateInquiry(data);
    if (Object.keys(errs).length) {
      setErrors(errs);
      setStep(firstInvalidStep(errs));
      return;
    }
    setStatus({ kind: "submitting" });
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          elapsedMs: Math.round(performance.now() - (startedAt.current ?? performance.now())),
          meta: { submissionId: submissionId.current ?? crypto.randomUUID(), ...readAttribution() },
        }),
      });
      let body: InquiryResponse | null = null;
      try {
        body = (await res.json()) as InquiryResponse;
      } catch {
        body = null;
      }
      if (!body || !body.ok) {
        const message = body && !body.ok ? body.error : "Something went wrong on our side. Nothing was sent.";
        if (body && !body.ok && body.errors) {
          setErrors(body.errors);
          setStep(firstInvalidStep(body.errors));
        }
        setStatus({ kind: "error", message, retryable: res.status >= 500 || res.status === 429 || !body });
        track("inquiry_failed", { status: res.status });
        return;
      }
      if (body.delivered) {
        setStatus({ kind: "delivered", reference: body.reference });
        track("inquiry_submitted", { delivered: true, departments: data.departments.join(",") });
      } else {
        setStatus({ kind: "demo" });
        track("inquiry_submitted", { delivered: false });
      }
    } catch {
      setStatus({ kind: "error", message: "We could not reach the server. Check your connection; nothing was sent.", retryable: true });
      track("inquiry_failed", { status: 0 });
    }
  };

  /* ---------------- outcome screens ---------------- */
  if (status.kind === "delivered" || status.kind === "demo") {
    return (
      <div className="rounded-card border border-white/10 bg-navy-850 p-8 sm:p-10" role="status">
        <h2 ref={setHeading} data-focus-key={headingKey} tabIndex={-1} className="heading-headline text-white outline-none">
          {status.kind === "delivered" ? "Thank you. Your brief is with us." : "Your brief is complete, but was not sent."}
        </h2>
        {status.kind === "delivered" ? (
          <>
            <p className="mt-4 text-cream-100/75">
              We will review it and reply to <span className="text-white">{data.email}</span> with next steps.
            </p>
            <p className="mt-6 inline-block rounded-control border border-white/10 bg-navy-950 px-4 py-2 font-mono text-sm text-electric-300">
              Reference {status.reference}
            </p>
          </>
        ) : (
          <p className="mt-4 text-cream-100/75">
            This site is running in demonstration mode: no delivery channel is configured, so your brief was checked but not sent to anyone.
            {" "}
            Please{" "}
            {fallbackEmail && (
              <>
                email{" "}
                <a className="text-electric-300 underline" href={`mailto:${fallbackEmail}`}>
                  {fallbackEmail}
                </a>
              </>
            )}
            {fallbackEmail && fallbackPhone ? " or " : ""}
            {fallbackPhone && (
              <>
                call{" "}
                <a className="text-electric-300 underline" href={telHref(fallbackPhone)}>
                  {fallbackPhone}
                </a>
                {phoneRole(fallbackPhone) ? ` (${phoneRole(fallbackPhone)?.toLowerCase()} number)` : ""}
              </>
            )}{" "}
            instead. We are available {fallbackHours}.
          </p>
        )}
        <div className="mt-8 rounded-card border border-white/10 p-5">
          <p className="eyebrow text-cream-100/50">Your brief</p>
          <p className="mt-2 text-cream-100/85">{buildSummary(data)}</p>
        </div>
        <Link href="/" className="mt-6 inline-block text-sm font-semibold text-electric-300 hover:text-white">
          Back to the studio
        </Link>
      </div>
    );
  }

  const err = (k: keyof Inquiry) => errors[k];
  const describedBy = (k: keyof Inquiry) => (errors[k] ? `${k}-error` : undefined);
  const submitting = status.kind === "submitting";

  return (
    <form
      ref={formRef}
      noValidate
      aria-labelledby={`${uid}-heading`}
      aria-busy={submitting}
      onSubmit={(e) => {
        e.preventDefault();
        if (step < last) next();
        else void submit();
      }}
      className="rounded-card border border-white/10 bg-navy-850 p-6 sm:p-10"
    >
      {/* progress */}
      <div>
        <div className="flex items-center justify-between text-xs">
          <p className="font-mono text-electric-300">
            Step {step + 1} of {STEPS.length}
          </p>
          <p className="text-cream-100/50">{STEPS[step]}</p>
        </div>
        {/* Each step is a 44 px-tall button (touch target) that draws the thin progress bar inside it; the negative margin keeps the old spacing. */}
        <ol className="-mt-1.5 flex gap-1.5" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1" aria-current={i === step ? "step" : undefined}>
              <button
                type="button"
                disabled={i > step || submitting}
                onClick={() => setStep(i)}
                className={`group flex h-11 w-full items-center ${i < step ? "cursor-pointer" : "cursor-default"}`}
                aria-label={`Step ${i + 1}: ${s}${i < step ? " (completed, go back)" : i === step ? " (current)" : ""}`}
              >
                <span aria-hidden className={`block h-1.5 w-full rounded-full transition-colors ${i <= step ? "bg-electric-400" : "bg-white/10"} ${i < step ? "group-hover:bg-electric-300" : ""}`} />
              </button>
            </li>
          ))}
        </ol>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
          transition={{ duration: 0.22 }}
          className="mt-10 space-y-8"
        >
          <h2 id={`${uid}-heading`} ref={setHeading} data-focus-key={headingKey} tabIndex={-1} className="heading-headline text-white outline-none">
            {headings[step]}
          </h2>

          {step === 0 && (
            <>
              <fieldset data-field="departments" aria-describedby={describedBy("departments")}>
                <legend className="text-sm text-cream-100/70">Choose every area that applies. You can pick more than one.</legend>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {departments.map((d) => {
                    const on = data.departments.includes(d.id);
                    return (
                      <label
                        key={d.id}
                        className={`cursor-pointer rounded-card border p-4 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-electric-400 ${
                          on ? "border-electric-400 bg-electric-500/15" : "border-white/15 hover:border-white/35"
                        }`}
                      >
                        <input type="checkbox" checked={on} onChange={() => toggleDept(d.id)} className="sr-only" />
                        <span className="flex items-center justify-between">
                          <span className="font-mono text-xs text-electric-300">{d.index}</span>
                          <span aria-hidden className={`grid h-4 w-4 place-items-center rounded-control border text-[0.6rem] ${on ? "border-electric-400 bg-electric-500 text-white" : "border-white/30"}`}>
                            {on ? "✓" : ""}
                          </span>
                        </span>
                        <span className="mt-1 block font-semibold text-white">{d.name}</span>
                        <span className="mt-1 block text-xs text-cream-100/60">{d.services.join(" · ")}</span>
                      </label>
                    );
                  })}
                </div>
                <FieldError id="departments-error" message={err("departments")} />
              </fieldset>
              {data.departments.length > 0 && (
                <fieldset>
                  <legend className="text-sm font-semibold text-white">Specific services (optional)</legend>
                  <div className="mt-3 space-y-4">
                    {data.departments.map((dId) => (
                      <div key={dId}>
                        <p className="text-xs text-cream-100/50">{departments.find((x) => x.id === dId)?.name}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {serviceOptions[dId].map((s) => {
                            const on = data.services.includes(s);
                            return (
                              <label
                                key={s}
                                className={`cursor-pointer rounded-control border px-3.5 py-2 text-sm transition-colors has-focus-visible:ring-2 has-focus-visible:ring-electric-400 ${
                                  on ? "border-electric-400 bg-electric-500/20 text-white" : "border-white/15 text-cream-100/75 hover:border-white/40"
                                }`}
                              >
                                <input type="checkbox" checked={on} onChange={() => toggleService(s)} className="sr-only" />
                                {on ? "✓ " : ""}
                                {s}
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </fieldset>
              )}
            </>
          )}

          {step === 1 && <OptionCards name="businessType" legend="Business type" options={businessTypes} value={data.businessType} onChange={(v) => set("businessType", v)} error={err("businessType")} columns={3} />}
          {step === 2 && <OptionCards name="goal" legend="Primary goal" options={goals} value={data.goal} onChange={(v) => set("goal", v)} error={err("goal")} />}
          {step === 3 && (
            <>
              <OptionCards name="budget" legend="Budget range" options={budgets} value={data.budget} onChange={(v) => set("budget", v)} error={err("budget")} columns={3} />
              <p className="text-xs text-cream-100/50">A range helps us recommend the right scope. It is not a commitment, and “Not sure yet” is a fine answer.</p>
            </>
          )}
          {step === 4 && <OptionCards name="timeline" legend="Timeline" options={timelines} value={data.timeline} onChange={(v) => set("timeline", v)} error={err("timeline")} />}

          {step === 5 && (
            <>
              <div data-field="description">
                <label htmlFor={`${uid}-desc`} className="text-sm font-semibold text-white">
                  Project details
                </label>
                <textarea
                  id={`${uid}-desc`}
                  name="description"
                  rows={6}
                  value={data.description}
                  onChange={(e) => set("description", e.target.value)}
                  aria-invalid={!!err("description")}
                  aria-describedby={describedBy("description") ?? `${uid}-desc-hint`}
                  placeholder="What are you building or promoting, who is it for, and what would make this project a success?"
                  className={`${fieldBase} ${err("description") ? "border-red-400" : "border-white/15"}`}
                />
                <p id={`${uid}-desc-hint`} className="mt-1 text-xs text-cream-100/40">
                  {data.description.trim().length} characters · minimum 20 · please do not include passwords or payment details
                </p>
                <FieldError id="description-error" message={err("description")} />
              </div>
              <div data-field="existingUrl">
                <label htmlFor={`${uid}-url`} className="text-sm font-semibold text-white">
                  Current website or app (optional)
                </label>
                <input
                  id={`${uid}-url`}
                  name="existingUrl"
                  type="url"
                  inputMode="url"
                  autoComplete="url"
                  placeholder="yourbusiness.com"
                  value={data.existingUrl}
                  onChange={(e) => set("existingUrl", e.target.value)}
                  aria-invalid={!!err("existingUrl")}
                  aria-describedby={describedBy("existingUrl")}
                  className={`${fieldBase} ${err("existingUrl") ? "border-red-400" : "border-white/15"}`}
                />
                <FieldError id="existingUrl-error" message={err("existingUrl")} />
              </div>
            </>
          )}

          {step === 6 && (
            <>
              <div className="grid gap-6 sm:grid-cols-2">
                {(
                  [
                    ["name", "Full name", "text", "name"],
                    ["email", "Email", "email", "email"],
                    ["company", "Business name (optional)", "text", "organization"],
                    ["phone", "Phone (optional)", "tel", "tel"],
                  ] as const
                ).map(([key, label, type, autoComplete]) => (
                  <div key={key} data-field={key}>
                    <label htmlFor={`${uid}-${key}`} className="text-sm font-semibold text-white">
                      {label}
                    </label>
                    <input
                      id={`${uid}-${key}`}
                      name={key}
                      type={type}
                      autoComplete={autoComplete}
                      value={data[key]}
                      onChange={(e) => set(key, e.target.value)}
                      aria-invalid={!!err(key)}
                      aria-describedby={describedBy(key)}
                      aria-required={key === "name" || key === "email"}
                      className={`${fieldBase} ${err(key) ? "border-red-400" : "border-white/15"}`}
                    />
                    <FieldError id={`${key}-error`} message={err(key)} />
                  </div>
                ))}
              </div>
              <fieldset data-field="contactMethod">
                <legend className="text-sm font-semibold text-white">Preferred contact method</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {contactMethods.map((m) => (
                    <label
                      key={m}
                      className={`cursor-pointer rounded-control border px-4 py-2 text-sm has-focus-visible:ring-2 has-focus-visible:ring-electric-400 ${
                        data.contactMethod === m ? "border-electric-400 bg-electric-500/20 text-white" : "border-white/15 text-cream-100/75"
                      }`}
                    >
                      <input type="radio" name="contactMethod" value={m} checked={data.contactMethod === m} onChange={() => set("contactMethod", m)} className="sr-only" />
                      {m}
                    </label>
                  ))}
                </div>
              </fieldset>
              {/* honeypot: invisible to people and assistive tech; named so browsers never autofill it */}
              <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
                <label>
                  Leave this field empty
                  <input tabIndex={-1} autoComplete="off" name="contact_notes_hp" value={data.hp} onChange={(e) => set("hp", e.target.value)} />
                </label>
              </div>
              <div data-field="consent">
                <label className="flex items-start gap-3 text-sm text-cream-100/80">
                  <input
                    type="checkbox"
                    name="consent"
                    checked={data.consent}
                    onChange={(e) => set("consent", e.target.checked)}
                    aria-invalid={!!err("consent")}
                    aria-describedby={describedBy("consent") ?? `${uid}-privacy`}
                    className="mt-0.5 h-4 w-4 accent-electric-500"
                  />
                  <span>I agree that Webly Tech may contact me about this inquiry and store these details for that purpose.</span>
                </label>
                <FieldError id="consent-error" message={err("consent")} />
                <p id={`${uid}-privacy`} className="mt-3 text-xs leading-relaxed text-cream-100/50">
                  We use these details only to respond to this inquiry. They are not stored in your browser, not added to marketing lists and not
                  sold. See our{" "}
                  <Link href="/privacy" className="text-electric-300 underline-offset-4 hover:underline">
                    privacy notice
                  </Link>
                  .
                </p>
              </div>
            </>
          )}

          {step === 7 && (
            <>
              <div className="rounded-card border border-electric-400/30 bg-electric-500/10 p-5">
                <p className="eyebrow text-electric-300">Project summary</p>
                <p className="mt-2 text-lg leading-relaxed text-white">{buildSummary(data)}</p>
              </div>
              <dl className="divide-y divide-white/10 rounded-card border border-white/10">
                {(
                  [
                    ["Services", [data.departments.map((d) => departments.find((x) => x.id === d)?.name).join(", "), data.services.join(", ")].filter(Boolean).join(" · "), 0],
                    ["Business", data.businessType, 1],
                    ["Goal", data.goal, 2],
                    ["Budget", data.budget, 3],
                    ["Timeline", data.timeline, 4],
                    ["Details", data.description, 5],
                    ["Current site", data.existingUrl || "Not provided", 5],
                    ["Contact", [data.name, data.email, data.phone, data.company].filter(Boolean).join(" · "), 6],
                    ["Contact by", data.contactMethod, 6],
                  ] as const
                ).map(([label, value, s]) => (
                  <div key={label} className="grid gap-1 p-4 sm:grid-cols-[130px_1fr_auto] sm:items-start sm:gap-4">
                    <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-cream-100/50">{label}</dt>
                    <dd className="whitespace-pre-wrap wrap-break-word text-sm text-white">{value}</dd>
                    <button type="button" onClick={() => setStep(s)} disabled={submitting} className="justify-self-start text-xs font-semibold text-electric-300 hover:text-white">
                      Edit<span className="sr-only"> {label}</span>
                    </button>
                  </div>
                ))}
              </dl>
              <p className="text-xs text-cream-100/50">
                Sending this brief shares it with the Webly Tech team only. See our{" "}
                <Link href="/privacy" className="text-electric-300 underline-offset-4 hover:underline">
                  privacy notice
                </Link>
                .
              </p>
            </>
          )}
        </motion.div>
      </AnimatePresence>

      {status.kind === "error" && (
        <div role="alert" className="mt-8 rounded-card border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-100">
          <p className="font-semibold">Your brief was not sent.</p>
          <p className="mt-1 text-red-100/85">{status.message}</p>
          {status.retryable && step === last && (
            <button type="button" onClick={() => void submit()} className="mt-3 font-semibold text-white underline underline-offset-4">
              Try again
            </button>
          )}
        </div>
      )}

      {/* flex-wrap: "Back" plus "Send project brief" (a long nowrap label) is wider than the form on narrow phones; wrapping avoids horizontal page overflow. */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        {step > 0 ? (
          <Button variant="ghost" onClick={() => setStep((s) => s - 1)} disabled={submitting}>
            ← Back
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" disabled={submitting} aria-live="polite" className="ml-auto">
          {step < last ? (
            <>
              Continue <Arrow />
            </>
          ) : submitting ? (
            <>
              <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Sending…
            </>
          ) : (
            "Send project brief"
          )}
        </Button>
      </div>
    </form>
  );
}
