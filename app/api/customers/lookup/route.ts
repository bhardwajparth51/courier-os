import { NextResponse } from "next/server";
import { CustomerService } from "@/lib/services/customer.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/customers/lookup?phone=9876543210 — Compact CRM Booking Preview (Staff only)
export async function GET(req: Request) {
  try {
    const guard = await requirePermission("customers", "read");
    if (!guard.ok) return guard.response;

    const { searchParams } = new URL(req.url);
    const phone = searchParams.get("phone");
    if (!phone) return NextResponse.json({ error: "Phone number required" }, { status: 400 });

    const customer = await CustomerService.lookupByPhone(phone);
    return NextResponse.json({ found: !!customer, customer });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to look up customer";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
