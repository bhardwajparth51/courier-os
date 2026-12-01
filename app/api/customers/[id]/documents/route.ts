import { NextResponse } from "next/server";
import { CustomerService } from "@/lib/services/customer.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/customers/[id]/documents
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("customers", "write");
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const body = await req.json();

    const doc = await CustomerService.addDocument(id, body);
    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to upload document";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
