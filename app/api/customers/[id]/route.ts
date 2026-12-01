import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/customers/[id] — Full profile data graph
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("customers", "read");
    if (!guard.ok) return guard.response;

    const { id } = await params;

    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, email: true } },
        savedAddresses: true,
        customerNotes: { orderBy: { createdAt: "desc" } },
        communications: { orderBy: { createdAt: "desc" } },
        customerDocuments: { orderBy: { uploadedAt: "desc" } },
        customerTags: true,
        customerRoutes: true,
        shipments: {
          orderBy: { createdAt: "desc" },
          take: 50,
          select: {
            id: true,
            awbNumber: true,
            createdAt: true,
            receiverName: true,
            receiverCity: true,
            weight: true,
            totalAmount: true,
            status: true,
            serviceType: true,
          },
        },
      },
    });

    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    return NextResponse.json({ customer });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch customer";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
