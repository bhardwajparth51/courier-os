import { z } from "zod";

export const createPickupSchema = z.object({
  senderName: z.string().trim().min(1, "Sender name is required").max(120),
  senderPhone: z.string().trim().min(5, "Valid phone number is required").max(20),
  address: z.string().trim().min(1, "Pickup address is required").max(500),
  city: z.string().trim().min(1, "City is required").max(100),
  pincode: z.string().trim().min(3, "Pincode is required").max(12),
  scheduledDate: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(new Date(val).getTime()), "Invalid scheduled date")
    .optional(),
  preferredTime: z.string().trim().min(1).max(100).optional(),
  customerId: z.string().trim().min(1).optional(),
  remarks: z.string().trim().max(500).optional(),
});

export type CreatePickupInput = z.infer<typeof createPickupSchema>;
