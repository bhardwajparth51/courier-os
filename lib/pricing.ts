// CourierOS — Unified Pricing & Surcharge Calculation Engine
import { ServiceType, ParcelType, PaymentMethod } from "@prisma/client";

export interface SurchargeRates {
  fuelSurchargePct: number;
  odaChargeFlat: number;
  codChargePct: number;
  codChargeMin: number;
  insurancePct: number;
  insuranceMin: number;
  gstPct: number;
}

export const DEFAULT_SURCHARGE_RATES: SurchargeRates = {
  fuelSurchargePct: 0,
  odaChargeFlat: 0,
  codChargePct: 1.5,
  codChargeMin: 30,
  insurancePct: 2.0,
  insuranceMin: 25,
  gstPct: 18,
};

export interface CalculatePricingInput {
  weight: number; // in kg
  length?: number; // cm
  width?: number; // cm
  height?: number; // cm
  parcelType?: ParcelType;
  zone?: "INTRA_CITY" | "REGIONAL" | "NATIONAL" | "METRO" | "INTERNATIONAL";
  serviceType: ServiceType;
  hasInsurance?: boolean;
  declaredValue?: number;
  paymentMethod?: PaymentMethod;
  codAmount?: number;
  surcharges?: Partial<SurchargeRates>;
}

export interface PricingBreakdown {
  subtotal: number;
  baseCharge: number;
  weightCharge: number;
  distanceCharge: number;
  fuelSurcharge: number;
  insuranceCharge: number;
  codCharge: number;
  tax: number; // GST (default 18%)
  total: number;
  volumetricWeight: number;
  billableWeight: number;
}

// 1. Calculate Volumetric Weight (L * W * H) / 5000
export function calculateVolumetricWeight(length = 0, width = 0, height = 0): number {
  if (!length || !width || !height || length <= 0 || width <= 0 || height <= 0) return 0;
  return Math.round(((length * width * height) / 5000) * 100) / 100;
}

// 2. Base Charge per Service Type
export function calculateBaseCharge(serviceType: ServiceType): number {
  switch (serviceType) {
    case "EXPRESS":
      return 120;
    case "STANDARD":
      return 60;
    case "SURFACE":
      return 45;
    case "INTERNATIONAL":
      return 850;
    default:
      return 60;
  }
}

// 3. Weight Charge based on billable weight (max of dead weight & volumetric)
export function calculateWeightCharge(billableWeight: number, serviceType: ServiceType): number {
  const ratePerKg = serviceType === "EXPRESS" ? 35 : serviceType === "INTERNATIONAL" ? 400 : 20;
  const extraWeight = Math.max(0, billableWeight - 0.5); // 0.5kg included in base
  return Math.round(extraWeight * ratePerKg);
}

// 4. Distance Zone Multiplier/Charge
export function calculateDistanceCharge(zone: string = "NATIONAL"): number {
  switch (zone) {
    case "INTRA_CITY":
      return 15;
    case "REGIONAL":
      return 35;
    case "METRO":
      return 55;
    case "NATIONAL":
      return 75;
    case "INTERNATIONAL":
      return 450;
    default:
      return 50;
  }
}

// 5. Fuel Surcharge (% of freight)
export function calculateFuelSurcharge(
  freightBase: number,
  fuelSurchargePct = DEFAULT_SURCHARGE_RATES.fuelSurchargePct
): number {
  if (!fuelSurchargePct || fuelSurchargePct <= 0 || freightBase <= 0) return 0;
  return Math.round(freightBase * (fuelSurchargePct / 100));
}

// 6. Insurance Charge (default 2% of declared value, min ₹25)
export function calculateInsuranceCharge(
  hasInsurance = false,
  declaredValue = 0,
  insurancePct = DEFAULT_SURCHARGE_RATES.insurancePct,
  insuranceMin = DEFAULT_SURCHARGE_RATES.insuranceMin
): number {
  if (!hasInsurance || !declaredValue || declaredValue <= 0) return 0;
  return Math.max(insuranceMin, Math.round(declaredValue * (insurancePct / 100)));
}

// 7. COD Handling Charge (default 1.5% of COD amount, min ₹30)
export function calculateCodCharge(
  paymentMethod?: PaymentMethod,
  codAmount = 0,
  codChargePct = DEFAULT_SURCHARGE_RATES.codChargePct,
  codChargeMin = DEFAULT_SURCHARGE_RATES.codChargeMin
): number {
  if (paymentMethod !== "COD" || !codAmount || codAmount <= 0) return 0;
  return Math.max(codChargeMin, Math.round(codAmount * (codChargePct / 100)));
}

// 8. Calculate GST Tax (default 18%)
export function calculateGST(subtotal: number, gstPct = DEFAULT_SURCHARGE_RATES.gstPct): number {
  return Math.round(subtotal * (gstPct / 100));
}

// 9. Main Pricing Compositor
export function calculateShipmentPrice(input: CalculatePricingInput): PricingBreakdown {
  const rates: SurchargeRates = {
    ...DEFAULT_SURCHARGE_RATES,
    ...input.surcharges,
  };

  const deadWeight = Math.max(0.1, input.weight || 0.5);
  const volumetricWeight = calculateVolumetricWeight(input.length, input.width, input.height);
  const billableWeight = Math.max(deadWeight, volumetricWeight);

  const baseCharge = calculateBaseCharge(input.serviceType);
  const weightCharge = calculateWeightCharge(billableWeight, input.serviceType);
  const distanceCharge = calculateDistanceCharge(
    input.zone || (input.serviceType === "INTERNATIONAL" ? "INTERNATIONAL" : "NATIONAL")
  );
  const fuelSurcharge = calculateFuelSurcharge(
    baseCharge + weightCharge + distanceCharge,
    rates.fuelSurchargePct
  );
  const insuranceCharge = calculateInsuranceCharge(
    input.hasInsurance,
    input.declaredValue,
    rates.insurancePct,
    rates.insuranceMin
  );
  const codCharge = calculateCodCharge(
    input.paymentMethod,
    input.codAmount,
    rates.codChargePct,
    rates.codChargeMin
  );

  const subtotal =
    baseCharge + weightCharge + distanceCharge + fuelSurcharge + insuranceCharge + codCharge;
  const tax = calculateGST(subtotal, rates.gstPct);
  const total = subtotal + tax;

  return {
    subtotal,
    baseCharge,
    weightCharge,
    distanceCharge,
    fuelSurcharge,
    insuranceCharge,
    codCharge,
    tax,
    total,
    volumetricWeight,
    billableWeight,
  };
}
