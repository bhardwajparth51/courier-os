import { NextResponse } from "next/server";
import { DispatchService } from "@/lib/services/dispatch.service";
import { requirePermission } from "@/lib/auth-guard";

// POST /api/bags/[id]/seal — Seal & Lock Bag + Generate Manifest
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requirePermission("dispatch", "write");
    if (!guard.ok) return guard.response;

    const { id } = await params;
    const body = await req.json();

    if (!body.sealNumber) {
      return NextResponse.json({ error: "Seal Number is required to seal bag." }, { status: 400 });
    }

    const result = await DispatchService.sealAndLockBag(
      id,
      body.sealNumber,
      guard.session.user.name || guard.session.user.email || "Operator"
    );

    return NextResponse.json({ success: true, ...result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to seal bag";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
