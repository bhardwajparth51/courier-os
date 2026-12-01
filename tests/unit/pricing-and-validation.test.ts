import { describe, it, expect } from "vitest";
import {
  calculateVolumetricWeight,
  calculateInsuranceCharge,
  calculateCodCharge,
  calculateGST,
  calculateShipmentPrice,
} from "@/lib/pricing";
import {
  createShipmentSchema,
  updateShipmentStatusSchema,
  calculateRateSchema,
  securityPatchSchema,
} from "@/lib/validation";

describe("Pricing Calculation Engine (lib/pricing.ts)", () => {
  it("computes volumetric weight as (L * W * H) / 5000 rounded to 2 decimals", () => {
    expect(calculateVolumetricWeight(50, 40, 30)).toBe(12);
    expect(calculateVolumetricWeight(25, 20, 15)).toBe(1.5);
    expect(calculateVolumetricWeight(0, 20, 15)).toBe(0);
  });

  it("uses volumetric weight when it exceeds dead weight", () => {
    const result = calculateShipmentPrice({
      weight: 1.0,
      length: 50,
      width: 40,
      height: 30, // 12 kg volumetric
      serviceType: "STANDARD",
      zone: "NATIONAL",
    });

    expect(result.volumetricWeight).toBe(12);
    expect(result.billableWeight).toBe(12);
    // Standard base (60) + (12 - 0.5)*20 (230) + national distance (75) = 365
    expect(result.baseCharge).toBe(60);
    expect(result.weightCharge).toBe(230);
    expect(result.distanceCharge).toBe(75);
    expect(result.subtotal).toBe(365);
    expect(result.tax).toBe(66); // Math.round(365 * 0.18)
    expect(result.total).toBe(431);
  });

  it("uses dead weight when it exceeds volumetric weight and floors at 0.1 kg", () => {
    const heavy = calculateShipmentPrice({
      weight: 5.0,
      length: 10,
      width: 10,
      height: 10, // 0.2 kg volumetric
      serviceType: "EXPRESS",
      zone: "METRO",
    });

    expect(heavy.volumetricWeight).toBe(0.2);
    expect(heavy.billableWeight).toBe(5);
    // Express base (120) + (5 - 0.5)*35 = 120 + 158 = 278 + 55 = 333
    expect(heavy.weightCharge).toBe(158);
    expect(heavy.subtotal).toBe(333);

    const floorWeight = calculateShipmentPrice({
      weight: 0.01,
      serviceType: "SURFACE",
      zone: "INTRA_CITY",
    });
    expect(floorWeight.billableWeight).toBe(0.1);
  });

  it("enforces insurance minimum (₹25) and 2% rate", () => {
    expect(calculateInsuranceCharge(false, 10000)).toBe(0);
    expect(calculateInsuranceCharge(true, 0)).toBe(0);
    expect(calculateInsuranceCharge(true, 500)).toBe(25); // 2% of 500 = 10 -> min ₹25
    expect(calculateInsuranceCharge(true, 5000)).toBe(100); // 2% of 5000 = 100
  });

  it("enforces COD minimum (₹30) and 1.5% rate only for COD method", () => {
    expect(calculateCodCharge("CASH", 5000)).toBe(0);
    expect(calculateCodCharge("COD", 0)).toBe(0);
    expect(calculateCodCharge("COD", 1000)).toBe(30); // 1.5% of 1000 = 15 -> min ₹30
    expect(calculateCodCharge("COD", 4000)).toBe(60); // 1.5% of 4000 = 60
  });

  it("rounds GST at 18% and supports custom surcharge overrides", () => {
    expect(calculateGST(101)).toBe(18); // 18.18 -> 18
    expect(calculateGST(103)).toBe(19); // 18.54 -> 19

    const withSurcharges = calculateShipmentPrice({
      weight: 2,
      serviceType: "STANDARD",
      zone: "NATIONAL",
      hasInsurance: true,
      declaredValue: 5000,
      paymentMethod: "COD",
      codAmount: 2000,
      surcharges: {
        fuelSurchargePct: 10,
      },
    });
    // base 60 + weight (1.5*20=30) + dist 75 = 165; fuel 10% = 17; ins = 100; cod = 30
    expect(withSurcharges.fuelSurcharge).toBe(17);
    expect(withSurcharges.insuranceCharge).toBe(100);
    expect(withSurcharges.codCharge).toBe(30);
    expect(withSurcharges.subtotal).toBe(312);
    expect(withSurcharges.tax).toBe(56);
    expect(withSurcharges.total).toBe(368);
  });
});

describe("Zod Request Validation Schemas (lib/validation)", () => {
  it("validates createShipmentSchema payloads", () => {
    const valid = createShipmentSchema.safeParse({
      senderName: "Anil Joshi",
      senderPhone: "9822012345",
      senderAddress: "12 MG Road",
      senderCity: "Pune",
      receiverName: "Priya Sharma",
      receiverPhone: "9811098765",
      receiverAddress: "45 Park Street",
      receiverCity: "Delhi",
      weight: 2.5,
      serviceType: "EXPRESS",
      paymentMethod: "UPI",
    });
    expect(valid.success).toBe(true);

    const invalid = createShipmentSchema.safeParse({
      senderName: "",
      weight: -2,
      serviceType: "UNKNOWN_TIER",
    });
    expect(invalid.success).toBe(false);
    if (!invalid.success) {
      expect(invalid.error.issues.length).toBeGreaterThan(0);
    }
  });

  it("validates updateShipmentStatusSchema for simulation and manual status", () => {
    expect(updateShipmentStatusSchema.safeParse({ simulate: true }).success).toBe(true);
    expect(
      updateShipmentStatusSchema.safeParse({
        status: "OUT_FOR_DELIVERY",
        location: "Pune Hub",
      }).success
    ).toBe(true);
    expect(updateShipmentStatusSchema.safeParse({ status: "INVALID_STATUS" }).success).toBe(false);
  });

  it("validates calculateRateSchema and normalizes serviceCode", () => {
    const parsed = calculateRateSchema.safeParse({
      originPincode: "411001",
      destPincode: "110001",
      serviceCode: "express",
      weightGrams: 1500,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.serviceCode).toBe("EXPRESS");
    }

    expect(
      calculateRateSchema.safeParse({
        originPincode: "411001",
        destPincode: "110001",
        serviceCode: "EXPRESS",
        weightGrams: 0,
      }).success
    ).toBe(false);
  });

  it("validates securityPatchSchema discriminated actions", () => {
    expect(
      securityPatchSchema.safeParse({
        action: "updateRole",
        userId: "user-1",
        role: "MANAGER",
      }).success
    ).toBe(true);

    expect(
      securityPatchSchema.safeParse({
        action: "updatePermission",
        role: "ACCOUNTS",
        module: "finance",
        perms: { canRead: true, canWrite: true },
      }).success
    ).toBe(true);

    expect(
      securityPatchSchema.safeParse({
        action: "updateRole",
        userId: "user-1",
        role: "SUPERADMIN",
      }).success
    ).toBe(false);
  });
});
