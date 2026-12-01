import { z } from "zod";
import { ROLE_VALUES } from "@/lib/validation/settings";

export const NOTIFICATION_CATEGORIES = [
  "OPERATIONS",
  "FINANCE",
  "CRM",
  "SECURITY",
  "SYSTEM",
] as const;

export const NOTIFICATION_PRIORITIES = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
] as const;

export const patchNotificationSchema = z.union([
  z.object({
    action: z.literal("markAllRead"),
    userId: z.string().trim().min(1).optional(),
    role: z.enum(ROLE_VALUES).optional(),
  }),
  z.object({
    action: z.literal("archive"),
    id: z.string().trim().min(1, "Notification id is required"),
  }),
  z.object({
    action: z.literal("markRead").optional(),
    id: z.string().trim().min(1, "Notification id is required"),
  }),
]);

export const createNotificationSchema = z.object({
  userId: z.string().trim().min(1).optional(),
  role: z.enum(ROLE_VALUES).optional(),
  category: z.enum(NOTIFICATION_CATEGORIES).optional(),
  priority: z.enum(NOTIFICATION_PRIORITIES).optional(),
  title: z.string().trim().min(1, "Title is required").max(200),
  message: z.string().trim().min(1, "Message is required").max(2000),
  link: z.string().trim().max(500).optional(),
});

export type PatchNotificationInput = z.infer<typeof patchNotificationSchema>;
export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
