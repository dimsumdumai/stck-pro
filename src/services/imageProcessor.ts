export interface CropOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  scale?: number;
}

/* ======================================================
   Crop Jenis Kendaraan (Lama)
====================================================== */

const DEFAULT_CROP = {
  x: 0.513,
  y: 0.236,
  width: 0.087,
  height: 0.53,
  scale: 4,
};

/* ======================================================
   Crop No + Jenis Kendaraan (Baru)
====================================================== */

const TABLE_CROP = {
  x: 0.265,
  y: 0.236,
  width: 0.335,
  height: 0.53,
  scale: 4,
};

async function cropArea(
  file: File,
  config: CropOptions
): Promise<Blob> {

  return new Promise((resolve, reject) => {

    const img = new Image();

    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {

      URL.revokeObjectURL(objectUrl);

      const canvas = document.createElement("canvas");

      const ctx = canvas.getContext("2d");

      if (!ctx) {

        reject(new Error("Canvas tidak tersedia."));

        return;

      }

      const cropX = img.width * (config.x ?? 0);

      const cropY = img.height * (config.y ?? 0);

      const cropWidth =
        img.width * (config.width ?? 1);

      const cropHeight =
        img.height * (config.height ?? 1);

      const scale = config.scale ?? 4;

      canvas.width =
        Math.round(cropWidth * scale);

      canvas.height =
        Math.round(cropHeight * scale);

      ctx.imageSmoothingEnabled = true;

      ctx.imageSmoothingQuality = "high";

      ctx.fillStyle = "#FFFFFF";

      ctx.fillRect(
        0,
        0,
        canvas.width,
        canvas.height
      );

      ctx.drawImage(
        img,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        canvas.width,
        canvas.height
      );

      canvas.toBlob(

        (blob) => {

          if (!blob) {

            reject(new Error("Blob gagal dibuat."));

            return;

          }

          resolve(blob);

        },

        "image/png",

        1

      );

    };

    img.onerror = () => {

      URL.revokeObjectURL(objectUrl);

      reject(new Error("Gagal membuka gambar."));

    };

    img.src = objectUrl;

  });

}

/* ======================================================
   OCR Lama
====================================================== */

export function cropJenisKendaraan(
  file: File,
  options?: CropOptions
) {
  return cropArea(file, {
    ...DEFAULT_CROP,
    ...options,
  });
}

/* ======================================================
   OCR Baru
====================================================== */

export function cropNoDanJenisKendaraan(
  file: File,
  options?: CropOptions
) {
  return cropArea(file, {
    ...TABLE_CROP,
    ...options,
  });
}