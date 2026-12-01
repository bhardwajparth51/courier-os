import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { FinanceService } from "@/lib/services/finance.service";
import { ShipmentService } from "@/lib/services/shipment.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/finance/cod — Get all COD settlements and driver holdings
export async function GET() {
  try {
    const guard = await requirePermission("finance", "read");
    if (!guard.ok) return guard.response;

    let settlements = await prisma.cODSettlement.findMany({ orderBy: { shipmentId: "asc" } });

    // Auto-seed from existing shipments if no settlements exist
    if (settlements.length === 0) {
      const codShipments = await prisma.shipment.findMany({
        where: { OR: [{ paymentMethod: "COD" }, { codAmount: { gt: 0 } }] },
      });

      if (codShipments.length > 0) {
        await Promise.all(
          codShipments.map((s) =>
            prisma.cODSettlement.upsert({
              where: { shipmentId: s.awbNumber },
              update: {},
              create: {
                shipmentId: s.awbNumber,
                amount: s.codAmount || s.totalAmount,
                status: "COLLECTED",
              },
            })
          )
        );
        settlements = await prisma.cODSettlement.findMany({ orderBy: { shipmentId: "asc" } });
      }
    }

    return NextResponse.json({ settlements });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch COD settlements";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH /api/finance/cod — Update COD settlement status along the driver -> branch -> settled line
export async function PATCH(req: Request) {
  try {
    const guard = await requirePermission("finance", "write");
    if (!guard.ok) return guard.response;

    const { shipmentId, status, driverId } = await req.json();
    if (!shipmentId || !status) {
      return NextResponse.json({ error: "Shipment AWB and target status required" }, { status: 400 });
    }

    const updated = await FinanceService.updateCODSettlementStatus(
      shipmentId,
      status,
      driverId,
      guard.session.user.name || guard.session.user.email || "Reconciler"
    );

    return NextResponse.json({ settlement: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update COD settlement";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

// POST /api/finance/cod — Simulate and insert a new COD shipment with settlement record
export async function POST() {
  try {
    const guard = await requirePermission("finance", "write");
    if (!guard.ok) return guard.response;

    const mockCODAmount = Math.floor(1500 + Math.random() * 7000);

    const result = await ShipmentService.createShipment({
      senderName: "Nisha Enterprises",
      senderPhone: "9870912831",
      senderAddress: "F-120, MIDC Industrial Area",
      senderCity: "Pune",
      senderState: "Maharashtra",
      senderPincode: "411018",
      receiverName: `Receiver Client ${Math.floor(100 + Math.random() * 900)}`,
      receiverPhone: "8899881122",
      receiverAddress: "Flat 4B, Sky Towers, MG Road",
      receiverCity: "Delhi",
      receiverState: "Delhi",
      receiverPincode: "110001",
      parcelType: "PARCEL",
      weight: 2.0,
      serviceType: "EXPRESS",
      paymentMethod: "COD",
      codAmount: mockCODAmount,
      performedBy: guard.session.user.name || guard.session.user.email || "Operator",
    });

    const settlement = await prisma.cODSettlement.findUnique({
      where: { shipmentId: result.shipment.awbNumber },
    });

    return NextResponse.json({ shipment: result.shipment, settlement }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create COD shipment";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
