import { projectCategories, workTypes } from "@/content/projects";
import type { PortfolioProject } from "@/generated/prisma/client";
import type { FormState } from "@/app/crm/actions/auth";
import { ActionForm, SubmitButton } from "./forms";
import { Field, inputClass } from "./ui";

const DEPTS = [
  { id: "engineering", label: "Digital Engineering" },
  { id: "content", label: "Content Studio" },
  { id: "growth", label: "Growth Lab" },
];

/** Create/edit form for a portfolio project. Server component; submission goes through a Server Action. */
export function ProjectForm({ action, project }: { action: (prev: FormState, form: FormData) => Promise<FormState>; project?: PortfolioProject }) {
  const p = project;
  const lead = p?.departments[0] ?? "content";
  return (
    <ActionForm action={action} className="space-y-8">
      {p && <input type="hidden" name="projectId" value={p.id} />}

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold text-white">Basics</legend>
        <Field label="Title" htmlFor="title">
          <input id="title" name="title" required defaultValue={p?.title} maxLength={160} className={inputClass} />
        </Field>
        <Field label="URL slug" htmlFor="slug" hint="Used in /work/<slug>. Lower-case and hyphens.">
          <input id="slug" name="slug" required defaultValue={p?.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={80} className={inputClass} />
        </Field>
        <Field label="Work type" htmlFor="workType" hint="Concepts and showcases are labelled as such on the site.">
          <select id="workType" name="workType" defaultValue={p?.workType ?? "CLIENT"} className={inputClass}>
            {workTypes.map((w) => (
              <option key={w.id} value={w.id.toUpperCase()}>
                {w.label}: {w.description}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Brand / client name" htmlFor="brand" hint="Only name a client who agreed to be named.">
          <input id="brand" name="brand" defaultValue={p?.brand ?? ""} maxLength={160} className={inputClass} />
        </Field>
        <Field label="Instagram handle" htmlFor="handle">
          <input id="handle" name="handle" defaultValue={p?.handle ?? ""} placeholder="@brand" maxLength={80} className={inputClass} />
        </Field>
        <Field label="Industry" htmlFor="industry">
          <input id="industry" name="industry" defaultValue={p?.industry ?? ""} maxLength={80} className={inputClass} />
        </Field>
        <Field label="Year" htmlFor="year">
          <input id="year" name="year" defaultValue={p?.year ?? ""} inputMode="numeric" maxLength={4} className={inputClass} />
        </Field>
        <Field label="Accent colour" htmlFor="tint" hint="Used for the generated cover until media is added.">
          <input id="tint" name="tint" type="color" defaultValue={p?.tint ?? "#2563eb"} className="h-10 w-20 rounded-control border border-white/12 bg-navy-900" />
        </Field>
      </fieldset>

      <fieldset>
        <legend className="mb-3 text-sm font-semibold text-white">Categories and teams</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs text-cream-100/70">Service categories (filters on /work)</p>
            <div className="space-y-2">
              {projectCategories.map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-sm text-cream-100/85">
                  <input type="checkbox" name="categories" value={c.id} defaultChecked={p?.categories.includes(c.id)} className="accent-electric-500" />
                  {c.label}
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <Field label="Lead team" htmlFor="department">
              <select id="department" name="department" defaultValue={lead} className={inputClass}>
                {DEPTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </Field>
            <div>
              <p className="mb-2 text-xs text-cream-100/70">Also contributed</p>
              {DEPTS.map((d) => (
                <label key={d.id} className="mr-4 inline-flex items-center gap-2 text-sm text-cream-100/85">
                  <input type="checkbox" name="disciplines" value={d.id} defaultChecked={p?.departments.includes(d.id)} className="accent-electric-500" />
                  {d.label}
                </label>
              ))}
            </div>
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-3 text-sm font-semibold text-white">Content</legend>
        <Field label="Summary" htmlFor="summary" hint="One or two factual sentences. No unverified numbers.">
          <textarea id="summary" name="summary" required rows={2} maxLength={400} defaultValue={p?.summary} className={inputClass} />
        </Field>
        <Field label="Scope of work" htmlFor="scope" hint="One service per line, as actually delivered.">
          <textarea id="scope" name="scope" required rows={4} defaultValue={p?.scope.join("\n")} className={inputClass} />
        </Field>
        <Field label="Overview (optional)" htmlFor="overview">
          <textarea id="overview" name="overview" rows={4} maxLength={3000} defaultValue={p?.overview ?? ""} className={inputClass} />
        </Field>
        <Field label="Direction / objective (optional)" htmlFor="approach" hint="One statement per line.">
          <textarea id="approach" name="approach" rows={3} defaultValue={p?.approach ?? ""} className={inputClass} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Instagram link" htmlFor="instagramUrl" hint="A reel or the brand profile.">
            <input id="instagramUrl" name="instagramUrl" type="url" defaultValue={p?.instagramUrl ?? ""} placeholder="https://www.instagram.com/reel/…" className={inputClass} />
          </Field>
          <Field label="Website link" htmlFor="websiteUrl">
            <input id="websiteUrl" name="websiteUrl" type="url" defaultValue={p?.websiteUrl ?? ""} placeholder="https://" className={inputClass} />
          </Field>
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-cream-100/85">
          <input type="checkbox" name="featured" defaultChecked={p?.featured} className="accent-electric-500" />
          Featured (shown first on /work and on the homepage)
        </label>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold text-white">Internal (never shown publicly)</legend>
        <Field label="Source" htmlFor="source" hint="Where this record came from.">
          <input id="source" name="source" defaultValue={p?.source ?? ""} maxLength={200} className={inputClass} />
        </Field>
        <Field label="Still to verify" htmlFor="verificationNote">
          <textarea id="verificationNote" name="verificationNote" rows={2} maxLength={1000} defaultValue={p?.verificationNote ?? ""} className={inputClass} />
        </Field>
      </fieldset>

      <SubmitButton>{p ? "Save project" : "Create project"}</SubmitButton>
    </ActionForm>
  );
}
