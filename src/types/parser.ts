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
  confidence: number;
};
