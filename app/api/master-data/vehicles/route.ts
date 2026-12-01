import { NextRequest, NextResponse } from "next/server";
import {
  getVehicleTypes,
  createVehicleType,
  updateVehicleType,
  getPackagingTypes,
  createPackagingType,
  updatePackagingType,
} from "@/lib/services/master-data.service";
import { requirePermission } from "@/lib/auth-guard";

export async function GET(req: NextRequest) {
  try {
    const guard = await requirePermission("master-data", "read");
    if (!guard.ok) return guard.response;

    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");

    if (type === "packaging") {
      const items = await getPackagingTypes();
      return NextResponse.json({ packaging: items });
    }

    const vehicles = await getVehicleTypes();
    return NextResponse.json({ vehicles });
  } catch (err: unknown) {
    console.error("[vehicles GET]", err);
    const message = err instanceof Error ? err.message : "Failed to load vehicles";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requirePermission("master-data", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();

    if (body.type === "packaging") {
      const { type: _type, ...data } = body;
      void _type;
      const item = await createPackagingType(data);
      return NextResponse.json({ item });
    }

    const { type: _type, ...data } = body;
    void _type;
    const vehicle = await createVehicleType(data);
    return NextResponse.json({ vehicle });
  } catch (err: unknown) {
    console.error("[vehicles POST]", err);
    const message = err instanceof Error ? err.message : "Failed to create vehicle/packaging";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const guard = await requirePermission("master-data", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const { id, entityType, ...data } = body;

    if (entityType === "packaging") {
      const item = await updatePackagingType(id, data);
      return NextResponse.json({ item });
    }

    const vehicle = await updateVehicleType(id, data);
    return NextResponse.json({ vehicle });
  } catch (err: unknown) {
    console.error("[vehicles PATCH]", err);
    const message = err instanceof Error ? err.message : "Failed to update vehicle/packaging";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
