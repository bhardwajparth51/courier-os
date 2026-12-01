import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { FinanceService } from "@/lib/services/finance.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/finance/bank-deposits — Get list of bank deposits
export async function GET() {
  try {
    const guard = await requirePermission("finance", "read");
    if (!guard.ok) return guard.response;

    const deposits = await prisma.bankDeposit.findMany({ orderBy: { depositDate: "desc" } });
    return NextResponse.json({ deposits });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch bank deposits";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/finance/bank-deposits — Record physical cash deposit to bank
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("finance", "write");
    if (!guard.ok) return guard.response;

    const { bankName, amount, slipNumber } = await req.json();
    const deposit = await FinanceService.recordBankDeposit({
      bankName,
      amount: Number(amount),
      slipNumber,
      depositedBy: guard.session.user.name || guard.session.user.email || "Operator",
    });

    return NextResponse.json({ deposit }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to record bank deposit";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
