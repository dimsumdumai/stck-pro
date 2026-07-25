import { describe, expect, it } from "vitest";

import { parseJenisKendaraan } from "../parser";
import { createShadowComparisonReport } from "./comparison";
import {
  readLocalShadowReports,
  saveLocalShadowReport,
  toLocalShadowMetadata,
} from "./reportRepository";

class MemoryStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

function createDebugReport() {
  const raw = "49 PEMILIK MOBIL PENUMPANG MINIBUS";
  const parserResult = parseJenisKendaraan(raw, []);

  return createShadowComparisonReport(
    parserResult,
    parserResult,
    {
      id: "privacy-report",
      timestamp: "2026-07-25T08:00:00.000Z",
      filename: "scan-stck.png",
      imageDimensions: {
        width: 1440,
        height: 900,
      },
      productionOcrDurationMs: 1000,
      shadowRoiDetectionDurationMs: 20,
      shadowOcrDurationMs: 2800,
      roiBounds: null,
      productionRawOcr: raw,
      shadowRawOcr: raw,
      includeRawOcrInMemory: true,
    },
  );
}

describe("OCR shadow local report privacy", () => {
  it("metadata default tidak menyimpan raw OCR", () => {
    const report = createDebugReport();
    const metadata = toLocalShadowMetadata(report);

    expect(report.debugRawOcr).toBeDefined();
    expect(metadata.debugRawOcr).toBeUndefined();
  });

  it("penyimpanan lokal selalu membuang raw OCR debug", () => {
    const storage = new MemoryStorage();

    saveLocalShadowReport(createDebugReport(), storage);

    const reports = readLocalShadowReports(storage);

    expect(reports).toHaveLength(1);
    expect(reports[0].debugRawOcr).toBeUndefined();
    expect(reports[0].production.recordNumbers).toEqual([
      49,
    ]);
  });
});
