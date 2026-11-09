/**
 * Local development database: an embedded PostgreSQL (PGlite) served over TCP so Prisma and `pg`
 * connect to it exactly like a normal Postgres server. Data persists in ./.pglite (git-ignored).
 *
 *   npm run db:dev            # starts on 127.0.0.1:5433
 *   DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?sslmode=disable
 *
 * For development and tests only. Production must use a managed PostgreSQL (see docs/ENVIRONMENT_SETUP.md).
 */
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const port = Number(process.env.DEV_DB_PORT ?? 5433);
const dataDir = process.env.DEV_DB_DIR ?? "./.pglite";
const db = await PGlite.create(dataDir === ":memory:" ? undefined : dataDir);
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log(`[dev-db] PGlite listening on 127.0.0.1:${port} (data: ${dataDir})`);

const stop = async () => {
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
