export type STCKCategory = "C1" | "DP" | "F" | "EP";

export type STCKRecordStatus =
  | "recognized"
  | "unknown"
  | "duplicate";

export type STCKRecord = {
  nomor: number;
  rawLines: string[];
  rawText: string;
  normalizedText: string;
  category?: STCKCategory;
  matchedKeyword?: string;
  confidence: number;
  status: STCKRecordStatus;
};

export type VehicleDetection = {
  category: STCKCategory;
  matchedKeyword: string;
  confidence: number;
};

export type STCKParserWarning = {
  code: "DUPLICATE_RECORD_NUMBER";
  nomor: number;
  occurrences: number;
  message: string;
};

export type STCKCounter = {
  C1: number;
  DP: number;
  F: number;
  EP: number;
  total: number;
};

export type ParserResult = STCKCounter & {
  rawText: string;
  normalizedText: string;
  records: STCKRecord[];
  recognizedRecords: STCKRecord[];
  duplicateRecords: STCKRecord[];
  unknownRecords: STCKRecord[];
  newlyProcessedNumbers: number[];
  processedNumbers: number[];
  warnings: STCKParserWarning[];
  confidence: number;
};
