import { NextRequest, NextResponse } from "next/server";
import {
  getNotificationTemplates,
  upsertNotificationTemplate,
  updateNotificationTemplate,
  deleteNotificationTemplate,
} from "@/lib/services/settings.service";
import { requirePermission, requireRole } from "@/lib/auth-guard";
import {
  notificationTemplateUpdateSchema,
  notificationTemplateUpsertSchema,
  validationErrorResponse,
} from "@/lib/validation";

export async function GET() {
  const guard = await requirePermission("settings", "read");
  if (!guard.ok) return guard.response;

  const templates = await getNotificationTemplates();
  return NextResponse.json({ templates });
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

  const parsed = notificationTemplateUpsertSchema.safeParse(rawBody);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  const template = await upsertNotificationTemplate(parsed.data);
  return NextResponse.json({ template });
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

  const parsed = notificationTemplateUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  const { id, ...data } = parsed.data;
  const template = await updateNotificationTemplate(id, data);
  return NextResponse.json({ template });
}

export async function DELETE(req: NextRequest) {
  const guard = await requireRole(["OWNER"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await deleteNotificationTemplate(id);
  return NextResponse.json({ ok: true });
}
