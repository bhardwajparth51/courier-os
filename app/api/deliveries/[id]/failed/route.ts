import { NextResponse } from "next/server";
import { DeliveryService } from "@/lib/services/delivery.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/deliveries/[id]/failed — Record failed delivery attempt (Retry vs RTO)
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("dispatch", "write");
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const body = await req.json();

    const failed = await DeliveryService.recordFailedDelivery({
      shipmentId: id,
      reason: body.reason,
      action: body.action || "RETRY_TOMORROW",
      remarks: body.remarks,
      performedBy: guard.session.user.name || guard.session.user.email || "Delivery Executive",
    });

    return NextResponse.json({ success: true, failed });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to record failed delivery";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
