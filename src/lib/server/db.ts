import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Database access (server only). The site works without a database: public
 * pages fall back to the static portfolio seed and the inquiry route falls back
 * to direct delivery. The CRM requires it.
 */
export function isDatabaseConfigured() {
  return !!process.env.DATABASE_URL;
}

const globalForPrisma = globalThis as unknown as { __weblyPrisma?: PrismaClient; __weblyPrismaKey?: string };

/** Bump when client options change: a dev server then replaces the cached client on hot reload instead of keeping stale settings. */
const CLIENT_VERSION = "2";

function create() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    // Serverless-friendly defaults; use a pooled connection string in production (see docs/ENVIRONMENT_SETUP.md).
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 10_000,
  });
  // Query errors are thrown to the caller (and logged there with context); Prisma's own error log only printed blank duplicates.
  return new PrismaClient({ adapter, log: ["warn"] });
}

/** One-line, credential-free description of a database failure. */
export function describeDbError(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/Can't reach database server|ECONNREFUSED|ETIMEDOUT|ENOTFOUND/i.test(msg)) {
    return process.env.NODE_ENV === "development"
      ? "local database not running. Restart `npm run dev` (it now starts the database automatically), or remove DATABASE_URL from .env.local to run without the CRM."
      : "database unreachable (check DATABASE_URL and the database provider).";
  }
  if (/does not exist|relation .* does not exist|P2021/i.test(msg)) return "database tables missing. Run `npm run db:migrate`.";
  const line = msg.split("\n").map((s) => s.trim()).filter(Boolean).pop() ?? "unknown error";
  return line.slice(0, 200);
}

const warned = new Set<string>();
/**
 * Logs a public-site fallback once per process as a warning (not an error): the page still renders
 * from the PDF records and default contact details, so this is degraded mode, not a crash.
 */
export function warnDbFallback(area: string, e: unknown) {
  const text = `[${area}] ${describeDbError(e)} Falling back to built-in content.`;
  if (warned.has(text)) return;
  warned.add(text);
  console.warn(text);
}

/** Lazily created so importing this module never opens a connection or fails without DATABASE_URL. */
export function db(): PrismaClient {
  if (!isDatabaseConfigured()) throw new Error("DATABASE_URL is not configured");
  // Reuse one client across hot reloads in development, unless the URL or client options changed.
  const key = `${CLIENT_VERSION}|${process.env.DATABASE_URL}`;
  if (!globalForPrisma.__weblyPrisma || globalForPrisma.__weblyPrismaKey !== key) {
    void globalForPrisma.__weblyPrisma?.$disconnect().catch(() => {});
    globalForPrisma.__weblyPrisma = create();
    globalForPrisma.__weblyPrismaKey = key;
  }
  return globalForPrisma.__weblyPrisma;
}
