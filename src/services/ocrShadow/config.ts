import { PSM } from "tesseract.js";

export const OCR_SHADOW_CONFIG = {
  language: "eng",
  pageSegmentationMode: PSM.SINGLE_COLUMN,
  pageSegmentationModeLabel: "PSM 4 — Single Column",
  upscaleFactor: 2,
  maximumLocalReports: 20,
} as const;
