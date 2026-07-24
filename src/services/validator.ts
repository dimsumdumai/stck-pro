import type { ProcessSTCKResult } from "./processSTCK";

export interface PageValidation {
  fileName: string;
  totalUnit: number;
  expectedUnit: number;
  missingUnit: number;
  status: "success" | "warning";
  message: string;
}

export interface ValidationResult {
  pages: PageValidation[];

  totalFile: number;

  totalVehicle: number;

  totalMissing: number;

  totalValid: number;
}

export function validateBatch(
  pages: ProcessSTCKResult[]
): ValidationResult {

  const result: ValidationResult = {

    pages: [],

    totalFile: pages.length,

    totalVehicle: 0,

    totalMissing: 0,

    totalValid: 0,

  };

  for (const page of pages) {

    const expectedUnit = 30;

    const missingUnit = Math.max(
      0,
      expectedUnit - page.totalUnit
    );

    const status =
      missingUnit === 0
        ? "success"
        : "warning";

    const message =
      missingUnit === 0
        ? "OK"
        : `Kurang ${missingUnit} kendaraan`;

    result.pages.push({

      fileName: page.fileName,

      totalUnit: page.totalUnit,

      expectedUnit,

      missingUnit,

      status,

      message,

    });

    result.totalVehicle += page.totalUnit;

    result.totalMissing += missingUnit;

  }

  result.totalValid =
    result.totalVehicle;

  return result;
}