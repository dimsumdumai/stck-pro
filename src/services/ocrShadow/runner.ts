import { createWorker } from "tesseract.js";

import { parseJenisKendaraan } from "../parser";
import type {
  OCRShadowComparisonReport,
  OCRShadowRunInput,
} from "../../types/ocrShadow";
import {
  createShadowComparisonReport,
  createShadowFailedReport,
} from "./comparison";
import { OCR_SHADOW_CONFIG } from "./config";
import {
  createUpscaledRoi,
  detectSmartRoi,
  drawBitmap,
} from "./smartRoi";

function reportIdentity(): {
  id: string;
  timestamp: string;
} {
  return {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  };
}

export async function runOCRShadow(
  input: OCRShadowRunInput,
): Promise<OCRShadowComparisonReport> {
  const identity = reportIdentity();
  let imageDimensions: {
    width: number;
    height: number;
  } | null = null;
  let roiDetectionDurationMs = 0;
  let shadowOcrDurationMs = 0;
  let roiBounds: OCRShadowComparisonReport["roiBounds"] =
    null;
  let image: ImageBitmap | null = null;

  try {
    image = await createImageBitmap(input.file);
    imageDimensions = {
      width: image.width,
      height: image.height,
    };
    const fullImage = drawBitmap(image);
    const detection = detectSmartRoi(fullImage);
    roiDetectionDurationMs =
      detection.detectionDurationMs;

    if (detection.strategy === "fallback") {
      return createShadowFailedReport(
        input.productionResult,
        {
          ...identity,
          filename: input.filename,
          imageDimensions,
          productionOcrDurationMs:
            input.productionOcrDurationMs,
          shadowRoiDetectionDurationMs:
            roiDetectionDurationMs,
          shadowOcrDurationMs,
          roiBounds,
          fallbackReason: detection.fallbackReason,
          errorMessage: null,
          productionRawOcr: input.productionRawOcr,
          includeRawOcrInMemory:
            input.includeRawOcrInMemory,
        },
      );
    }

    roiBounds = detection.bounds;
    const roi = createUpscaledRoi(
      fullImage,
      detection.bounds,
    );
    const worker = await createWorker(
      OCR_SHADOW_CONFIG.language,
      1,
    );

    try {
      await worker.setParameters({
        tessedit_pageseg_mode:
          OCR_SHADOW_CONFIG.pageSegmentationMode,
      });
      const ocrStartedAt = performance.now();
      const result = await worker.recognize(roi);
      shadowOcrDurationMs =
        performance.now() - ocrStartedAt;
      const shadowRawOcr = result.data.text;
      const shadowResult = parseJenisKendaraan(
        shadowRawOcr,
        [],
      );

      return createShadowComparisonReport(
        input.productionResult,
        shadowResult,
        {
          ...identity,
          filename: input.filename,
          imageDimensions,
          productionOcrDurationMs:
            input.productionOcrDurationMs,
          shadowRoiDetectionDurationMs:
            roiDetectionDurationMs,
          shadowOcrDurationMs,
          roiBounds,
          productionRawOcr: input.productionRawOcr,
          shadowRawOcr,
          includeRawOcrInMemory:
            input.includeRawOcrInMemory,
        },
      );
    } finally {
      await worker.terminate();
    }
  } catch (error) {
    return createShadowFailedReport(
      input.productionResult,
      {
        ...identity,
        filename: input.filename,
        imageDimensions,
        productionOcrDurationMs:
          input.productionOcrDurationMs,
        shadowRoiDetectionDurationMs:
          roiDetectionDurationMs,
        shadowOcrDurationMs,
        roiBounds,
        fallbackReason: null,
        errorMessage:
          error instanceof Error
            ? error.message
            : "Unknown shadow OCR error",
        productionRawOcr: input.productionRawOcr,
        includeRawOcrInMemory:
          input.includeRawOcrInMemory,
      },
    );
  } finally {
    image?.close();
  }
}
