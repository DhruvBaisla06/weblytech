import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addMedia, addResult, deleteMedia, deleteProject, deleteResult, setMediaApproved, setPublished, updateProject } from "@/app/crm/actions/portfolio";
import { ActionForm, ConfirmSubmit, SubmitButton } from "@/components/crm/forms";
import { MediaUploader } from "@/components/crm/MediaUploader";
import { ProjectForm } from "@/components/crm/ProjectForm";
import { Empty, Field, PageTitle, Panel, Pill, btn, inputClass } from "@/components/crm/ui";
import { can, requireUser } from "@/lib/server/auth/dal";
import { db } from "@/lib/server/db";
import { storageConfigured } from "@/lib/server/storage";

export const metadata: Metadata = { title: "Edit project" };

export default async function EditProjectPage(props: PageProps<"/crm/portfolio/[id]">) {
  const user = await requireUser("portfolio:write");
  const { id } = await props.params;
  if (!/^[a-z0-9]{10,40}$/i.test(id)) notFound();
  const project = await db().portfolioProject.findUnique({ where: { id }, include: { media: { orderBy: { sortOrder: "asc" } }, results: { orderBy: { sortOrder: "asc" } } } });
  if (!project) notFound();
  const publisher = can(user, "portfolio:publish");

  return (
    <div className="max-w-5xl space-y-6">
      <nav aria-label="Breadcrumb" className="text-sm text-cream-100/60">
        <Link href="/crm/portfolio" className="hover:text-white">
          Portfolio
        </Link>{" "}
        / {project.title}
      </nav>
      <PageTitle
        title={project.title}
        description={
          <>
            {project.published ? <Pill tone="green">Published</Pill> : <Pill>Draft</Pill>} {project.source && <span className="ml-2">Source: {project.source}</span>}
          </>
        }
        actions={
          <>
            <a href={`/work/${project.slug}`} target="_blank" rel="noopener" className={btn.secondary}>
              View on site ↗
            </a>
            {publisher && (
              <form action={setPublished}>
                <input type="hidden" name="projectId" value={project.id} />
                <input type="hidden" name="published" value={String(!project.published)} />
                <button type="submit" className={project.published ? btn.secondary : btn.primary}>
                  {project.published ? "Unpublish" : "Publish"}
                </button>
              </form>
            )}
          </>
        }
      />

      {project.verificationNote && (
        <p className="rounded-card border border-signal-amber/40 bg-signal-amber/10 p-4 text-sm text-cream-100/85">
          <strong className="text-signal-amber">To verify:</strong> {project.verificationNote}
        </p>
      )}

      <Panel title="Details" id="details-title">
        <ProjectForm action={updateProject} project={project} />
      </Panel>

      <Panel title="Media" id="media-title">
        <p className="mb-4 text-sm text-cream-100/65">Only media marked approved appears on the site. Approve a file only when the brand has signed it off.</p>
        {project.media.length ? (
          <ul className="mb-6 divide-y divide-white/10">
            {project.media.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-white">
                    {m.kind === "VIDEO" ? "Video" : "Image"}: {m.alt}
                  </p>
                  <p className="break-all text-xs text-cream-100/50">{m.url}</p>
                </div>
                {m.approved ? <Pill tone="green">Approved</Pill> : <Pill tone="amber">Not approved</Pill>}
                <form action={setMediaApproved}>
                  <input type="hidden" name="mediaId" value={m.id} />
                  <input type="hidden" name="approved" value={String(!m.approved)} />
                  <button type="submit" className={btn.ghost}>
                    {m.approved ? "Withdraw approval" : "Approve"}
                  </button>
                </form>
                <form action={deleteMedia}>
                  <input type="hidden" name="mediaId" value={m.id} />
                  <ConfirmSubmit variant="ghost" message="Remove this media item from the project?">
                    Remove
                  </ConfirmSubmit>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mb-6">
            <Empty title="No media yet">The site shows a typographic cover and the Instagram link until media is added.</Empty>
          </div>
        )}

        <ActionForm action={addMedia} resetOnSuccess className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
          <input type="hidden" name="projectId" value={project.id} />
          <input type="hidden" name="storageKey" />
          <div className="sm:col-span-2">
            <MediaUploader projectId={project.id} enabled={storageConfigured()} />
          </div>
          <Field label="File URL or /public path" htmlFor="m-url">
            <input id="m-url" name="url" required placeholder="/work/brand/hero.webp" className={inputClass} />
          </Field>
          <Field label="Type" htmlFor="m-kind">
            <select id="m-kind" name="kind" defaultValue="IMAGE" className={inputClass}>
              <option value="IMAGE">Image</option>
              <option value="VIDEO">Video</option>
            </select>
          </Field>
          <Field label="Description (alt text)" htmlFor="m-alt">
            <input id="m-alt" name="alt" required maxLength={300} className={inputClass} />
          </Field>
          <Field label="Caption (optional)" htmlFor="m-caption">
            <input id="m-caption" name="caption" maxLength={300} className={inputClass} />
          </Field>
          <Field label="Poster image for video (optional)" htmlFor="m-poster">
            <input id="m-poster" name="posterUrl" className={inputClass} />
          </Field>
          <label className="flex items-center gap-2 self-end text-sm text-cream-100/85">
            <input type="checkbox" name="approved" className="accent-electric-500" /> Approved by the brand for publication
          </label>
          <div className="sm:col-span-2">
            <SubmitButton>Add media</SubmitButton>
          </div>
        </ActionForm>
      </Panel>

      <Panel title="Verified results" id="results-title">
        <p className="mb-4 text-sm text-cream-100/65">Add a result only when it is verified (e.g. the client&apos;s ads or analytics export) and the client agreed to publish it.</p>
        {project.results.length ? (
          <ul className="mb-6 divide-y divide-white/10">
            {project.results.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm text-white">
                    {r.value} {r.metric}
                  </p>
                  <p className="text-xs text-cream-100/55">
                    {r.period} · verified by {r.verifiedBy}
                  </p>
                </div>
                {publisher && (
                  <form action={deleteResult}>
                    <input type="hidden" name="resultId" value={r.id} />
                    <ConfirmSubmit variant="ghost" message="Remove this result?">
                      Remove
                    </ConfirmSubmit>
                  </form>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mb-6">
            <Empty title="No results listed" />
          </div>
        )}
        {publisher ? (
          <ActionForm action={addResult} resetOnSuccess className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
            <input type="hidden" name="projectId" value={project.id} />
            <Field label="Metric" htmlFor="r-metric">
              <input id="r-metric" name="metric" required placeholder="Qualified leads" className={inputClass} />
            </Field>
            <Field label="Value" htmlFor="r-value">
              <input id="r-value" name="value" required placeholder="e.g. 120" className={inputClass} />
            </Field>
            <Field label="What it means" htmlFor="r-context" className="sm:col-span-2">
              <input id="r-context" name="context" required className={inputClass} />
            </Field>
            <Field label="Verified by" htmlFor="r-verified">
              <input id="r-verified" name="verifiedBy" required placeholder="Client's Meta Ads Manager export" className={inputClass} />
            </Field>
            <Field label="Period" htmlFor="r-period">
              <input id="r-period" name="period" required placeholder="Jan–Mar 2026" className={inputClass} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-cream-100/85 sm:col-span-2">
              <input type="checkbox" name="confirmVerified" required className="accent-electric-500" /> I confirm this is verified and the client agreed to publish it.
            </label>
            <div className="sm:col-span-2">
              <SubmitButton>Add result</SubmitButton>
            </div>
          </ActionForm>
        ) : (
          <p className="text-xs text-cream-100/50">Only admins can add results.</p>
        )}
      </Panel>

      {publisher && (
        <form action={deleteProject} className="rounded-card border border-signal-red/30 p-5">
          <input type="hidden" name="projectId" value={project.id} />
          <p className="text-sm text-cream-100/75">Delete this project and its media records. Files in storage are not deleted.</p>
          <ConfirmSubmit className="mt-3" message={`Delete “${project.title}” permanently?`}>
            Delete project
          </ConfirmSubmit>
        </form>
      )}
    </div>
  );
}
