import { NextResponse } from "next/server";
import { ShipmentService } from "@/lib/services/shipment.service";
import { requireAnyPermission } from "@/lib/auth-guard";
import { updateShipmentStatusSchema, validationErrorResponse } from "@/lib/validation";

// PATCH /api/shipments/[id]/status — Status update or Dev Simulation
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireAnyPermission([
      { module: "bookings", action: "write" },
      { module: "dispatch", action: "write" },
    ]);
    if (!guard.ok) return guard.response;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = updateShipmentStatusSchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    const { id } = await params;
    const body = parsed.data;
    const actor = guard.session.user.name || guard.session.user.email || "Staff Operator";

    if ("simulate" in body && body.simulate === true) {
      const updated = await ShipmentService.simulateNextStatus(id, `Dev Simulator (${actor})`);
      return NextResponse.json({ success: true, shipment: updated });
    }

    if (!("status" in body)) {
      return NextResponse.json({ error: "Status field is required" }, { status: 400 });
    }

    const updated = await ShipmentService.updateStatus(id, {
      status: body.status,
      location: body.location,
      description: body.description,
      updatedBy: actor,
    });

    return NextResponse.json({ success: true, shipment: updated });
  } catch (error: unknown) {
    console.error("API Error PATCH /api/shipments/[id]/status:", error);
    const message = error instanceof Error ? error.message : "Failed to update shipment status";
    const status = message.toLowerCase().includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
