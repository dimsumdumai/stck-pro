import type {
  CropHandle,
  NaturalImageDimensions,
  NormalizedCrop,
  PixelCrop,
} from "../types/imageWorkspace";

export const DEFAULT_MANUAL_CROP: NormalizedCrop = {
  x: 0.05,
  y: 0.05,
  width: 0.9,
  height: 0.9,
};

export const MINIMUM_CROP_PIXELS = 64;

type RenderedBounds = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type Point = {
  x: number;
  y: number;
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function roundNormalized(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function stabilizePixelBoundary(value: number): number {
  const nearestInteger = Math.round(value);

  return Math.abs(value - nearestInteger) < 0.000001
    ? nearestInteger
    : value;
}

export function clampNormalizedCrop(
  crop: NormalizedCrop,
): NormalizedCrop {
  const width = clamp(crop.width, 0, 1);
  const height = clamp(crop.height, 0, 1);
  const x = clamp(crop.x, 0, 1 - width);
  const y = clamp(crop.y, 0, 1 - height);

  return {
    x: roundNormalized(x),
    y: roundNormalized(y),
    width: roundNormalized(width),
    height: roundNormalized(height),
  };
}

export function renderedPointToNormalized(
  point: Point,
  bounds: RenderedBounds,
): Point {
  if (bounds.width <= 0 || bounds.height <= 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: clamp(
      (point.x - bounds.left) / bounds.width,
      0,
      1,
    ),
    y: clamp(
      (point.y - bounds.top) / bounds.height,
      0,
      1,
    ),
  };
}

export function createNormalizedCrop(
  start: Point,
  end: Point,
): NormalizedCrop {
  return clampNormalizedCrop({
    x: Math.min(start.x, end.x),
    y: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
  });
}

export function normalizedToPixelCrop(
  crop: NormalizedCrop,
  dimensions: NaturalImageDimensions,
): PixelCrop {
  const clamped = clampNormalizedCrop(crop);
  const x = Math.floor(
    stabilizePixelBoundary(
      clamped.x * dimensions.width,
    ),
  );
  const y = Math.floor(
    stabilizePixelBoundary(
      clamped.y * dimensions.height,
    ),
  );
  const right = Math.min(
    dimensions.width,
    Math.ceil(
      stabilizePixelBoundary(
        (clamped.x + clamped.width) *
          dimensions.width,
      ),
    ),
  );
  const bottom = Math.min(
    dimensions.height,
    Math.ceil(
      stabilizePixelBoundary(
        (clamped.y + clamped.height) *
          dimensions.height,
      ),
    ),
  );

  return {
    x,
    y,
    width: Math.max(0, right - x),
    height: Math.max(0, bottom - y),
  };
}

export function minimumNormalizedCrop(
  dimensions: NaturalImageDimensions,
): Pick<NormalizedCrop, "width" | "height"> {
  return {
    width: Math.min(
      1,
      MINIMUM_CROP_PIXELS / dimensions.width,
    ),
    height: Math.min(
      1,
      MINIMUM_CROP_PIXELS / dimensions.height,
    ),
  };
}

export function moveNormalizedCrop(
  crop: NormalizedCrop,
  delta: Point,
): NormalizedCrop {
  return clampNormalizedCrop({
    ...crop,
    x: crop.x + delta.x,
    y: crop.y + delta.y,
  });
}

export function resizeNormalizedCrop(
  crop: NormalizedCrop,
  handle: Exclude<CropHandle, "move">,
  delta: Point,
  minimum: Pick<NormalizedCrop, "width" | "height">,
): NormalizedCrop {
  let left = crop.x;
  let top = crop.y;
  let right = crop.x + crop.width;
  let bottom = crop.y + crop.height;

  if (handle.includes("west")) {
    left = clamp(
      left + delta.x,
      0,
      right - minimum.width,
    );
  }
  if (handle.includes("east")) {
    right = clamp(
      right + delta.x,
      left + minimum.width,
      1,
    );
  }
  if (handle.includes("north")) {
    top = clamp(
      top + delta.y,
      0,
      bottom - minimum.height,
    );
  }
  if (handle.includes("south")) {
    bottom = clamp(
      bottom + delta.y,
      top + minimum.height,
      1,
    );
  }

  return clampNormalizedCrop({
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
  });
}
