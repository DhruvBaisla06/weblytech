import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

/**
 * A throwaway PostgreSQL for integration tests: in-memory PGlite served over TCP,
 * with the real Prisma migrations applied. Prisma connects to it like any Postgres.
 */
export async function startTestDatabase() {
  const db = await PGlite.create();
  const dir = join(process.cwd(), "prisma", "migrations");
  for (const m of readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    await db.exec(readFileSync(join(dir, m, "migration.sql"), "utf8"));
  }
  const server = new PGLiteSocketServer({ db, port: 0, host: "127.0.0.1", maxConnections: 20 });
  await server.start();
  const port = Number(server.getServerConn().split(":").pop());
  if (!port) throw new Error(`could not determine test database port from ${server.getServerConn()}`);
  const url = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  return {
    url,
    db,
    async stop() {
      const g = globalThis as { __weblyPrisma?: { $disconnect(): Promise<void> } };
      await g.__weblyPrisma?.$disconnect();
      g.__weblyPrisma = undefined;
      await server.stop();
      await db.close();
    },
  };
}
