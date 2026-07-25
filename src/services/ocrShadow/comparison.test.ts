import { describe, expect, it } from "vitest";

import { parseJenisKendaraan } from "../parser";
import {
  createShadowComparisonReport,
  createShadowFailedReport,
} from "./comparison";

const baseContext = {
  id: "shadow-report-1",
  timestamp: "2026-07-25T08:00:00.000Z",
  filename: "scan-stck.png",
  imageDimensions: {
    width: 1440,
    height: 900,
  },
  productionOcrDurationMs: 1100,
  shadowRoiDetectionDurationMs: 18,
  shadowOcrDurationMs: 2900,
  roiBounds: {
    x: 10,
    y: 150,
    width: 1000,
    height: 540,
    padding: {
      x: 8,
      top: 12,
      bottom: 16,
    },
  },
};

describe("OCR shadow comparison", () => {
  it("menandai hasil identik sebagai same", () => {
    const raw = [
      "65 PEMILIK MOBIL PENUMPANG MINIBUS",
      "66 PEMILIK MOBIL PENUMPANG MINIBUS",
    ].join("\n");
    const parserResult = parseJenisKendaraan(raw, []);
    const report = createShadowComparisonReport(
      parserResult,
      parserResult,
      {
        ...baseContext,
        productionRawOcr: raw,
        shadowRawOcr: raw,
        includeRawOcrInMemory: false,
      },
    );

    expect(report.status).toBe("same");
    expect(report.recordsOnlyInProduction).toEqual([]);
    expect(report.recordsOnlyInShadow).toEqual([]);
    expect(report.categoryDisagreements).toEqual([]);
    expect(report.debugRawOcr).toBeUndefined();
  });

  it("mencatat category disagreement untuk nomor yang sama", () => {
    const productionRaw =
      "49 PEMILIK MOBIL PENUMPANG MINIBUS";
    const shadowRaw = "49 PEMILIK MOBIL BARANG PICK UP";
    const report = createShadowComparisonReport(
      parseJenisKendaraan(productionRaw, []),
      parseJenisKendaraan(shadowRaw, []),
      {
        ...baseContext,
        productionRawOcr: productionRaw,
        shadowRawOcr: shadowRaw,
        includeRawOcrInMemory: false,
      },
    );

    expect(report.status).toBe("disagreement");
    expect(report.categoryDisagreements).toEqual([
      {
        nomor: 49,
        production: "DP",
        shadow: "F",
      },
    ]);
  });

  it("merekam fixture regresi layout tanpa mengubah hasil produksi", () => {
    const productionRaw = [
      "11 PEMILIK MOBIL BARANG PICK UP",
      "49 PEMILIK MOBIL PENUMPANG MINIBUS",
      "91 PEMILIK MOBIL BARANG PICK UP",
      "121 PEMILIK MOBIL PENUMPANG MINIBUS",
    ].join("\n");
    const shadowRaw = [
      "115637699 PEMILIK MOBIL BARANG PICK UP",
      "43 PEMILIK MOBIL PENUMPANG MINIBUS",
      "PEMILIK BARIS 91 MOBIL BARANG PICK UP",
      "i=l PEMILIK MOBIL PENUMPANG MINIBUS",
      "65 PEMILIK MOBIL PENUMPANG MINIBUS",
      "66 PEMILIK MOBIL PENUMPANG MINIBUS",
      "93 PEMILIK MOBIL BARANG PICK UP",
    ].join("\n");
    const productionResult = parseJenisKendaraan(
      productionRaw,
      [],
    );
    const productionSnapshot = structuredClone(
      productionResult,
    );
    const report = createShadowComparisonReport(
      productionResult,
      parseJenisKendaraan(shadowRaw, []),
      {
        ...baseContext,
        productionRawOcr: productionRaw,
        shadowRawOcr: shadowRaw,
        includeRawOcrInMemory: true,
      },
    );

    expect(report.status).toBe("disagreement");
    expect(report.recordsOnlyInProduction).toEqual([
      11, 49, 91, 121,
    ]);
    expect(report.recordsOnlyInShadow).toEqual([
      115637699, 43, 65, 66, 93,
    ]);
    expect(report.shadow?.recordNumbers).toEqual([
      115637699, 43, 65, 66, 93,
    ]);
    expect(report.shadow?.categories).toEqual(
      expect.arrayContaining([
        {
          nomor: 65,
          category: "DP",
        },
        {
          nomor: 66,
          category: "DP",
        },
        {
          nomor: 93,
          category: "F",
        },
      ]),
    );
    expect(report.debugRawOcr?.shadow).toContain(
      "BARIS 91 MOBIL BARANG",
    );
    expect(report.debugRawOcr?.shadow).toContain(
      "i=l PEMILIK MOBIL PENUMPANG",
    );
    expect(productionResult).toEqual(productionSnapshot);
  });

  it("merekam shadow failure tanpa hasil parser bayangan", () => {
    const productionRaw =
      "49 PEMILIK MOBIL PENUMPANG MINIBUS";
    const report = createShadowFailedReport(
      parseJenisKendaraan(productionRaw, []),
      {
        ...baseContext,
        imageDimensions: null,
        productionRawOcr: productionRaw,
        includeRawOcrInMemory: false,
        fallbackReason: "table_grid_not_detected",
        errorMessage: null,
      },
    );

    expect(report.status).toBe("shadow_failed");
    expect(report.shadow).toBeNull();
    expect(report.fallbackReason).toBe(
      "table_grid_not_detected",
    );
  });
});
