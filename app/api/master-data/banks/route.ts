import { NextRequest, NextResponse } from "next/server";
import { getBanks, createBank, updateBank, deleteBank } from "@/lib/services/master-data.service";
import { requirePermission } from "@/lib/auth-guard";

export async function GET() {
  try {
    const guard = await requirePermission("master-data", "read");
    if (!guard.ok) return guard.response;

    const banks = await getBanks();
    return NextResponse.json({ banks });
  } catch (err: unknown) {
    console.error("[banks GET]", err);
    const message = err instanceof Error ? err.message : "Failed to fetch banks";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const guard = await requirePermission("master-data", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const bank = await createBank(body);
    return NextResponse.json({ bank });
  } catch (err: unknown) {
    console.error("[banks POST]", err);
    const message = err instanceof Error ? err.message : "Failed to create bank";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const guard = await requirePermission("master-data", "write");
    if (!guard.ok) return guard.response;

    const body = await req.json();
    const { id, ...data } = body;
    const bank = await updateBank(id, data);
    return NextResponse.json({ bank });
  } catch (err: unknown) {
    console.error("[banks PATCH]", err);
    const message = err instanceof Error ? err.message : "Failed to update bank";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const guard = await requirePermission("master-data", "write");
    if (!guard.ok) return guard.response;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await deleteBank(id);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    console.error("[banks DELETE]", err);
    const message = err instanceof Error ? err.message : "Failed to delete bank";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
