import { PSM } from "tesseract.js";
import { describe, expect, it } from "vitest";

import { OCR_SHADOW_CONFIG } from "./config";

describe("OCR shadow configuration", () => {
  it("mengunci eksperimen ke Smart ROI 2x dan PSM 4", () => {
    expect(OCR_SHADOW_CONFIG.upscaleFactor).toBe(2);
    expect(
      OCR_SHADOW_CONFIG.pageSegmentationMode,
    ).toBe(PSM.SINGLE_COLUMN);
    expect(
      OCR_SHADOW_CONFIG.pageSegmentationModeLabel,
    ).toContain("PSM 4");
  });
});
