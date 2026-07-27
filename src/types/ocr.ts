import type { ParserResult } from "./parser";
import type { VehicleTypeCounterResult } from "./vehicleTypeCounter";

type OCRResultMetadata = {
  fileName: string;
  imageUrl: string;
};

export type RecordOCRResult =
  ParserResult &
  OCRResultMetadata & {
    mode?: "record";
    engine?: "tesseract";
  };

export type VehicleTypeOCRResult =
  VehicleTypeCounterResult &
  OCRResultMetadata & {
    mode: "vehicle-type-only";
    engine: "tesseract";
  };

export type OCRResult =
  | RecordOCRResult
  | VehicleTypeOCRResult;
