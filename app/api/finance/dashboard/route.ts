import { NextResponse } from "next/server";
import { FinanceService } from "@/lib/services/finance.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/finance/dashboard
export async function GET() {
  try {
    const guard = await requirePermission("finance", "read");
    if (!guard.ok) return guard.response;

    const data = await FinanceService.getExecutiveFinanceDashboard();
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load finance dashboard";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
