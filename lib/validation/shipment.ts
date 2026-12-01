import { z } from "zod";

export const SERVICE_TYPES = ["EXPRESS", "STANDARD", "SURFACE", "INTERNATIONAL"] as const;
export const PARCEL_TYPES = ["DOCUMENT", "PARCEL", "HEAVY_CARGO", "FRAGILE", "LIQUID"] as const;
export const PAYMENT_METHODS = ["CASH", "UPI", "CARD", "COD"] as const;
export const SHIPMENT_STATUSES = [
  "BOOKED",
  "AWAITING_PICKUP",
  "COLLECTED",
  "ORIGIN_HUB",
  "REGIONAL_HUB",
  "SORTING_CENTER",
  "DESTINATION_HUB",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "RTO",
] as const;

export const createShipmentSchema = z.object({
  senderName: z.string().trim().min(1, "Sender name is required"),
  senderPhone: z.string().trim().min(5, "Valid sender phone is required"),
  senderAddress: z.string().trim().min(1, "Sender address is required"),
  senderCity: z.string().trim().min(1, "Sender city is required").default("Pune"),
  senderState: z.string().trim().default("Maharashtra"),
  senderPincode: z.string().trim().default("411001"),

  receiverName: z.string().trim().min(1, "Receiver name is required"),
  receiverPhone: z.string().trim().min(5, "Valid receiver phone is required"),
  receiverAddress: z.string().trim().min(1, "Receiver address is required"),
  receiverCity: z.string().trim().min(1, "Receiver city is required"),
  receiverState: z.string().trim().default(""),
  receiverPincode: z.string().trim().default(""),

  parcelType: z.enum(PARCEL_TYPES).default("PARCEL"),
  weight: z.coerce.number().positive("Weight must be greater than 0").max(5000),
  length: z.coerce.number().min(0).max(500).optional(),
  width: z.coerce.number().min(0).max(500).optional(),
  height: z.coerce.number().min(0).max(500).optional(),
  declaredValue: z.coerce.number().min(0).optional().default(0),
  hasInsurance: z.boolean().optional().default(false),
  description: z.string().trim().max(500).optional(),

  serviceType: z.enum(SERVICE_TYPES).default("STANDARD"),
  paymentMethod: z.enum(PAYMENT_METHODS).default("CASH"),
  codAmount: z.coerce.number().min(0).optional().default(0),
});

export const updateShipmentStatusSchema = z.union([
  z.object({
    simulate: z.literal(true),
  }),
  z.object({
    simulate: z.literal(false).optional(),
    status: z.enum(SHIPMENT_STATUSES),
    location: z.string().trim().max(200).optional(),
    description: z.string().trim().max(500).optional(),
  }),
]);

export type CreateShipmentInput = z.infer<typeof createShipmentSchema>;
export type UpdateShipmentStatusInput = z.infer<typeof updateShipmentStatusSchema>;
