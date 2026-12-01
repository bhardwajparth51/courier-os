import { NextRequest, NextResponse } from "next/server";
import { getAuditLogs } from "@/lib/services/settings.service";
import { requirePermission } from "@/lib/auth-guard";

export async function GET(req: NextRequest) {
  const guard = await requirePermission("audit", "read");
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const fromRaw = searchParams.get("from");
  const toRaw = searchParams.get("to");
  const from = fromRaw ? new Date(fromRaw) : undefined;
  const to = toRaw ? new Date(toRaw) : undefined;

  if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
    return NextResponse.json({ error: "Invalid date filter" }, { status: 400 });
  }

  const limitParam = searchParams.get("limit");
  const pageParam = searchParams.get("page");

  const logs = await getAuditLogs({
    entity: searchParams.get("entity") ?? undefined,
    entityId: searchParams.get("entityId") ?? undefined,
    userId: searchParams.get("userId") ?? undefined,
    action: searchParams.get("action") ?? undefined,
    from,
    to,
    limit: limitParam ? Math.max(1, Math.min(200, Number(limitParam) || 50)) : 50,
    page: pageParam ? Math.max(1, Number(pageParam) || 1) : 1,
  });
  return NextResponse.json(logs);
}
