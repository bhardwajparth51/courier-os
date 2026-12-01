import { NextResponse } from "next/server";
import { CustomerService } from "@/lib/services/customer.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/customers/[id]/statement — Tally-Style Customer Ledger Statement
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("customers", "read");
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const ledger = await CustomerService.getCustomerLedger(id);

    return NextResponse.json(ledger);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load statement";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
