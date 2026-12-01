import { NextResponse } from "next/server";
import { PickupStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PickupService } from "@/lib/services/pickup.service";
import { requireAnyPermission, requireSession } from "@/lib/auth-guard";
import { createPickupSchema, validationErrorResponse } from "@/lib/validation";

// GET /api/pickups — Fetch pickups list
export async function GET(req: Request) {
  try {
    const authRes = await requireSession();
    if (!authRes.ok) return authRes.response;

    const { session } = authRes;
    const where: Prisma.PickupRequestWhereInput = {};

    if (session.user.role === "CUSTOMER") {
      const customer = await prisma.customer.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      });
      if (!customer) {
        return NextResponse.json({ pickups: [] });
      }
      where.customerId = customer.id;
    } else {
      const perm = await requireAnyPermission([
        { module: "bookings", action: "read" },
        { module: "dispatch", action: "read" },
      ]);
      if (!perm.ok) return perm.response;
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const filter = searchParams.get("filter"); // "TODAY", "ASSIGNED", "PENDING", "COMPLETED"

    if (filter === "TODAY") {
      const todayStr = new Date().toISOString().slice(0, 10);
      where.scheduledDate = {
        gte: new Date(todayStr),
        lte: new Date(todayStr + "T23:59:59.999Z"),
      };
    } else if (filter === "ASSIGNED") {
      where.status = "ASSIGNED";
    } else if (filter === "PENDING") {
      where.status = "PENDING";
    } else if (filter === "COMPLETED") {
      where.status = "COMPLETED";
    }

    if (status && status !== "ALL") {
      where.status = status as PickupStatus;
    }

    const pickups = await prisma.pickupRequest.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { attempts: { orderBy: { createdAt: "desc" } } },
    });

    return NextResponse.json({ pickups });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch pickups";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/pickups — Create Pickup Request
export async function POST(req: Request) {
  try {
    const authRes = await requireSession();
    if (!authRes.ok) return authRes.response;

    const { session } = authRes;
    if (session.user.role !== "CUSTOMER") {
      const perm = await requireAnyPermission([
        { module: "bookings", action: "write" },
        { module: "dispatch", action: "write" },
      ]);
      if (!perm.ok) return perm.response;
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = createPickupSchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    let customerId = parsed.data.customerId;
    if (session.user.role === "CUSTOMER") {
      const customer = await prisma.customer.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      });
      customerId = customer?.id;
    }

    const pickup = await PickupService.createPickupRequest({
      ...parsed.data,
      customerId,
    });
    return NextResponse.json({ pickup }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create pickup request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
