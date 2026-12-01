import { NextResponse } from "next/server";
import { FinanceService } from "@/lib/services/finance.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/finance/cash-session — Close active daily session with difference detection
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("finance", "write");
    if (!guard.ok) return guard.response;

    const { sessionId, closingBalance } = await req.json();
    if (!sessionId) return NextResponse.json({ error: "Active Session ID required" }, { status: 400 });

    const closedSession = await FinanceService.closeCashSession(
      sessionId,
      Number(closingBalance),
      guard.session.user.name || guard.session.user.email || "Operator"
    );

    return NextResponse.json({ session: closedSession });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to close cash session";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
