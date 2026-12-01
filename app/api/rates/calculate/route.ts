import { NextRequest, NextResponse } from "next/server";
import { calculateFreight } from "@/lib/services/rate-engine.service";
import { requireSession } from "@/lib/auth-guard";
import { calculateRateSchema, validationErrorResponse } from "@/lib/validation";

// POST /api/rates/calculate
export async function POST(req: NextRequest) {
  const guard = await requireSession();
  if (!guard.ok) return guard.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = calculateRateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const quote = await calculateFreight(parsed.data);
    return NextResponse.json({ quote });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to calculate freight";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
