import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CustomerService } from "@/lib/services/customer.service";
import { requirePermission, requireSession } from "@/lib/auth-guard";
import { createAddressSchema, validationErrorResponse } from "@/lib/validation";

// POST /api/customers/[id]/addresses
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireSession();
    if (!authRes.ok) return authRes.response;

    const { session } = authRes;
    const { id } = await params;

    if (session.user.role === "CUSTOMER") {
      const customer = await prisma.customer.findUnique({
        where: { id },
        select: { userId: true },
      });
      if (!customer) {
        return NextResponse.json({ error: "Customer not found" }, { status: 404 });
      }
      if (customer.userId !== session.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else {
      const perm = await requirePermission("customers", "write");
      if (!perm.ok) return perm.response;
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = createAddressSchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    const address = await CustomerService.addAddress(id, parsed.data);
    return NextResponse.json({ address }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to add address";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
