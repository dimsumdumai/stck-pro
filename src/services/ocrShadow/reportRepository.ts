import type { OCRShadowComparisonReport } from "../../types/ocrShadow";
import { OCR_SHADOW_CONFIG } from "./config";

export const OCR_SHADOW_REPORTS_STORAGE_KEY =
  "stck_ocr_shadow_reports_v1";

type StorageAdapter = Pick<
  Storage,
  "getItem" | "setItem"
>;

export function toLocalShadowMetadata(
  report: OCRShadowComparisonReport,
): OCRShadowComparisonReport {
  const metadata = { ...report };
  delete metadata.debugRawOcr;

  return metadata;
}

export function readLocalShadowReports(
  storage: StorageAdapter,
): OCRShadowComparisonReport[] {
  try {
    const serialized = storage.getItem(
      OCR_SHADOW_REPORTS_STORAGE_KEY,
    );

    if (!serialized) return [];

    const parsed: unknown = JSON.parse(serialized);

    return Array.isArray(parsed)
      ? (parsed as OCRShadowComparisonReport[])
      : [];
  } catch {
    return [];
  }
}

export function saveLocalShadowReport(
  report: OCRShadowComparisonReport,
  storage: StorageAdapter,
): void {
  const reports = [
    toLocalShadowMetadata(report),
    ...readLocalShadowReports(storage).filter(
      (item) => item.id !== report.id,
    ),
  ].slice(0, OCR_SHADOW_CONFIG.maximumLocalReports);

  try {
    storage.setItem(
      OCR_SHADOW_REPORTS_STORAGE_KEY,
      JSON.stringify(reports),
    );
  } catch (error) {
    console.warn(
      "Metadata OCR shadow tidak dapat disimpan secara lokal.",
      error,
    );
  }
}
