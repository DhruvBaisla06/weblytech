"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { projectCategories } from "@/content/projects";
import { Prisma } from "@/generated/prisma/client";
import { audit } from "@/lib/server/audit";
import { assertUser } from "@/lib/server/auth/dal";
import { db } from "@/lib/server/db";
import { PORTFOLIO_TAG } from "@/lib/server/portfolio";
import { importPortfolioSeed } from "@/lib/server/portfolio-import";
import { createUpload, isAllowedMediaUrl, storageConfigured } from "@/lib/server/storage";
import type { FormState } from "./auth";

const CATS = projectCategories.map((c) => c.id) as [string, ...string[]];
const DEPTS = ["engineering", "content", "growth"] as const;
const id = z.string().min(1).max(40);
const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
const optUrl = (re?: RegExp, msg?: string) =>
  z
    .string()
    .trim()
    .max(500)
    .optional()
    .refine((v) => !v || (/^https:\/\//.test(v) && (!re || re.test(v))), msg ?? "Use a full https:// address.");

/** Publishes changes to the public site immediately (read-your-own-writes). */
function publishChanges(projectId?: string) {
  updateTag(PORTFOLIO_TAG);
  revalidatePath("/crm/portfolio");
  if (projectId) revalidatePath(`/crm/portfolio/${projectId}`);
}

const ProjectSchema = z.object({
  title: z.string().trim().min(2, "Add a title.").max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lower-case letters, numbers and single hyphens.")
    .max(80),
  brand: z.string().trim().max(160).optional(),
  handle: z.string().trim().max(80).optional(),
  industry: z.string().trim().max(80).optional(),
  workType: z.enum(["CLIENT", "CONCEPT", "CAPABILITY"]),
  categories: z.array(z.enum(CATS)).min(1, "Choose at least one category."),
  department: z.enum(DEPTS),
  disciplines: z.array(z.enum(DEPTS)),
  summary: z.string().trim().min(10, "Write a one or two sentence summary.").max(400),
  scope: z.array(z.string().max(120)).min(1, "List at least one service delivered.").max(20),
  overview: z.string().trim().max(3000).optional(),
  approach: z.array(z.string().max(300)).max(10),
  websiteUrl: optUrl(),
  instagramUrl: optUrl(/^https:\/\/(www\.)?instagram\.com\//, "Use an https://www.instagram.com/… link."),
  year: z
    .string()
    .trim()
    .regex(/^(19|20)\d{2}$/, "Use a four-digit year.")
    .optional(),
  tint: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour like #2563eb."),
  featured: z.boolean(),
  source: z.string().trim().max(200).optional(),
  verificationNote: z.string().trim().max(1000).optional(),
});

function readProject(form: FormData) {
  const opt = (k: string) => (String(form.get(k) ?? "").trim() ? String(form.get(k)).trim() : undefined);
  const department = String(form.get("department") ?? "");
  return ProjectSchema.safeParse({
    title: form.get("title"),
    slug: form.get("slug"),
    brand: opt("brand"),
    handle: opt("handle"),
    industry: opt("industry"),
    workType: form.get("workType"),
    categories: form.getAll("categories"),
    department,
    disciplines: [...new Set([department, ...form.getAll("disciplines").map(String)])],
    summary: form.get("summary"),
    scope: lines(form.get("scope")),
    overview: opt("overview"),
    approach: lines(form.get("approach")),
    websiteUrl: opt("websiteUrl"),
    // Strip tracking parameters from Instagram links.
    instagramUrl: opt("instagramUrl")?.replace(/\?.*$/, ""),
    year: opt("year"),
    tint: form.get("tint") || "#2563eb",
    featured: form.get("featured") === "on",
    source: opt("source"),
    verificationNote: opt("verificationNote"),
  });
}

function toData(d: z.infer<typeof ProjectSchema>) {
  return {
    title: d.title,
    slug: d.slug,
    brand: d.brand ?? null,
    handle: d.handle ?? null,
    industry: d.industry ?? null,
    workType: d.workType,
    categories: d.categories,
    departments: d.disciplines,
    summary: d.summary,
    scope: d.scope,
    overview: d.overview ?? null,
    approach: d.approach.join("\n") || null,
    websiteUrl: d.websiteUrl ?? null,
    instagramUrl: d.instagramUrl ?? null,
    year: d.year ?? null,
    tint: d.tint,
    featured: d.featured,
    source: d.source ?? null,
    verificationNote: d.verificationNote ?? null,
  };
}

export async function createProject(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("portfolio:write");
  const p = readProject(form);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the form." };
  let projectId: string;
  try {
    const max = await db().portfolioProject.aggregate({ _max: { sortOrder: true } });
    const row = await db().portfolioProject.create({ data: { ...toData(p.data), published: false, sortOrder: (max._max.sortOrder ?? 0) + 10 } });
    projectId = row.id;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { ok: false, error: "That slug is already used by another project." };
    throw e;
  }
  await audit({ actorId: me.id, action: "portfolio.create", entityType: "PortfolioProject", entityId: projectId, meta: { slug: p.data.slug } });
  publishChanges();
  redirect(`/crm/portfolio/${projectId}`);
}

export async function updateProject(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("portfolio:write");
  const projectId = id.parse(form.get("projectId"));
  const p = readProject(form);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the form." };
  try {
    await db().portfolioProject.update({ where: { id: projectId }, data: toData(p.data) });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { ok: false, error: "That slug is already used by another project." };
    throw e;
  }
  await audit({ actorId: me.id, action: "portfolio.update", entityType: "PortfolioProject", entityId: projectId });
  publishChanges(projectId);
  return { ok: true, message: "Saved. Published changes are live." };
}

export async function setPublished(form: FormData) {
  const me = await assertUser("portfolio:publish");
  const projectId = id.parse(form.get("projectId"));
  const published = form.get("published") === "true";
  await db().portfolioProject.update({ where: { id: projectId }, data: { published } });
  await audit({ actorId: me.id, action: published ? "portfolio.publish" : "portfolio.unpublish", entityType: "PortfolioProject", entityId: projectId });
  publishChanges(projectId);
}

export async function setFeatured(form: FormData) {
  const me = await assertUser("portfolio:write");
  const projectId = id.parse(form.get("projectId"));
  const featured = form.get("featured") === "true";
  await db().portfolioProject.update({ where: { id: projectId }, data: { featured } });
  await audit({ actorId: me.id, action: "portfolio.featured", entityType: "PortfolioProject", entityId: projectId, meta: { featured } });
  publishChanges(projectId);
}

/** Swaps sort order with the neighbour above or below. */
export async function moveProject(form: FormData) {
  await assertUser("portfolio:write");
  const projectId = id.parse(form.get("projectId"));
  const dir = z.enum(["up", "down"]).parse(form.get("dir"));
  const all = await db().portfolioProject.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = all.findIndex((x) => x.id === projectId);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  // Normalise to 10, 20, 30… so later inserts have room.
  await db().$transaction(all.map((x, k) => db().portfolioProject.update({ where: { id: x.id }, data: { sortOrder: (k + 1) * 10 } })));
  publishChanges();
}

export async function deleteProject(form: FormData) {
  const me = await assertUser("portfolio:publish");
  const projectId = id.parse(form.get("projectId"));
  const row = await db().portfolioProject.delete({ where: { id: projectId }, select: { slug: true } });
  await audit({ actorId: me.id, action: "portfolio.delete", entityType: "PortfolioProject", entityId: projectId, meta: { slug: row.slug } });
  publishChanges();
  redirect("/crm/portfolio");
}

// ───────────────────────────────────────────────────────────── media

const MediaSchema = z.object({
  projectId: id,
  kind: z.enum(["IMAGE", "VIDEO"]),
  url: z.string().trim().min(1).max(600),
  posterUrl: z.string().trim().max(600).optional(),
  alt: z.string().trim().min(3, "Describe the image or video for screen readers.").max(300),
  caption: z.string().trim().max(300).optional(),
  approved: z.boolean(),
  storageKey: z.string().max(300).optional(),
});

export async function addMedia(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("portfolio:write");
  const p = MediaSchema.safeParse({
    projectId: form.get("projectId"),
    kind: form.get("kind"),
    url: form.get("url"),
    posterUrl: form.get("posterUrl") || undefined,
    alt: form.get("alt"),
    caption: form.get("caption") || undefined,
    approved: form.get("approved") === "on",
    storageKey: form.get("storageKey") || undefined,
  });
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Check the media fields." };
  if (!isAllowedMediaUrl(p.data.url) || (p.data.posterUrl && !isAllowedMediaUrl(p.data.posterUrl))) {
    return { ok: false, error: "Media must be uploaded here or be a file under /public (e.g. /work/brand/hero.webp). Links to other websites are not allowed." };
  }
  const max = await db().portfolioMedia.aggregate({ where: { projectId: p.data.projectId }, _max: { sortOrder: true } });
  await db().portfolioMedia.create({ data: { ...p.data, posterUrl: p.data.posterUrl ?? null, caption: p.data.caption ?? null, storageKey: p.data.storageKey ?? null, sortOrder: (max._max.sortOrder ?? 0) + 10 } });
  await audit({ actorId: me.id, action: "portfolio.media.add", entityType: "PortfolioProject", entityId: p.data.projectId, meta: { kind: p.data.kind, approved: p.data.approved } });
  publishChanges(p.data.projectId);
  return { ok: true, message: "Media added." };
}

export async function setMediaApproved(form: FormData) {
  const me = await assertUser("portfolio:write");
  const mediaId = id.parse(form.get("mediaId"));
  const approved = form.get("approved") === "true";
  const m = await db().portfolioMedia.update({ where: { id: mediaId }, data: { approved } });
  await audit({ actorId: me.id, action: "portfolio.media.approve", entityType: "PortfolioMedia", entityId: mediaId, meta: { approved } });
  publishChanges(m.projectId);
}

export async function deleteMedia(form: FormData) {
  const me = await assertUser("portfolio:write");
  const mediaId = id.parse(form.get("mediaId"));
  const m = await db().portfolioMedia.delete({ where: { id: mediaId } });
  await audit({ actorId: me.id, action: "portfolio.media.delete", entityType: "PortfolioMedia", entityId: mediaId, meta: { storageKey: m.storageKey } });
  publishChanges(m.projectId);
}

/** Returns a short-lived direct-upload URL. The file type and size are validated here, before any upload. */
export async function requestUpload(input: { projectId: string; contentType: string; size: number }) {
  await assertUser("portfolio:write");
  if (!storageConfigured()) return { ok: false as const, error: "Object storage is not configured (see Settings → Integrations)." };
  const project = await db().portfolioProject.findUnique({ where: { id: id.parse(input.projectId) }, select: { slug: true } });
  if (!project) return { ok: false as const, error: "Project not found." };
  try {
    return { ok: true as const, ...createUpload(project.slug, String(input.contentType), Number(input.size)) };
  } catch (e) {
    return { ok: false as const, error: e instanceof Error ? e.message : "Upload not allowed." };
  }
}

// ───────────────────────────────────────────────────────────── verified results

const ResultSchema = z.object({
  projectId: id,
  metric: z.string().trim().min(2).max(120),
  value: z.string().trim().min(1).max(40),
  context: z.string().trim().min(5, "Explain what the number means.").max(300),
  verifiedBy: z.string().trim().min(5, "Say who or what verified it (e.g. the client's Meta Ads export).").max(200),
  period: z.string().trim().min(4, "Give the measurement period.").max(120),
});

export async function addResult(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await assertUser("portfolio:publish");
  const p = ResultSchema.safeParse(Object.fromEntries(["projectId", "metric", "value", "context", "verifiedBy", "period"].map((k) => [k, form.get(k)])));
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message ?? "Every field is required for a result." };
  if (form.get("confirmVerified") !== "on") return { ok: false, error: "Confirm that the result is verified and that the client agreed to publish it." };
  await db().portfolioResult.create({ data: p.data });
  await audit({ actorId: me.id, action: "portfolio.result.add", entityType: "PortfolioProject", entityId: p.data.projectId, meta: { metric: p.data.metric, verifiedBy: p.data.verifiedBy } });
  publishChanges(p.data.projectId);
  return { ok: true, message: "Result added." };
}

export async function deleteResult(form: FormData) {
  const me = await assertUser("portfolio:publish");
  const resultId = id.parse(form.get("resultId"));
  const r = await db().portfolioResult.delete({ where: { id: resultId } });
  await audit({ actorId: me.id, action: "portfolio.result.delete", entityType: "PortfolioResult", entityId: resultId });
  publishChanges(r.projectId);
}

// ───────────────────────────────────────────────────────────── import

/** Imports the records transcribed from the portfolio PDF. Idempotent: existing slugs are left untouched. */
export async function importSeedProjects(): Promise<FormState> {
  const me = await assertUser("portfolio:publish");
  const result = await importPortfolioSeed(db());
  await audit({ actorId: me.id, action: "portfolio.import", entityType: "PortfolioProject", meta: result });
  publishChanges();
  return { ok: true, message: `Imported ${result.created} project(s); ${result.skipped} already existed.` };
}
