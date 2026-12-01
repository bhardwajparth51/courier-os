import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ShipmentService } from "@/lib/services/shipment.service";
import { requirePermission, requireSession } from "@/lib/auth-guard";

// GET /api/shipments/[id] — Fetch full shipment graph
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authRes = await requireSession();
    if (!authRes.ok) return authRes.response;

    const { session } = authRes;
    if (session.user.role !== "CUSTOMER") {
      const perm = await requirePermission("bookings", "read");
      if (!perm.ok) return perm.response;
    }

    const { id } = await params;

    const shipment = await prisma.shipment.findFirst({
      where: {
        OR: [{ id }, { awbNumber: id }],
      },
      include: {
        branch: {
          include: { settings: true },
        },
        customer: {
          include: { user: { select: { name: true, email: true, phone: true } } },
        },
        handledBy: {
          include: { user: { select: { name: true } } },
        },
        trackingEvents: {
          orderBy: { timestamp: "asc" },
        },
        payment: true,
        invoice: true,
      },
    });

    if (!shipment) {
      return NextResponse.json({ error: "Shipment not found" }, { status: 404 });
    }

    if (session.user.role === "CUSTOMER" && shipment.customer?.userId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const activityLogs = await prisma.activityLog.findMany({
      where: { entity: "Shipment", entityId: shipment.id },
      orderBy: { performedAt: "desc" },
    });

    return NextResponse.json({ shipment, activityLogs });
  } catch (error: unknown) {
    console.error("API Error GET /api/shipments/[id]:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch shipment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE /api/shipments/[id] — Soft Cancel Shipment (Non-customer authorized roles only)
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("bookings", "delete");
    if (!guard.ok) return guard.response;

    const { id } = await params;

    const cancelled = await ShipmentService.cancelShipment(
      id,
      "Cancelled by user via API",
      guard.session.user.name || guard.session.user.email || "Operator"
    );

    return NextResponse.json({ success: true, shipment: cancelled });
  } catch (error: unknown) {
    console.error("API Error DELETE /api/shipments/[id]:", error);
    const message = error instanceof Error ? error.message : "Failed to cancel shipment";
    const status = message.toLowerCase().includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
