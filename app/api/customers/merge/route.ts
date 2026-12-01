import { NextResponse } from "next/server";
import { CustomerService } from "@/lib/services/customer.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/customers/merge — Merge duplicate accounts
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("customers", "write");
    if (!guard.ok) return guard.response;

    const { primaryCustomerId, secondaryCustomerId } = await req.json();
    if (!primaryCustomerId || !secondaryCustomerId) {
      return NextResponse.json({ error: "Primary and Secondary customer IDs required" }, { status: 400 });
    }

    const result = await CustomerService.mergeCustomers(primaryCustomerId, secondaryCustomerId);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to merge customers";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
