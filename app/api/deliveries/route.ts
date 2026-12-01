import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { DeliveryService } from "@/lib/services/delivery.service";
import { requirePermission } from "@/lib/auth-guard";

// GET /api/deliveries — Fetch delivery runs
export async function GET() {
  try {
    const guard = await requirePermission("dispatch", "read");
    if (!guard.ok) return guard.response;

    const runs = await prisma.deliveryRun.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        runShipments: true,
      },
    });

    return NextResponse.json({ runs });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch delivery runs";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/deliveries — Create delivery run
export async function POST(req: Request) {
  try {
    const guard = await requirePermission("dispatch", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const run = await DeliveryService.createDeliveryRun(body);

    return NextResponse.json({ run }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create delivery run";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
