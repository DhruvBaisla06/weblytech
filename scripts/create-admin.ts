/**
 * Creates (or promotes) the first CRM admin. There is no default password anywhere.
 *
 *   npm run crm:create-admin -- --email you@your-domain.example --name "Your Name"
 *
 * If the email already belongs to a user, nothing changes unless you add --reset, which sets
 * the new password, makes the account an active admin and signs out all its sessions.
 *
 * The password is read from a hidden prompt, or from CRM_ADMIN_PASSWORD for
 * non-interactive use (unset it afterwards). It must meet the password policy.
 * Requires DATABASE_URL (read from .env.local / .env when present).
 */
import { existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword, passwordProblem } from "../src/lib/server/auth/password";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

function arg(name: string) {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}

async function hiddenPrompt(question: string): Promise<string> {
  if (!process.stdin.isTTY) throw new Error("No terminal available: set CRM_ADMIN_PASSWORD instead.");
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
    process.stdout.write(question);
    out._writeToOutput = (s: string) => {
      if (s.includes("\n") || s.includes("\r")) out.output.write("\n");
    };
    rl.question("", (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

async function main() {
  const email = arg("email")?.trim().toLowerCase();
  const name = arg("name")?.trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name) {
    console.error('Usage: npm run crm:create-admin -- --email you@example.com --name "Your Name"');
    process.exit(1);
  }
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }
  const host = (() => {
    try {
      return new URL(process.env.DATABASE_URL).host;
    } catch {
      return "(unparseable DATABASE_URL)";
    }
  })();
  // Host only, never the credentials: lets you confirm you are writing to the intended database.
  console.log(`Target database host: ${host}`);
  const password = process.env.CRM_ADMIN_PASSWORD ?? (await hiddenPrompt("Password: "));
  const problem = passwordProblem(password, email);
  if (problem) {
    console.error(`Password rejected: ${problem}`);
    process.exit(1);
  }
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (existing && !process.argv.includes("--reset")) {
      console.error(`A user with ${email} already exists. Re-run with --reset to replace its password and make it an admin.`);
      process.exitCode = 1;
      return;
    }
    const passwordHash = await hashPassword(password);
    const user = await db.user.upsert({
      where: { email },
      create: { email, name, role: "ADMIN", passwordHash },
      update: { name, role: "ADMIN", active: true, passwordHash, failedLogins: 0, lockedUntil: null },
    });
    // Any existing sessions for this account are revoked when its password is (re)set.
    await db.session.deleteMany({ where: { userId: user.id } });
    await db.auditLog.create({ data: { actorId: null, action: "user.admin_bootstrap", entityType: "User", entityId: user.id, meta: { via: "cli" } } });
    console.log(`Admin ready: ${email}. Sign in at /crm/login.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
