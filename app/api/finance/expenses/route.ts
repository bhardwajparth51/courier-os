import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { FinanceService } from "@/lib/services/finance.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/finance/expenses — List overhead expenses
export async function GET() {
  try {
    const guard = await requirePermission("finance", "read");
    if (!guard.ok) return guard.response;

    const expenses = await prisma.expense.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json({ expenses });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch expenses";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/finance/expenses — Submit new overhead expense
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("finance", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const expense = await FinanceService.submitExpense({
      ...body,
      submittedBy: guard.session.user.name || guard.session.user.email || "Operator",
    });

    return NextResponse.json({ expense }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to submit expense";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// PATCH /api/finance/expenses — Approve overhead expense
export async function PATCH(req: Request) {
  try {
    const guard = await requirePermission("finance", "write");
    if (!guard.ok) return guard.response;

    const { expenseId } = await req.json();
    const approved = await FinanceService.approveExpense(
      expenseId,
      guard.session.user.name || guard.session.user.email || "Approver"
    );

    return NextResponse.json({ expense: approved });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to approve expense";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
