import { z } from "zod";
import { SERVICE_TYPES } from "@/lib/validation/shipment";

export const calculateRateSchema = z.object({
  originPincode: z.string().trim().min(3, "Origin pincode is required").max(12),
  destPincode: z.string().trim().min(3, "Destination pincode is required").max(12),
  serviceCode: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(z.enum(SERVICE_TYPES)),
  weightGrams: z.coerce.number().positive("weightGrams must be positive").max(5_000_000),
  length: z.coerce.number().min(0).max(500).optional(),
  width: z.coerce.number().min(0).max(500).optional(),
  height: z.coerce.number().min(0).max(500).optional(),
  declaredValue: z.coerce.number().min(0).optional().default(0),
  codAmount: z.coerce.number().min(0).optional().default(0),
  packagingTypeId: z.string().trim().min(1).optional(),
  isODA: z.boolean().optional().default(false),
  hasInsurance: z.boolean().optional().default(false),
});

export type CalculateRateInput = z.infer<typeof calculateRateSchema>;
