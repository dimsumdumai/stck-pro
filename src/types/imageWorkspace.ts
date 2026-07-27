export type CropMode = "full-image" | "manual";

export type NormalizedCrop = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PixelCrop = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type NaturalImageDimensions = {
  width: number;
  height: number;
};

export type CropHandle =
  | "move"
  | "north"
  | "south"
  | "east"
  | "west"
  | "north-east"
  | "north-west"
  | "south-east"
  | "south-west";

export type ImageWorkspaceErrorCode =
  | "IMAGE_DECODE_FAILED"
  | "INVALID_CROP"
  | "CROP_TOO_SMALL"
  | "OCR_FAILED"
  | "NO_VEHICLE_RECORDS"
  | "OCR_ABORTED";

export type PreparedOCRImage = {
  sourceFile: File;
  input: File | Blob;
  mode: CropMode;
  pixelCrop: PixelCrop | null;
  usesOriginalFile: boolean;
};
