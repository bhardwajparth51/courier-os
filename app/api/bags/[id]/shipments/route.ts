import { NextResponse } from "next/server";
import { DispatchService } from "@/lib/services/dispatch.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/bags/[id]/shipments — Add shipment AWB into bag
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("dispatch", "write");
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const body = await req.json();

    const result = await DispatchService.addShipmentToBag(id, body.awbNumber);
    return NextResponse.json({ success: true, ...result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to add shipment to bag";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
