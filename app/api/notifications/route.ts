import { NextRequest, NextResponse } from "next/server";
import { NotificationCategory, NotificationPriority, Role } from "@prisma/client";
import {
  getInAppNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  archiveNotification,
  createInAppNotification,
} from "@/lib/services/notification.service";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireSession } from "@/lib/auth-guard";
import {
  createNotificationSchema,
  patchNotificationSchema,
  validationErrorResponse,
} from "@/lib/validation";

// GET /api/notifications?category=OPERATIONS&isRead=false
export async function GET(req: NextRequest) {
  try {
    const guard = await requireSession();
    if (!guard.ok) return guard.response;

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") as NotificationCategory | undefined;
    const isRead =
      searchParams.get("isRead") === "true"
        ? true
        : searchParams.get("isRead") === "false"
        ? false
        : undefined;
    const requestedRole = searchParams.get("role") as Role | undefined;

    const effectiveRole =
      guard.session.user.role === "OWNER" && requestedRole
        ? requestedRole
        : guard.session.user.role;

    const data = await getInAppNotifications({
      userId: guard.session.user.id,
      category: category || undefined,
      isRead,
      role: effectiveRole,
      limit: 100,
    });

    return NextResponse.json(data);
  } catch (err: unknown) {
    console.error("[notifications GET]", err);
    const message = err instanceof Error ? err.message : "Failed to fetch notifications";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH /api/notifications
export async function PATCH(req: NextRequest) {
  try {
    const guard = await requireSession();
    if (!guard.ok) return guard.response;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = patchNotificationSchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    const body = parsed.data;
    const { session } = guard;

    if (body.action === "markAllRead") {
      const targetUserId = session.user.role === "OWNER" ? body.userId ?? session.user.id : session.user.id;
      const targetRole = session.user.role === "OWNER" ? body.role ?? session.user.role : session.user.role;
      await markAllNotificationsAsRead(targetUserId, targetRole);
      return NextResponse.json({ ok: true });
    }

    if (session.user.role !== "OWNER") {
      const existing = await prisma.notification.findUnique({
        where: { id: body.id },
        select: { userId: true, role: true },
      });
      if (!existing) {
        return NextResponse.json({ error: "Notification not found" }, { status: 404 });
      }
      const isRecipient =
        existing.userId === session.user.id ||
        existing.role === session.user.role ||
        (existing.userId === null && existing.role === null);
      if (!isRecipient) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    if (body.action === "archive") {
      await archiveNotification(body.id);
      return NextResponse.json({ ok: true });
    }

    const notification = await markNotificationAsRead(body.id);
    return NextResponse.json({ notification });
  } catch (err: unknown) {
    console.error("[notifications PATCH]", err);
    const message = err instanceof Error ? err.message : "Failed to update notification";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/notifications -> Create custom alert
export async function POST(req: NextRequest) {
  try {
    const guard = await requirePermission("settings", "write");
    if (!guard.ok) return guard.response;

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = createNotificationSchema.safeParse(rawBody);
    if (!parsed.success) {
      return validationErrorResponse(parsed.error);
    }

    const body = parsed.data;
    const notification = await createInAppNotification({
      userId: body.userId,
      role: body.role,
      category: body.category as NotificationCategory,
      priority: body.priority as NotificationPriority,
      title: body.title,
      message: body.message,
      link: body.link,
    });

    return NextResponse.json({ notification });
  } catch (err: unknown) {
    console.error("[notifications POST]", err);
    const message = err instanceof Error ? err.message : "Failed to create notification";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
