import { NextResponse } from "next/server";
import { PickupService } from "@/lib/services/pickup.service";
import { requireAnyPermission } from "@/lib/auth-guard";

// PATCH /api/pickups/[id]/assign — Assign staff to pickup
export async function PATCH(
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

    const pickup = await PickupService.assignEmployee(
      id,
      body.employeeId,
      guard.session.user.name || guard.session.user.email || "Manager"
    );

    return NextResponse.json({ success: true, pickup });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to assign pickup";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
