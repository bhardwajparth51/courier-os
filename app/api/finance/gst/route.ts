import { NextResponse } from "next/server";
import { FinanceService } from "@/lib/services/finance.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/finance/gst — Get sales/purchase registers and tax sums
export async function GET() {
  try {
    const guard = await requirePermission("finance", "read");
    if (!guard.ok) return guard.response;

    const ledger = await FinanceService.getGSTLedger();
    return NextResponse.json({ ledger });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load GST ledger";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
