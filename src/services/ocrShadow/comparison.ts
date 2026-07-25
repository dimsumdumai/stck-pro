import type {
  ParserResult,
  STCKCategory,
  STCKCounter,
} from "../../types/parser";
import type {
  OCRShadowComparisonReport,
  OCRShadowParserSnapshot,
} from "../../types/ocrShadow";

type ComparisonContext = {
  id: string;
  timestamp: string;
  filename: string;
  imageDimensions: {
    width: number;
    height: number;
  };
  productionOcrDurationMs: number;
  shadowRoiDetectionDurationMs: number;
  shadowOcrDurationMs: number;
  roiBounds: OCRShadowComparisonReport["roiBounds"];
  productionRawOcr: string;
  shadowRawOcr: string;
  includeRawOcrInMemory: boolean;
};

type FailedComparisonContext = Omit<
  ComparisonContext,
  "shadowRawOcr" | "imageDimensions"
> & {
  imageDimensions: ComparisonContext["imageDimensions"] | null;
  fallbackReason: string | null;
  errorMessage: string | null;
};

function toCounter(result: ParserResult): STCKCounter {
  return {
    C1: result.C1,
    DP: result.DP,
    F: result.F,
    EP: result.EP,
    total: result.total,
  };
}

export function createParserSnapshot(
  result: ParserResult,
): OCRShadowParserSnapshot {
  const records = result.records
    .filter(
      (
        record,
      ): record is typeof record & {
        category: STCKCategory;
      } => Boolean(record.category),
    )
    .map((record) => ({
      nomor: record.nomor,
      category: record.category,
      matchedKeyword: record.matchedKeyword ?? null,
    }));

  return {
    records,
    recordNumbers: records.map(
      (record) => record.nomor,
    ),
    categories: records.map((record) => ({
      nomor: record.nomor,
      category: record.category,
    })),
    counter: toCounter(result),
    warnings: [...result.warnings],
  };
}

function countersEqual(
  production: STCKCounter,
  shadow: STCKCounter,
): boolean {
  return (
    production.C1 === shadow.C1 &&
    production.DP === shadow.DP &&
    production.F === shadow.F &&
    production.EP === shadow.EP &&
    production.total === shadow.total
  );
}

export function createShadowComparisonReport(
  productionResult: ParserResult,
  shadowResult: ParserResult,
  context: ComparisonContext,
): OCRShadowComparisonReport {
  const production = createParserSnapshot(
    productionResult,
  );
  const shadow = createParserSnapshot(shadowResult);
  const productionByNumber = new Map(
    production.records.map((record) => [
      record.nomor,
      record,
    ]),
  );
  const shadowByNumber = new Map(
    shadow.records.map((record) => [
      record.nomor,
      record,
    ]),
  );
  const recordsOnlyInProduction =
    production.recordNumbers.filter(
      (nomor) => !shadowByNumber.has(nomor),
    );
  const recordsOnlyInShadow =
    shadow.recordNumbers.filter(
      (nomor) => !productionByNumber.has(nomor),
    );
  const categoryDisagreements =
    production.records
      .filter((record) => {
        const shadowRecord = shadowByNumber.get(
          record.nomor,
        );

        return (
          shadowRecord !== undefined &&
          shadowRecord.category !== record.category
        );
      })
      .map((record) => ({
        nomor: record.nomor,
        production: record.category,
        shadow:
          shadowByNumber.get(record.nomor)?.category ??
          record.category,
      }));
  const same =
    recordsOnlyInProduction.length === 0 &&
    recordsOnlyInShadow.length === 0 &&
    categoryDisagreements.length === 0 &&
    countersEqual(production.counter, shadow.counter);
  const shadowBetter =
    recordsOnlyInProduction.length === 0 &&
    recordsOnlyInShadow.length > 0 &&
    categoryDisagreements.length === 0;

  return {
    id: context.id,
    timestamp: context.timestamp,
    filename: context.filename,
    imageDimensions: context.imageDimensions,
    status: same
      ? "same"
      : shadowBetter
        ? "shadow_better"
        : "disagreement",
    productionOcrDurationMs:
      context.productionOcrDurationMs,
    shadowRoiDetectionDurationMs:
      context.shadowRoiDetectionDurationMs,
    shadowOcrDurationMs: context.shadowOcrDurationMs,
    production,
    shadow,
    recordsOnlyInProduction,
    recordsOnlyInShadow,
    categoryDisagreements,
    roiBounds: context.roiBounds,
    fallbackReason: null,
    errorMessage: null,
    ...(context.includeRawOcrInMemory
      ? {
          debugRawOcr: {
            production: context.productionRawOcr,
            shadow: context.shadowRawOcr,
          },
        }
      : {}),
  };
}

export function createShadowFailedReport(
  productionResult: ParserResult,
  context: FailedComparisonContext,
): OCRShadowComparisonReport {
  return {
    id: context.id,
    timestamp: context.timestamp,
    filename: context.filename,
    imageDimensions: context.imageDimensions,
    status: "shadow_failed",
    productionOcrDurationMs:
      context.productionOcrDurationMs,
    shadowRoiDetectionDurationMs:
      context.shadowRoiDetectionDurationMs,
    shadowOcrDurationMs: context.shadowOcrDurationMs,
    production: createParserSnapshot(
      productionResult,
    ),
    shadow: null,
    recordsOnlyInProduction: [],
    recordsOnlyInShadow: [],
    categoryDisagreements: [],
    roiBounds: context.roiBounds,
    fallbackReason: context.fallbackReason,
    errorMessage: context.errorMessage,
    ...(context.includeRawOcrInMemory
      ? {
          debugRawOcr: {
            production: context.productionRawOcr,
            shadow: "",
          },
        }
      : {}),
  };
}
