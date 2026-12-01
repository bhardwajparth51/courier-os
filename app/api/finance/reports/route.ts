import { NextResponse } from "next/server";
import { FinanceService } from "@/lib/services/finance.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/finance/reports — Generate P&L and Cash Flow report datasets
export async function GET() {
  try {
    const guard = await requirePermission("finance", "read");
    if (!guard.ok) return guard.response;

    const [profitLoss, cashFlow] = await Promise.all([
      FinanceService.generateProfitLoss(),
      FinanceService.generateCashFlow(),
    ]);

    return NextResponse.json({ profitLoss, cashFlow });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to generate finance reports";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
