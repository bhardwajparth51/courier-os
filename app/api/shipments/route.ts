import { NextResponse } from "next/server";
import { Prisma, ServiceType, ShipmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ShipmentService } from "@/lib/services/shipment.service";
import { requirePermission, requireSession } from "@/lib/auth-guard";
import { createShipmentSchema, validationErrorResponse } from "@/lib/validation";

// GET /api/shipments — Paginated Search & Multi-Filter List
export async function GET(req: Request) {
  try {
    const authRes = await requireSession();
    if (!authRes.ok) return authRes.response;

    const { session } = authRes;
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status");
    const serviceType = searchParams.get("serviceType");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "15", 10) || 15));
    const skip = (page - 1) * limit;

    let roleWhere: Prisma.ShipmentWhereInput = {};
    if (session.user.role === "CUSTOMER") {
      const customer = await prisma.customer.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      });
      if (!customer) {
        return NextResponse.json({ shipments: [], total: 0, page, limit, pages: 0 });
      }
      roleWhere = { customerId: customer.id };
    } else {
      const perm = await requirePermission("bookings", "read");
      if (!perm.ok) return perm.response;
    }

    const searchWhere: Prisma.ShipmentWhereInput = search
      ? {
          OR: [
            { awbNumber: { contains: search, mode: "insensitive" } },
            { senderName: { contains: search, mode: "insensitive" } },
            { senderPhone: { contains: search, mode: "insensitive" } },
            { receiverName: { contains: search, mode: "insensitive" } },
            { receiverPhone: { contains: search, mode: "insensitive" } },
            { receiverCity: { contains: search, mode: "insensitive" } },
          ],
        }
      : {};

    const statusWhere: Prisma.ShipmentWhereInput =
      status && status !== "ALL" ? { status: status as ShipmentStatus } : {};
    const serviceWhere: Prisma.ShipmentWhereInput =
      serviceType && serviceType !== "ALL" ? { serviceType: serviceType as ServiceType } : {};

    const dateWhere: Prisma.ShipmentWhereInput =
      startDate || endDate
        ? {
            createdAt: {
              ...(startDate ? { gte: new Date(startDate) } : {}),
              ...(endDate ? { lte: new Date(endDate) } : {}),
            },
          }
        : {};

    const where: Prisma.ShipmentWhereInput = {
      ...roleWhere,
      ...searchWhere,
      ...statusWhere,
      ...serviceWhere,
      ...dateWhere,
    };

    const [shipments, total] = await Promise.all([
      prisma.shipment.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          payment: { select: { status: true, method: true } },
          branch: { select: { name: true } },
        },
      }),
      prisma.shipment.count({ where }),
    ]);

    return NextResponse.json({
      shipments,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch (error: unknown) {
    console.error("API Error GET /api/shipments:", error);
    const message = error instanceof Error ? error.message : "Failed to load shipments";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/shipments — Create Shipment
export async function POST(req: Request) {
  try {
    const authRes = await requireSession();
    if (!authRes.ok) return authRes.response;

    const { session } = authRes;
    if (session.user.role !== "CUSTOMER") {
      const perm = await requirePermission("bookings", "write");
      if (!perm.ok) return perm.response;
    }

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = createShipmentSchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    // Derive customerId server-side for CUSTOMER sessions
    let derivedCustomerId: string | undefined;
    if (session.user.role === "CUSTOMER") {
      let customer = await prisma.customer.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      });
      if (!customer) {
        customer = await prisma.customer.create({
          data: {
            userId: session.user.id,
            phone: parsed.data.senderPhone,
            address: parsed.data.senderAddress,
            city: parsed.data.senderCity,
            state: parsed.data.senderState,
            pincode: parsed.data.senderPincode,
          },
          select: { id: true },
        });
      }
      derivedCustomerId = customer.id;
    }

    const result = await ShipmentService.createShipment({
      ...parsed.data,
      customerId: derivedCustomerId,
      performedBy: session.user.name || session.user.email || "Staff Operator",
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    console.error("API Error POST /api/shipments:", error);
    const message = error instanceof Error ? error.message : "Failed to create shipment";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
