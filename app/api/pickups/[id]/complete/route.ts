import { NextResponse } from "next/server";
import { PickupService } from "@/lib/services/pickup.service";
import { requireAnyPermission } from "@/lib/auth-guard";

// POST /api/pickups/[id]/complete — Mark pickup completed/attempted
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireAnyPermission([
      { module: "dispatch", action: "write" },
      { module: "bookings", action: "write" },
    ]);
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const body = await req.json();

    const result = await PickupService.completePickup(id, {
      status: body.status || "COMPLETED",
      remarks: body.remarks,
      employeeName: guard.session.user.name || guard.session.user.email || "Staff",
    });

    return NextResponse.json({ success: true, ...result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to complete pickup";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
