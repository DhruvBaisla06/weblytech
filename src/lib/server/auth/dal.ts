import "server-only";
import { notFound, redirect } from "next/navigation";
import type { Role } from "@/generated/prisma/client";
import { isDatabaseConfigured } from "@/lib/server/db";
import { getSessionUser, type SessionUser } from "./session";

/**
 * DATA ACCESS LAYER for the CRM. Every CRM page, Server Action and Route
 * Handler calls one of these before touching data. Hiding UI is never the
 * protection; these checks are.
 */
export type Permission =
  | "leads:read"
  | "leads:write"
  | "leads:delete"
  | "leads:export"
  | "tasks:write"
  | "proposals:write"
  | "portfolio:write"
  | "portfolio:publish"
  | "settings:write"
  | "users:manage"
  | "audit:read";

const MEMBER: Permission[] = ["leads:read", "leads:write", "tasks:write", "proposals:write", "portfolio:write"];
const PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  MEMBER: new Set(MEMBER),
  ADMIN: new Set<Permission>([...MEMBER, "leads:delete", "leads:export", "portfolio:publish", "settings:write", "users:manage", "audit:read"]),
};

export const can = (user: Pick<SessionUser, "role">, permission: Permission) => PERMISSIONS[user.role].has(permission);

/** For pages: redirects to login when signed out, renders 403 when not permitted. */
export async function requireUser(permission?: Permission): Promise<SessionUser> {
  if (!isDatabaseConfigured()) redirect("/crm/login");
  const user = await getSessionUser();
  if (!user) redirect("/crm/login");
  if (permission && !can(user, permission)) notFound();
  return user;
}

export class AuthError extends Error {
  constructor(public status: 401 | 403) {
    super(status === 401 ? "Not signed in" : "Not permitted");
  }
}

/** For Server Actions and Route Handlers: throws instead of redirecting. */
export async function assertUser(permission?: Permission): Promise<SessionUser> {
  if (!isDatabaseConfigured()) throw new AuthError(401);
  const user = await getSessionUser();
  if (!user) throw new AuthError(401);
  if (permission && !can(user, permission)) throw new AuthError(403);
  return user;
}
