import { NextRequest, NextResponse } from "next/server";
import { getAllSettings, setManySettings, seedDefaultSettings } from "@/lib/services/settings.service";
import { requirePermission, requireRole } from "@/lib/auth-guard";
import {
  systemSettingsPatchSchema,
  systemSettingsPostSchema,
  validationErrorResponse,
} from "@/lib/validation";

export async function GET() {
  const guard = await requirePermission("settings", "read");
  if (!guard.ok) return guard.response;

  const settings = await getAllSettings();
  return NextResponse.json({ settings });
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

  const parsed = systemSettingsPatchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  await setManySettings(parsed.data);
  return NextResponse.json({ ok: true });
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

  const parsed = systemSettingsPostSchema.safeParse(rawBody);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  const result = await seedDefaultSettings();
  return NextResponse.json(result);
}
