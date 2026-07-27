import { describe, expect, it, vi } from "vitest";

import {
  prepareOCRImage,
  PreviewUrlManager,
  type ImageCropDependencies,
} from "./imageWorkspace";

function createFile(name = "scan.png"): File {
  return {
    name,
    type: "image/png",
  } as File;
}

function createCropDependencies(
  dimensions = {
    width: 2_000,
    height: 1_000,
  },
) {
  const drawImage = vi.fn();
  const canvasSnapshots: Array<{
    width: number;
    height: number;
    type: string | undefined;
  }> = [];
  const close = vi.fn();
  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ({
      drawImage,
    })),
    toBlob: vi.fn(
      (
        callback: BlobCallback,
        type?: string,
      ) => {
        canvasSnapshots.push({
          width: canvas.width,
          height: canvas.height,
          type,
        });
        callback(
          new Blob(["lossless-png"], {
            type: "image/png",
          }),
        );
      },
    ),
  };
  const dependencies: ImageCropDependencies = {
    decode: vi.fn(async () => ({
      source: {} as CanvasImageSource,
      ...dimensions,
      close,
    })),
    createCanvas: vi.fn(() => canvas),
  };

  return {
    dependencies,
    drawImage,
    canvas,
    canvasSnapshots,
    close,
  };
}

describe("image workspace OCR input", () => {
  it("full image mengirim referensi File asli tanpa membuat Blob atau canvas", async () => {
    const file = createFile();
    const crop = createCropDependencies();
    const prepared = await prepareOCRImage(
      file,
      "full-image",
      {
        width: 2_000,
        height: 1_000,
      },
      null,
      undefined,
      crop.dependencies,
    );

    expect(prepared.sourceFile).toBe(file);
    expect(prepared.input).toBe(file);
    expect(prepared.usesOriginalFile).toBe(true);
    expect(prepared.pixelCrop).toBeNull();
    expect(crop.dependencies.decode).not.toHaveBeenCalled();
    expect(
      crop.dependencies.createCanvas,
    ).not.toHaveBeenCalled();
  });

  it("retry tetap memakai source File yang sama", async () => {
    const file = createFile();
    const dimensions = {
      width: 2_000,
      height: 1_000,
    };
    const first = await prepareOCRImage(
      file,
      "full-image",
      dimensions,
      null,
    );
    const retry = await prepareOCRImage(
      file,
      "full-image",
      dimensions,
      null,
    );

    expect(first.sourceFile).toBe(file);
    expect(retry.sourceFile).toBe(file);
    expect(retry.input).toBe(first.input);
  });

  it("manual crop menghasilkan PNG lossless tanpa downscale", async () => {
    const file = createFile();
    const crop = createCropDependencies();
    const prepared = await prepareOCRImage(
      file,
      "manual",
      {
        width: 2_000,
        height: 1_000,
      },
      {
        x: 0.1,
        y: 0.2,
        width: 0.3,
        height: 0.4,
      },
      undefined,
      crop.dependencies,
    );

    expect(prepared.sourceFile).toBe(file);
    expect(prepared.input).not.toBe(file);
    expect(prepared.input).toBeInstanceOf(Blob);
    expect(prepared.input.type).toBe("image/png");
    expect(prepared.usesOriginalFile).toBe(false);
    expect(prepared.pixelCrop).toEqual({
      x: 200,
      y: 200,
      width: 600,
      height: 400,
    });
    expect(crop.canvasSnapshots).toEqual([
      {
        width: 600,
        height: 400,
        type: "image/png",
      },
    ]);
    expect(crop.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      200,
      200,
      600,
      400,
      0,
      0,
      600,
      400,
    );
    expect(crop.close).toHaveBeenCalledTimes(1);
    expect(crop.canvas.width).toBe(0);
    expect(crop.canvas.height).toBe(0);
  });

  it("menolak manual crop di bawah minimum", async () => {
    const file = createFile();
    const crop = createCropDependencies();

    await expect(
      prepareOCRImage(
        file,
        "manual",
        {
          width: 1_000,
          height: 1_000,
        },
        {
          x: 0.1,
          y: 0.1,
          width: 0.03,
          height: 0.03,
        },
        undefined,
        crop.dependencies,
      ),
    ).rejects.toMatchObject({
      code: "CROP_TOO_SMALL",
    });
    expect(crop.dependencies.decode).not.toHaveBeenCalled();
  });

  it("merevoke object URL ketika file diganti dan workspace dibersihkan", () => {
    const createObjectURL = vi
      .fn()
      .mockReturnValueOnce("blob:first")
      .mockReturnValueOnce("blob:second");
    const revokeObjectURL = vi.fn();
    const manager = new PreviewUrlManager({
      createObjectURL,
      revokeObjectURL,
    });

    expect(manager.replace(createFile("first.png"))).toBe(
      "blob:first",
    );
    expect(manager.replace(createFile("second.png"))).toBe(
      "blob:second",
    );
    manager.clear();
    manager.clear();

    expect(revokeObjectURL.mock.calls).toEqual([
      ["blob:first"],
      ["blob:second"],
    ]);
  });
});
