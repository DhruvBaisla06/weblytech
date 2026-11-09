/**
 * `npm run db:seed`: idempotent initial data. Safe to run on every deploy.
 *  - Portfolio: the brand records transcribed from the company PDF (existing slugs untouched).
 *  - Services: the service catalogue from src/content/services.ts.
 *  - Site settings row with the PDF contact details (only if it does not exist).
 * It never creates users: use `npm run crm:create-admin`.
 */
import { existsSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { contactDefaults } from "../src/content/site";
import { serviceOptions } from "../src/lib/inquiry";
import { importPortfolioSeed } from "../src/lib/server/portfolio-import";

for (const f of [".env.local", ".env"]) if (existsSync(f)) process.loadEnvFile(f);

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set.");
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  try {
    const portfolio = await importPortfolioSeed(db);
    let services = 0;
    for (const [department, names] of Object.entries(serviceOptions)) {
      for (const [i, name] of names.entries()) {
        const slug = `${department}-${name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
        await db.service.upsert({ where: { slug }, create: { slug, department, name, sortOrder: i }, update: {} });
        services++;
      }
    }
    await db.siteSettings.upsert({
      where: { id: "site" },
      create: { id: "site", contactEmail: contactDefaults.email, phones: [...contactDefaults.phones], websiteUrl: contactDefaults.website },
      update: {},
    });
    console.log(`Seed complete: portfolio ${portfolio.created} created / ${portfolio.skipped} existing; ${services} services; settings ensured.`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
