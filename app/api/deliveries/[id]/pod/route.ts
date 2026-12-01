import { NextResponse } from "next/server";
import { DeliveryService } from "@/lib/services/delivery.service";
import { notifyDelivered } from "@/lib/services/notification.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/deliveries/[id]/pod — Submit Proof of Delivery
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("dispatch", "write");
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const body = await req.json();

    const result = await DeliveryService.submitPOD({
      shipmentId: id,
      receiverName: body.receiverName,
      otpCode: body.otpCode,
      otpVerified: body.otpVerified ?? true,
      signatureUrl: body.signatureUrl,
      performedBy: guard.session.user.name || guard.session.user.email || "Delivery Staff",
    });

    if (result?.shipment) {
      notifyDelivered({
        phone: result.shipment.senderPhone || result.shipment.receiverPhone,
        awb: result.shipment.awbNumber,
        receiver: result.shipment.receiverName,
        date: new Date().toLocaleDateString("en-IN"),
      }).catch((err) => console.error("[notifyDelivered trigger error]", err));
    }

    return NextResponse.json({ success: true, pod: result.pod });
  } catch (error: unknown) {
    console.error("API Error POST /api/deliveries/[id]/pod:", error);
    const message = error instanceof Error ? error.message : "Failed to submit POD";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
