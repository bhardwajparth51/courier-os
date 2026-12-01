import { NextRequest, NextResponse } from "next/server";
import {
  getAllPermissions,
  updatePermission,
  seedDefaultPermissions,
  getAllUsers,
  updateUserRole,
  deactivateUser,
} from "@/lib/services/rbac.service";
import { getSecurityLogs } from "@/lib/services/settings.service";
import { requirePermission, requireRole } from "@/lib/auth-guard";
import {
  securityPatchSchema,
  securityPostSchema,
  validationErrorResponse,
} from "@/lib/validation";

// GET /api/settings/security?section=users|roles|logs
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const section = searchParams.get("section") ?? "users";

  const guard =
    section === "logs"
      ? await requirePermission("audit", "read")
      : await requireRole(["OWNER"]);
  if (!guard.ok) return guard.response;

  if (section === "users") {
    const users = await getAllUsers();
    return NextResponse.json({ users });
  }

  if (section === "roles") {
    const permissions = await getAllPermissions();
    return NextResponse.json({ permissions });
  }

  if (section === "logs") {
    const limitParam = searchParams.get("limit");
    const pageParam = searchParams.get("page");
    const logs = await getSecurityLogs({
      userId: searchParams.get("userId") ?? undefined,
      event: searchParams.get("event") ?? undefined,
      limit: limitParam ? Math.max(1, Math.min(200, Number(limitParam) || 50)) : 50,
      page: pageParam ? Math.max(1, Number(pageParam) || 1) : 1,
    });
    return NextResponse.json(logs);
  }

  return NextResponse.json({ error: "Unknown section" }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const guard = await requireRole(["OWNER"]);
  if (!guard.ok) return guard.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = securityPatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  const body = parsed.data;

  if (body.action === "updateRole") {
    const user = await updateUserRole(body.userId, body.role);
    return NextResponse.json({ user });
  }

  if (body.action === "deactivate") {
    await deactivateUser(body.userId);
    return NextResponse.json({ ok: true });
  }

  const perm = await updatePermission(body.role, body.module, body.perms);
  return NextResponse.json({ perm });
}

export async function POST(req: NextRequest) {
  const guard = await requireRole(["OWNER"]);
  if (!guard.ok) return guard.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = securityPostSchema.safeParse(rawBody);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  const result = await seedDefaultPermissions();
  return NextResponse.json(result);
}
