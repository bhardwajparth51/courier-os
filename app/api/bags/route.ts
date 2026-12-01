import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DispatchService } from "@/lib/services/dispatch.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/bags — Fetch courier bags
export async function GET() {
  try {
    const guard = await requirePermission("dispatch", "read");
    if (!guard.ok) return guard.response;

    const bags = await prisma.courierBag.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        bagShipments: true,
        manifest: true,
      },
    });

    return NextResponse.json({ bags });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch courier bags";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/bags — Create new courier bag
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("dispatch", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const bag = await DispatchService.createCourierBag({
      ...body,
      handledBy: guard.session.user.name || guard.session.user.email || "Operator",
    });

    return NextResponse.json({ bag }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create courier bag";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
