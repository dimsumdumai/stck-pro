import type { OCRShadowBounds } from "../../types/ocrShadow";
import { OCR_SHADOW_CONFIG } from "./config";

type HorizontalLineGroup = {
  startY: number;
  endY: number;
  centerY: number;
  runStart: number;
  runEnd: number;
  runLength: number;
};

export type OCRShadowRoiDetection =
  | {
      strategy: "detected";
      bounds: OCRShadowBounds;
      detectionDurationMs: number;
    }
  | {
      strategy: "fallback";
      fallbackReason: string;
      detectionDurationMs: number;
    };

const DARK_LINE_THRESHOLD = 215;
const MIN_HORIZONTAL_RUN_RATIO = 0.45;
const MIN_GRID_LINES = 8;

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;

  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
}

function luminance(
  data: Uint8ClampedArray,
  pixelIndex: number,
): number {
  return (
    data[pixelIndex] * 0.2126 +
    data[pixelIndex + 1] * 0.7152 +
    data[pixelIndex + 2] * 0.0722
  );
}

function longestDarkRun(
  data: Uint8ClampedArray,
  width: number,
  y: number,
): {
  start: number;
  end: number;
  length: number;
} {
  let currentStart = 0;
  let currentLength = 0;
  let bestStart = 0;
  let bestLength = 0;

  for (let x = 0; x < width; x += 1) {
    const pixelIndex = (y * width + x) * 4;

    if (
      luminance(data, pixelIndex) <=
      DARK_LINE_THRESHOLD
    ) {
      if (currentLength === 0) {
        currentStart = x;
      }

      currentLength += 1;

      if (currentLength > bestLength) {
        bestStart = currentStart;
        bestLength = currentLength;
      }
    } else {
      currentLength = 0;
    }
  }

  return {
    start: bestStart,
    end: bestStart + Math.max(0, bestLength - 1),
    length: bestLength,
  };
}

function horizontalLineGroups(
  imageData: ImageData,
): HorizontalLineGroup[] {
  const minimumRun =
    imageData.width * MIN_HORIZONTAL_RUN_RATIO;
  const rows: Array<{
    y: number;
    runStart: number;
    runEnd: number;
    runLength: number;
  }> = [];

  for (let y = 0; y < imageData.height; y += 1) {
    const run = longestDarkRun(
      imageData.data,
      imageData.width,
      y,
    );

    if (run.length >= minimumRun) {
      rows.push({
        y,
        runStart: run.start,
        runEnd: run.end,
        runLength: run.length,
      });
    }
  }

  const groups: HorizontalLineGroup[] = [];

  for (const row of rows) {
    const previous = groups.at(-1);

    if (previous && row.y === previous.endY + 1) {
      previous.endY = row.y;
      previous.centerY = Math.round(
        (previous.startY + previous.endY) / 2,
      );

      if (row.runLength > previous.runLength) {
        previous.runStart = row.runStart;
        previous.runEnd = row.runEnd;
        previous.runLength = row.runLength;
      }
    } else {
      groups.push({
        startY: row.y,
        endY: row.y,
        centerY: row.y,
        runStart: row.runStart,
        runEnd: row.runEnd,
        runLength: row.runLength,
      });
    }
  }

  return groups.filter(
    (group) => group.endY - group.startY + 1 <= 4,
  );
}

function bestGridSequence(
  groups: readonly HorizontalLineGroup[],
): HorizontalLineGroup[] {
  let best: HorizontalLineGroup[] = [];

  for (let start = 0; start < groups.length; start += 1) {
    const sequence = [groups[start]];

    for (
      let index = start + 1;
      index < groups.length;
      index += 1
    ) {
      const previous = sequence.at(-1);
      const candidate = groups[index];

      if (!previous) break;

      const gap = candidate.centerY - previous.centerY;
      const overlap =
        Math.min(previous.runEnd, candidate.runEnd) -
        Math.max(previous.runStart, candidate.runStart);

      if (
        gap >= 8 &&
        gap <= 24 &&
        overlap >= previous.runLength * 0.75
      ) {
        sequence.push(candidate);
      } else if (gap > 24) {
        break;
      }
    }

    if (sequence.length > best.length) {
      best = sequence;
    }
  }

  return best;
}

export function detectSmartRoi(
  canvas: HTMLCanvasElement,
): OCRShadowRoiDetection {
  const startedAt = performance.now();
  const context = canvas.getContext("2d", {
    willReadFrequently: true,
  });

  if (!context) {
    return {
      strategy: "fallback",
      fallbackReason: "canvas-context-unavailable",
      detectionDurationMs:
        performance.now() - startedAt,
    };
  }

  const sequence = bestGridSequence(
    horizontalLineGroups(
      context.getImageData(
        0,
        0,
        canvas.width,
        canvas.height,
      ),
    ),
  );

  if (sequence.length < MIN_GRID_LINES) {
    return {
      strategy: "fallback",
      fallbackReason:
        "insufficient-horizontal-grid-lines",
      detectionDurationMs:
        performance.now() - startedAt,
    };
  }

  const rowGaps = sequence
    .slice(1)
    .map(
      (group, index) =>
        group.centerY - sequence[index].centerY,
    );
  const medianRowGap = Math.max(
    1,
    Math.round(median(rowGaps)),
  );
  const detectedLeft = Math.round(
    median(sequence.map((group) => group.runStart)),
  );
  const detectedRight = Math.round(
    median(sequence.map((group) => group.runEnd)),
  );

  if (
    detectedRight - detectedLeft + 1 <
    canvas.width * MIN_HORIZONTAL_RUN_RATIO
  ) {
    return {
      strategy: "fallback",
      fallbackReason: "grid-span-too-small",
      detectionDurationMs:
        performance.now() - startedAt,
    };
  }

  const firstLine = sequence[0];
  const lastLine = sequence.at(-1);

  if (!lastLine) {
    return {
      strategy: "fallback",
      fallbackReason: "missing-grid-boundary",
      detectionDurationMs:
        performance.now() - startedAt,
    };
  }

  const paddingX = medianRowGap;
  const paddingTop = medianRowGap * 2;
  const paddingBottom = medianRowGap;
  const x = Math.max(0, detectedLeft - paddingX);
  const y = Math.max(
    0,
    firstLine.centerY - paddingTop,
  );
  const right = Math.min(
    canvas.width,
    detectedRight + paddingX + 1,
  );
  const bottom = Math.min(
    canvas.height,
    lastLine.centerY + paddingBottom + 1,
  );

  if (right <= x || bottom <= y) {
    return {
      strategy: "fallback",
      fallbackReason: "invalid-roi-bounds",
      detectionDurationMs:
        performance.now() - startedAt,
    };
  }

  return {
    strategy: "detected",
    bounds: {
      x,
      y,
      width: right - x,
      height: bottom - y,
      padding: {
        x: paddingX,
        top: paddingTop,
        bottom: paddingBottom,
      },
    },
    detectionDurationMs:
      performance.now() - startedAt,
  };
}

export function drawBitmap(
  image: ImageBitmap,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas context tidak tersedia");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0);
  return canvas;
}

export function createUpscaledRoi(
  source: HTMLCanvasElement,
  bounds: OCRShadowBounds,
): HTMLCanvasElement {
  const scale = OCR_SHADOW_CONFIG.upscaleFactor;
  const canvas = document.createElement("canvas");
  canvas.width = bounds.width * scale;
  canvas.height = bounds.height * scale;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("ROI canvas context tidak tersedia");
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(
    source,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas;
}
