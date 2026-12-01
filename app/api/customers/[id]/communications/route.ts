import { NextResponse } from "next/server";
import { CustomerService } from "@/lib/services/customer.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/customers/[id]/communications
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("customers", "write");
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const body = await req.json();

    const comm = await CustomerService.addCommunication(id, {
      ...body,
      loggedBy: guard.session.user.name || guard.session.user.email || "Staff Operator",
    });

    return NextResponse.json({ communication: comm }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to log communication";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
