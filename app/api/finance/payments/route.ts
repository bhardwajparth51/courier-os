import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { FinanceService } from "@/lib/services/finance.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/finance/payments — Get payment collections log
export async function GET() {
  try {
    const guard = await requirePermission("finance", "read");
    if (!guard.ok) return guard.response;

    const payments = await prisma.customerPayment.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json({ payments });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch payments";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/finance/payments — Record customer booking collections
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("finance", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const payment = await FinanceService.recordCustomerPayment({
      ...body,
      createdBy: guard.session.user.name || guard.session.user.email || "Operator",
    });

    return NextResponse.json({ payment }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to record payment";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
