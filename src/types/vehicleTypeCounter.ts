import type {
  STCKCategory,
  STCKCounter,
} from "./parser";

export type VehicleTypeRecognizedLine = {
  rawLine: string;
  normalizedLine: string;
  category: STCKCategory;
  matchedKeyword: string;
};

export type VehicleTypeCounterResult = STCKCounter & {
  rawText: string;
  normalizedText: string;
  recognizedLines: VehicleTypeRecognizedLine[];
  unknownLines: string[];
};
