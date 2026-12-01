import { z } from "zod";

export const ROLE_VALUES = [
  "OWNER",
  "MANAGER",
  "COUNTER_STAFF",
  "DELIVERY_STAFF",
  "ACCOUNTS",
  "READ_ONLY",
  "EMPLOYEE",
  "CUSTOMER",
] as const;

export const RBAC_MODULES = [
  "bookings",
  "customers",
  "finance",
  "reports",
  "dispatch",
  "settings",
  "rates",
  "master-data",
  "employees",
  "audit",
] as const;

export const securityPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("updateRole"),
    userId: z.string().trim().min(1, "userId is required"),
    role: z.enum(ROLE_VALUES),
  }),
  z.object({
    action: z.literal("deactivate"),
    userId: z.string().trim().min(1, "userId is required"),
  }),
  z.object({
    action: z.literal("updatePermission"),
    role: z.enum(ROLE_VALUES),
    module: z.enum(RBAC_MODULES),
    perms: z
      .object({
        canRead: z.boolean().optional(),
        canWrite: z.boolean().optional(),
        canDelete: z.boolean().optional(),
      })
      .refine(
        (p) => p.canRead !== undefined || p.canWrite !== undefined || p.canDelete !== undefined,
        "At least one permission flag must be provided"
      ),
  }),
]);

export const securityPostSchema = z.object({
  action: z.literal("seedPermissions"),
});

export const notificationTemplateUpsertSchema = z.object({
  name: z.string().trim().min(1, "Template name is required"),
  channel: z.enum(["SMS", "WHATSAPP", "EMAIL"]),
  body: z.string().trim().min(1, "Template body is required"),
  subject: z.string().trim().max(200).optional(),
  variables: z.array(z.string()).optional(),
});

export const notificationTemplateUpdateSchema = z.object({
  id: z.string().trim().min(1, "Template id is required"),
  subject: z.string().trim().max(200).optional(),
  body: z.string().trim().min(1).optional(),
  enabled: z.boolean().optional(),
  variables: z.array(z.string()).optional(),
});

export const systemSettingsPatchSchema = z
  .record(z.string().trim().min(1), z.string())
  .refine((obj) => Object.keys(obj).length > 0, "At least one setting key is required");

export const systemSettingsPostSchema = z.object({
  action: z.literal("seed"),
});
