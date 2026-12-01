import { NextResponse } from "next/server";
import { CustomerService } from "@/lib/services/customer.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/customers — List with search & filters
export async function GET(req: Request) {
  try {
    const guard = await requirePermission("customers", "read");
    if (!guard.ok) return guard.response;

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const category = searchParams.get("category") || undefined;
    const dormantOnly = searchParams.get("dormant") === "true";

    const customers = await CustomerService.getCustomerMasterList({ search, category, dormantOnly });
    return NextResponse.json({ customers });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch customers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/customers — Create customer
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("customers", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const customer = await CustomerService.createCustomer(body);

    return NextResponse.json({ customer }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create customer";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
