import { NextResponse } from "next/server";
import type { Session } from "next-auth";
import { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { checkPermission, STAFF_ROLES, isStaffRole } from "@/lib/services/rbac.service";

export { STAFF_ROLES, isStaffRole };

export const NON_CUSTOMER_ROLES: readonly Role[] = ["OWNER", ...STAFF_ROLES] as const;

export type PermissionAction = "read" | "write" | "delete";

export type GuardResult =
  | { ok: true; session: Session }
  | { ok: false; response: NextResponse };

/**
 * Ensures the caller has an authenticated session.
 * Returns 401 Unauthorized when unauthenticated.
 */
export async function requireSession(): Promise<GuardResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true, session };
}

/**
 * Ensures the authenticated user holds one of the allowed roles.
 * Returns 401 when unauthenticated, 403 when role is not permitted.
 */
export async function requireRole(
  allowedRoles: readonly (Role | string)[]
): Promise<GuardResult> {
  const authRes = await requireSession();
  if (!authRes.ok) return authRes;

  const userRole = authRes.session.user.role;
  if (!userRole || !(allowedRoles as readonly string[]).includes(userRole)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return authRes;
}

/**
 * Ensures the authenticated non-CUSTOMER user holds the required module permission.
 * Returns 401 when unauthenticated, 403 when forbidden.
 */
export async function requirePermission(
  module: string,
  action: PermissionAction
): Promise<GuardResult> {
  const authRes = await requireSession();
  if (!authRes.ok) return authRes;

  const userRole = authRes.session.user.role;
  if (!userRole || userRole === "CUSTOMER") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  if (userRole === "OWNER") {
    return authRes;
  }

  const allowed = await checkPermission(userRole, module, action);
  if (!allowed) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  return authRes;
}

/**
 * Ensures the authenticated non-CUSTOMER user satisfies at least one permission pair.
 */
export async function requireAnyPermission(
  checks: ReadonlyArray<{ module: string; action: PermissionAction }>
): Promise<GuardResult> {
  const authRes = await requireSession();
  if (!authRes.ok) return authRes;

  const userRole = authRes.session.user.role;
  if (!userRole || userRole === "CUSTOMER") {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }

  if (userRole === "OWNER") {
    return authRes;
  }

  for (const check of checks) {
    if (await checkPermission(userRole, check.module, check.action)) {
      return authRes;
    }
  }

  return {
    ok: false,
    response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
  };
}
