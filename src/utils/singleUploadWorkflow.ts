export const SINGLE_UPLOAD_ACCEPT = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/bmp",
  "image/gif",
  "image/tiff",
].join(",");

export type UploadSource = "picker" | "drop";

export type SingleUploadErrorCode =
  | "unsupported-format"
  | "file-read"
  | "ocr-failed"
  | "no-records";

type PreparedUpload =
  | {
      accepted: true;
      file: File;
      source: UploadSource;
    }
  | {
      accepted: false;
      errorCode: "unsupported-format";
      message: string;
    };

const SUPPORTED_IMAGE_TYPES = new Set(
  SINGLE_UPLOAD_ACCEPT.split(","),
);

export function getSingleUploadErrorMessage(
  code: SingleUploadErrorCode,
  fileName: string,
): string {
  switch (code) {
    case "unsupported-format":
      return (
        `Format file "${fileName}" tidak didukung. ` +
        "Gunakan JPG, PNG, WEBP, BMP, GIF, atau TIFF."
      );
    case "file-read":
      return (
        `File "${fileName}" tidak dapat dibaca. ` +
        "Pastikan file tidak rusak, lalu coba lagi atau pilih gambar lain."
      );
    case "no-records":
      return (
        `Tidak ada record kendaraan ditemukan di "${fileName}". ` +
        "Pastikan gambar menampilkan nomor dan jenis kendaraan, lalu coba lagi."
      );
    case "ocr-failed":
      return (
        `OCR gagal memproses "${fileName}". ` +
        "Coba lagi menggunakan file yang sama atau pilih gambar lain."
      );
  }
}

export function prepareSingleUpload(
  file: File,
  source: UploadSource,
): PreparedUpload {
  if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
    return {
      accepted: false,
      errorCode: "unsupported-format",
      message: getSingleUploadErrorMessage(
        "unsupported-format",
        file.name,
      ),
    };
  }

  return {
    accepted: true,
    file,
    source,
  };
}

export async function retrySingleOCR<T>(
  file: File,
  runOCR: (file: File) => Promise<T>,
): Promise<T> {
  return runOCR(file);
}
