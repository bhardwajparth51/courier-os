import { NextResponse } from "next/server";
import { FinanceService } from "@/lib/services/finance.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/finance/cash-transaction — Record income or expense cashbook entry
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("finance", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const { sessionId, type, category, amount, paymentMode, description } = body;

    const tx = await FinanceService.addCashTransaction(
      sessionId || "demo-session-active",
      {
        type: type || "INCOME",
        category: category || "MISC",
        amount: Number(amount) || 0,
        paymentMode: paymentMode || "CASH",
        description: description || `${type} Entry`,
        createdBy: guard.session.user.name || guard.session.user.email || "Operator",
      }
    );

    return NextResponse.json({ success: true, transaction: tx }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to log transaction";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
