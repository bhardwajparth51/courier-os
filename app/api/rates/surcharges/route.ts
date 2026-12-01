import { NextRequest, NextResponse } from "next/server";
import { getSurchargeConfig, updateSurchargeConfig } from "@/lib/services/rate-engine.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/rates/surcharges → current surcharge config
export async function GET() {
  const guard = await requirePermission("rates", "read");
  if (!guard.ok) return guard.response;

  const config = await getSurchargeConfig();
  return NextResponse.json({ config });
}

// PATCH /api/rates/surcharges → update surcharge config
export async function PATCH(req: NextRequest) {
  const guard = await requirePermission("rates", "write");
  if (!guard.ok) return guard.response;

  const body = await req.json();
  const config = await updateSurchargeConfig(body);
  return NextResponse.json({ config });
}
