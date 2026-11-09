import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/server/db";

type Tx = Prisma.TransactionClient;

/**
 * Records an important action. `meta` must hold identifiers and changed field
 * names/values that are not secrets (never passwords, tokens or API keys).
 */
export async function audit(
  entry: { actorId: string | null; action: string; entityType: string; entityId?: string | null; meta?: Prisma.InputJsonValue },
  tx?: Tx,
) {
  await (tx ?? db()).auditLog.create({ data: { ...entry, entityId: entry.entityId ?? null } });
}
