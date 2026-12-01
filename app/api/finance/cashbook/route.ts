import { NextResponse } from "next/server";
import { FinanceService } from "@/lib/services/finance.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/finance/cashbook — Get active drawer session
export async function GET() {
  try {
    const guard = await requirePermission("finance", "read");
    if (!guard.ok) return guard.response;

    const activeSession = await FinanceService.getActiveSession("PUNE_CENTRAL");
    return NextResponse.json({ activeSession });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load cashbook session";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/finance/cashbook — Open new daily float session
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("finance", "write");
    if (!guard.ok) return guard.response;

    const { openingBalance } = await req.json();
    const newSession = await FinanceService.openCashSession(
      "PUNE_CENTRAL",
      guard.session.user.name || guard.session.user.email || "Operator",
      Number(openingBalance)
    );

    return NextResponse.json({ session: newSession }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to open cash session";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
