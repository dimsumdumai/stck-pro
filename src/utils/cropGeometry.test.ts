import { describe, expect, it } from "vitest";

import {
  clampNormalizedCrop,
  normalizedToPixelCrop,
  renderedPointToNormalized,
} from "./cropGeometry";

describe("crop geometry", () => {
  it("mengonversi normalized crop ke natural pixels", () => {
    expect(
      normalizedToPixelCrop(
        {
          x: 0.1,
          y: 0.2,
          width: 0.3,
          height: 0.4,
        },
        {
          width: 2_000,
          height: 1_000,
        },
      ),
    ).toEqual({
      x: 200,
      y: 200,
      width: 600,
      height: 400,
    });
  });

  it("ukuran CSS preview tidak memengaruhi natural crop pixels", () => {
    const cropFromLargePreview = {
      ...renderedPointToNormalized(
        { x: 100, y: 50 },
        {
          left: 0,
          top: 0,
          width: 1_000,
          height: 500,
        },
      ),
      width: 0.5,
      height: 0.5,
    };
    const cropFromSmallPreview = {
      ...renderedPointToNormalized(
        { x: 50, y: 25 },
        {
          left: 0,
          top: 0,
          width: 500,
          height: 250,
        },
      ),
      width: 0.5,
      height: 0.5,
    };

    expect(cropFromSmallPreview).toEqual(
      cropFromLargePreview,
    );
    expect(
      normalizedToPixelCrop(cropFromLargePreview, {
        width: 4_000,
        height: 2_000,
      }),
    ).toEqual(
      normalizedToPixelCrop(cropFromSmallPreview, {
        width: 4_000,
        height: 2_000,
      }),
    );
  });

  it("device pixel ratio 1 dan 2 menghasilkan crop natural yang sama", () => {
    const naturalDimensions = {
      width: 2_880,
      height: 1_800,
    };
    const dpr1Point = renderedPointToNormalized(
      { x: 360, y: 225 },
      {
        left: 0,
        top: 0,
        width: 1_440,
        height: 900,
      },
    );
    const dpr2Point = renderedPointToNormalized(
      { x: 180, y: 112.5 },
      {
        left: 0,
        top: 0,
        width: 720,
        height: 450,
      },
    );
    const cropAtDpr1 = normalizedToPixelCrop(
      {
        ...dpr1Point,
        width: 0.5,
        height: 0.5,
      },
      naturalDimensions,
    );
    const cropAtDpr2 = normalizedToPixelCrop(
      {
        ...dpr2Point,
        width: 0.5,
        height: 0.5,
      },
      naturalDimensions,
    );

    expect(dpr2Point).toEqual(dpr1Point);
    expect(cropAtDpr2).toEqual(cropAtDpr1);
  });

  it("selalu clamp crop ke dalam gambar", () => {
    const clamped = clampNormalizedCrop({
      x: -0.25,
      y: 0.9,
      width: 0.6,
      height: 0.4,
    });
    const pixels = normalizedToPixelCrop(clamped, {
      width: 1_000,
      height: 800,
    });

    expect(clamped).toEqual({
      x: 0,
      y: 0.6,
      width: 0.6,
      height: 0.4,
    });
    expect(pixels.x).toBeGreaterThanOrEqual(0);
    expect(pixels.y).toBeGreaterThanOrEqual(0);
    expect(pixels.x + pixels.width).toBeLessThanOrEqual(
      1_000,
    );
    expect(
      pixels.y + pixels.height,
    ).toBeLessThanOrEqual(800);
  });
});
