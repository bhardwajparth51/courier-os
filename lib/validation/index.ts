import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export * from "./shipment";
export * from "./rate";
export * from "./settings";
export * from "./customer";
export * from "./pickup";
export * from "./notification";

export function validationErrorResponse(error: ZodError) {
  return NextResponse.json(
    {
      error: "Validation failed",
      details: error.flatten().fieldErrors,
      issues: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    },
    { status: 400 }
  );
}
