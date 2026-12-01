import { NextResponse } from "next/server";
import { CustomerService } from "@/lib/services/customer.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/customers/[id]/notes
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("customers", "write");
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const { note } = await req.json();

    const noteRecord = await CustomerService.addNote(
      id,
      note,
      guard.session.user.name || guard.session.user.email || "Staff Operator"
    );
    return NextResponse.json({ note: noteRecord }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to add note";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
