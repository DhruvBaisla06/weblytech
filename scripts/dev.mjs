/**
 * `npm run dev`: starts Next.js, and first starts the local PGlite database when
 * DATABASE_URL points at it (127.0.0.1/localhost) and nothing is listening there yet.
 *
 *   - No DATABASE_URL           → plain `next dev` (site works without the CRM)
 *   - Remote DATABASE_URL       → plain `next dev` (never starts anything for a remote DB)
 *   - Local URL, already up     → plain `next dev` (e.g. you ran `npm run db:dev` yourself)
 *   - Local URL, not running    → embedded PGlite on that port (data in ./.pglite), pending
 *                                  migrations applied, then `next dev`. Stops with Ctrl+C.
 * Extra arguments are passed to `next dev`, e.g. `npm run dev -- --port 3100`.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

const nextArgs = ["dev", ...process.argv.slice(2)];
let stopDb = async () => {};

function parseLocal(url) {
  try {
    const u = new URL(url);
    return ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname) ? { host: "127.0.0.1", port: Number(u.port || 5432) } : null;
  } catch {
    return null;
  }
}

function listening(host, port) {
  return new Promise((resolve) => {
    const s = net.connect({ host, port });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(800, () => (s.destroy(), resolve(false)));
  });
}

const local = process.env.DATABASE_URL ? parseLocal(process.env.DATABASE_URL) : null;
if (local && !(await listening(local.host, local.port))) {
  const { PGlite } = await import("@electric-sql/pglite");
  const { PGLiteSocketServer } = await import("@electric-sql/pglite-socket");
  const dataDir = process.env.DEV_DB_DIR ?? "./.pglite";
  const db = await PGlite.create(dataDir);
  const server = new PGLiteSocketServer({ db, port: local.port, host: local.host, maxConnections: 20 });
  await server.start();
  console.log(`[dev] local database started on ${local.host}:${local.port} (data: ${dataDir})`);
  stopDb = async () => {
    await server.stop().catch(() => {});
    await db.close().catch(() => {});
  };
  // Asynchronous on purpose: the database is served by THIS process, so a blocking call would starve it.
  const migrate = await new Promise((resolve) => {
    const p = spawn(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("close", (status) => resolve({ status, out }));
  });
  const summary = migrate.out.match(/No pending migrations to apply|have been successfully applied|Error[^\n]*/)?.[0];
  console.log(`[dev] migrations: ${summary ?? (migrate.status === 0 ? "ok" : "failed (run `npm run db:migrate` for details)")}`);
} else if (local) {
  console.log(`[dev] using the database already running on ${local.host}:${local.port}`);
}

const child = spawn(process.execPath, ["node_modules/next/dist/bin/next", ...nextArgs], { stdio: "inherit" });
const shutdown = async (code) => {
  await stopDb();
  process.exit(code ?? 0);
};
child.on("exit", (code) => shutdown(code));
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
