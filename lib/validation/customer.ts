import { z } from "zod";

export const createAddressSchema = z.object({
  label: z.string().trim().min(1, "Address label is required").max(50),
  contactPerson: z.string().trim().max(100).optional(),
  phone: z.string().trim().min(5, "Valid phone number is required").max(20),
  address: z.string().trim().min(1, "Street address is required").max(500),
  city: z.string().trim().min(1, "City is required").max(100),
  state: z.string().trim().min(1, "State is required").max(100).default("Maharashtra"),
  pincode: z.string().trim().min(3, "Pincode is required").max(12),
  isDefault: z.boolean().optional().default(false),
});

export type CreateAddressInput = z.infer<typeof createAddressSchema>;
