import type {
  CropMode,
  NaturalImageDimensions,
  NormalizedCrop,
  PixelCrop,
  PreparedOCRImage,
} from "../types/imageWorkspace";
import {
  MINIMUM_CROP_PIXELS,
  normalizedToPixelCrop,
} from "../utils/cropGeometry";

export class ImageWorkspaceError extends Error {
  readonly code:
    | "IMAGE_DECODE_FAILED"
    | "INVALID_CROP"
    | "CROP_TOO_SMALL"
    | "OCR_ABORTED";

  constructor(
    code: ImageWorkspaceError["code"],
    message: string,
  ) {
    super(message);
    this.name = "ImageWorkspaceError";
    this.code = code;
  }
}

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  close?: () => void;
};

type CropCanvasContext = {
  drawImage: CanvasRenderingContext2D["drawImage"];
};

type CropCanvas = {
  width: number;
  height: number;
  getContext: (contextId: "2d") => CropCanvasContext | null;
  toBlob: (
    callback: BlobCallback,
    type?: string,
  ) => void;
};

export type ImageCropDependencies = {
  decode: (file: File) => Promise<DecodedImage>;
  createCanvas: () => CropCanvas;
};

const browserCropDependencies: ImageCropDependencies = {
  decode: async (file) => {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });

      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      };
    } catch {
      throw new ImageWorkspaceError(
        "IMAGE_DECODE_FAILED",
        "Gambar tidak dapat didekode.",
      );
    }
  },
  createCanvas: () => document.createElement("canvas"),
};

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new ImageWorkspaceError(
      "OCR_ABORTED",
      "Proses OCR dibatalkan.",
    );
  }
}

function validateDimensions(
  dimensions: NaturalImageDimensions,
) {
  if (
    !Number.isSafeInteger(dimensions.width) ||
    !Number.isSafeInteger(dimensions.height) ||
    dimensions.width <= 0 ||
    dimensions.height <= 0
  ) {
    throw new ImageWorkspaceError(
      "IMAGE_DECODE_FAILED",
      "Dimensi natural gambar tidak valid.",
    );
  }
}

function validatePixelCrop(
  crop: PixelCrop,
  dimensions: NaturalImageDimensions,
) {
  const insideImage =
    crop.x >= 0 &&
    crop.y >= 0 &&
    crop.width > 0 &&
    crop.height > 0 &&
    crop.x + crop.width <= dimensions.width &&
    crop.y + crop.height <= dimensions.height;

  if (!insideImage) {
    throw new ImageWorkspaceError(
      "INVALID_CROP",
      "Area crop berada di luar gambar.",
    );
  }

  if (
    crop.width < MINIMUM_CROP_PIXELS ||
    crop.height < MINIMUM_CROP_PIXELS
  ) {
    throw new ImageWorkspaceError(
      "CROP_TOO_SMALL",
      `Area crop minimal ${MINIMUM_CROP_PIXELS} × ` +
        `${MINIMUM_CROP_PIXELS} piksel.`,
    );
  }
}

function canvasToPng(canvas: CropCanvas): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob || blob.type !== "image/png") {
        reject(
          new ImageWorkspaceError(
            "INVALID_CROP",
            "Area crop gagal dibuat sebagai PNG.",
          ),
        );
        return;
      }

      resolve(blob);
    }, "image/png");
  });
}

export async function createManualCropBlob(
  sourceFile: File,
  crop: PixelCrop,
  dimensions: NaturalImageDimensions,
  signal?: AbortSignal,
  dependencies: ImageCropDependencies =
    browserCropDependencies,
): Promise<Blob> {
  validateDimensions(dimensions);
  validatePixelCrop(crop, dimensions);
  throwIfAborted(signal);

  const decoded = await dependencies.decode(sourceFile);
  const canvas = dependencies.createCanvas();

  try {
    throwIfAborted(signal);

    if (
      decoded.width !== dimensions.width ||
      decoded.height !== dimensions.height
    ) {
      throw new ImageWorkspaceError(
        "IMAGE_DECODE_FAILED",
        "Dimensi bitmap berbeda dari dimensi natural preview.",
      );
    }

    canvas.width = crop.width;
    canvas.height = crop.height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new ImageWorkspaceError(
        "INVALID_CROP",
        "Canvas crop tidak tersedia.",
      );
    }

    context.drawImage(
      decoded.source,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      crop.width,
      crop.height,
    );

    const blob = await canvasToPng(canvas);
    throwIfAborted(signal);

    return blob;
  } finally {
    canvas.width = 0;
    canvas.height = 0;
    decoded.close?.();
  }
}

export async function prepareOCRImage(
  sourceFile: File,
  mode: CropMode,
  dimensions: NaturalImageDimensions,
  normalizedCrop: NormalizedCrop | null,
  signal?: AbortSignal,
  dependencies: ImageCropDependencies =
    browserCropDependencies,
): Promise<PreparedOCRImage> {
  validateDimensions(dimensions);
  throwIfAborted(signal);

  if (mode === "full-image") {
    return {
      sourceFile,
      input: sourceFile,
      mode,
      pixelCrop: null,
      usesOriginalFile: true,
    };
  }

  if (!normalizedCrop) {
    throw new ImageWorkspaceError(
      "INVALID_CROP",
      "Pilih area crop sebelum menjalankan OCR.",
    );
  }

  const pixelCrop = normalizedToPixelCrop(
    normalizedCrop,
    dimensions,
  );
  const blob = await createManualCropBlob(
    sourceFile,
    pixelCrop,
    dimensions,
    signal,
    dependencies,
  );

  return {
    sourceFile,
    input: blob,
    mode,
    pixelCrop,
    usesOriginalFile: false,
  };
}

type ObjectUrlApi = {
  createObjectURL: (file: Blob) => string;
  revokeObjectURL: (url: string) => void;
};

export class PreviewUrlManager {
  private currentUrl: string | null = null;
  private readonly urlApi: ObjectUrlApi;

  constructor(
    urlApi: ObjectUrlApi = URL,
  ) {
    this.urlApi = urlApi;
  }

  replace(file: File): string {
    this.clear();
    this.currentUrl = this.urlApi.createObjectURL(file);

    return this.currentUrl;
  }

  clear() {
    if (!this.currentUrl) return;

    this.urlApi.revokeObjectURL(this.currentUrl);
    this.currentUrl = null;
  }
}

export function readFileAsDataUrl(
  file: File,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }

      reject(
        new ImageWorkspaceError(
          "IMAGE_DECODE_FAILED",
          "Preview gambar tidak dapat dibaca.",
        ),
      );
    };
    reader.onerror = () => {
      reject(
        new ImageWorkspaceError(
          "IMAGE_DECODE_FAILED",
          "Preview gambar tidak dapat dibaca.",
        ),
      );
    };
    reader.readAsDataURL(file);
  });
}
