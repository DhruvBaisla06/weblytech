import { createHash, createHmac, randomBytes } from "node:crypto";

/**
 * S3-COMPATIBLE OBJECT STORAGE (Cloudflare R2, AWS S3, DigitalOcean Spaces, Backblaze B2…)
 * for portfolio media. Uploads go straight from the browser to the bucket with a
 * short-lived presigned PUT URL, so large files never pass through the app server.
 *
 *   STORAGE_ENDPOINT            e.g. https://<account>.r2.cloudflarestorage.com  or  https://s3.eu-west-1.amazonaws.com
 *   STORAGE_REGION              e.g. auto (R2) or eu-west-1
 *   STORAGE_BUCKET              bucket name
 *   STORAGE_ACCESS_KEY_ID       access key with write access to that bucket only
 *   STORAGE_SECRET_ACCESS_KEY   its secret (server-side only)
 *   STORAGE_PUBLIC_URL          public base URL that serves the bucket, e.g. https://media.your-domain.example
 *
 * The bucket needs a CORS rule allowing PUT from the site origin (docs/ENVIRONMENT_SETUP.md).
 * Local disk is never used: serverless filesystems are not durable.
 */
export const storageConfigured = () =>
  !!(process.env.STORAGE_ENDPOINT && process.env.STORAGE_BUCKET && process.env.STORAGE_ACCESS_KEY_ID && process.env.STORAGE_SECRET_ACCESS_KEY && process.env.STORAGE_PUBLIC_URL);

export const UPLOAD_TYPES: Record<string, { ext: string; maxBytes: number; kind: "image" | "video" }> = {
  "image/jpeg": { ext: "jpg", maxBytes: 10 * 1024 * 1024, kind: "image" },
  "image/png": { ext: "png", maxBytes: 10 * 1024 * 1024, kind: "image" },
  "image/webp": { ext: "webp", maxBytes: 10 * 1024 * 1024, kind: "image" },
  "image/avif": { ext: "avif", maxBytes: 10 * 1024 * 1024, kind: "image" },
  "video/mp4": { ext: "mp4", maxBytes: 250 * 1024 * 1024, kind: "video" },
  "video/webm": { ext: "webm", maxBytes: 250 * 1024 * 1024, kind: "video" },
};

const sha256hex = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
const hmac = (key: Buffer | string, s: string) => createHmac("sha256", key).update(s, "utf8").digest();
/** RFC 3986 encoding as required by SigV4. */
const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/**
 * AWS Signature V4 query-string presigning (path-style URL). Exported for tests,
 * which check it against the worked example in the AWS documentation.
 */
export function presignUrl(o: {
  method: "GET" | "PUT";
  endpoint: string;
  bucket: string;
  key: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  expiresSeconds: number;
  now?: Date;
  /** Use virtual-hosted style (bucket in the hostname), as in the AWS docs example. */
  virtualHosted?: boolean;
}): string {
  const now = o.now ?? new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = amzDate.slice(0, 8);
  const base = new URL(o.endpoint);
  const host = o.virtualHosted ? `${o.bucket}.${base.host}` : base.host;
  const path = (o.virtualHosted ? "" : `/${enc(o.bucket)}`) + "/" + o.key.split("/").map(enc).join("/");
  const scope = `${day}/${o.region}/s3/aws4_request`;
  const query: [string, string][] = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${o.accessKeyId}/${scope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(o.expiresSeconds)],
    ["X-Amz-SignedHeaders", "host"],
  ];
  const canonicalQuery = query
    .map(([k, v]) => [enc(k), enc(v)])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const canonicalRequest = [o.method, path, canonicalQuery, `host:${host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256hex(canonicalRequest)].join("\n");
  const kDate = hmac(`AWS4${o.secretAccessKey}`, day);
  const kSigning = hmac(hmac(hmac(kDate, o.region), "s3"), "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign, "utf8").digest("hex");
  return `${base.protocol}//${host}${path}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}

/** Creates a one-time upload target for a validated file. */
export function createUpload(projectSlug: string, contentType: string, size: number) {
  if (!storageConfigured()) throw new Error("Object storage is not configured.");
  const type = UPLOAD_TYPES[contentType];
  if (!type) throw new Error("Unsupported file type.");
  if (!Number.isInteger(size) || size <= 0 || size > type.maxBytes) throw new Error(`File is too large (max ${Math.round(type.maxBytes / 1024 / 1024)} MB).`);
  const safeSlug = projectSlug.replace(/[^a-z0-9-]/g, "").slice(0, 80) || "project";
  const key = `portfolio/${safeSlug}/${Date.now().toString(36)}-${randomBytes(6).toString("hex")}.${type.ext}`;
  const uploadUrl = presignUrl({
    method: "PUT",
    endpoint: process.env.STORAGE_ENDPOINT!,
    bucket: process.env.STORAGE_BUCKET!,
    key,
    region: process.env.STORAGE_REGION || "auto",
    accessKeyId: process.env.STORAGE_ACCESS_KEY_ID!,
    secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY!,
    expiresSeconds: 600,
  });
  const publicUrl = `${process.env.STORAGE_PUBLIC_URL!.replace(/\/$/, "")}/${key}`;
  return { key, uploadUrl, publicUrl, kind: type.kind };
}

/** True when a media URL is one we can serve: a file under /public or the configured storage origin. */
export function isAllowedMediaUrl(url: string): boolean {
  if (/^\/[A-Za-z0-9/_.-]+\.(jpe?g|png|webp|avif|mp4|webm)$/i.test(url) && !url.includes("..")) return true;
  const pub = process.env.STORAGE_PUBLIC_URL;
  if (!pub) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.origin === new URL(pub).origin;
  } catch {
    return false;
  }
}
