import type {
  ParserResult,
  STCKCategory,
  STCKCounter,
  STCKParserWarning,
} from "./parser";

export type OCRShadowComparisonStatus =
  | "shadow_better"
  | "same"
  | "disagreement"
  | "shadow_failed";

export type OCRShadowBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
  padding: {
    x: number;
    top: number;
    bottom: number;
  };
};

export type OCRShadowRecord = {
  nomor: number;
  category: STCKCategory;
  matchedKeyword: string | null;
};

export type OCRShadowParserSnapshot = {
  records: OCRShadowRecord[];
  recordNumbers: number[];
  categories: Array<{
    nomor: number;
    category: STCKCategory;
  }>;
  counter: STCKCounter;
  warnings: STCKParserWarning[];
};

export type OCRShadowCategoryDisagreement = {
  nomor: number;
  production: STCKCategory;
  shadow: STCKCategory;
};

export type OCRShadowComparisonReport = {
  id: string;
  timestamp: string;
  filename: string;
  imageDimensions: {
    width: number;
    height: number;
  } | null;
  status: OCRShadowComparisonStatus;
  productionOcrDurationMs: number;
  shadowRoiDetectionDurationMs: number;
  shadowOcrDurationMs: number;
  production: OCRShadowParserSnapshot;
  shadow: OCRShadowParserSnapshot | null;
  recordsOnlyInProduction: number[];
  recordsOnlyInShadow: number[];
  categoryDisagreements: OCRShadowCategoryDisagreement[];
  roiBounds: OCRShadowBounds | null;
  fallbackReason: string | null;
  errorMessage: string | null;
  debugRawOcr?: {
    production: string;
    shadow: string;
  };
};

export type OCRShadowRunInput = {
  file: File;
  filename: string;
  productionRawOcr: string;
  productionResult: ParserResult;
  productionOcrDurationMs: number;
  includeRawOcrInMemory: boolean;
};
