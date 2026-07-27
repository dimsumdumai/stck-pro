import { describe, expect, it } from "vitest";

import imageUploaderSource from "./ImageUploader.tsx?raw";
import batchUploaderSource from "./BatchUploader.tsx?raw";
import processSTCKSource from "../../services/processSTCK.ts?raw";
import ocrReviewSource from "../../pages/OCRReview.tsx?raw";

describe("interactive crop scope guards", () => {
  it("menyediakan seluruh kontrol crop single upload", () => {
    expect(imageUploaderSource).toContain(
      "Gunakan Gambar Penuh",
    );
    expect(imageUploaderSource).toContain(
      "Pilih Area Manual",
    );
    expect(imageUploaderSource).toContain("Reset Area");
    expect(imageUploaderSource).toContain(
      "Scan Area Ini",
    );
    expect(imageUploaderSource).toContain("Baca Gambar");
  });

  it("tidak mengintegrasikan crop ke BatchUploader atau processSTCK", () => {
    expect(batchUploaderSource).not.toContain(
      "imageWorkspace",
    );
    expect(batchUploaderSource).not.toContain(
      "ManualCrop",
    );
    expect(processSTCKSource).not.toContain(
      "imageWorkspace",
    );
    expect(processSTCKSource).not.toContain(
      "ManualCrop",
    );
  });

  it("tidak mengintegrasikan Apple Vision atau shadow ke single upload", () => {
    expect(imageUploaderSource).not.toContain(
      "appleVision",
    );
    expect(imageUploaderSource).not.toContain(
      "ocrShadow",
    );
  });

  it("single upload memakai penghitung jenis tanpa nomor atau duplicate", () => {
    expect(imageUploaderSource).toContain(
      "countVehicleTypes",
    );
    expect(imageUploaderSource).not.toContain(
      "parseJenisKendaraan",
    );
    expect(imageUploaderSource).not.toContain(
      "markProcessedNumbers",
    );
    expect(imageUploaderSource).toContain(
      "Untuk hasil terbaik, crop hanya kolom Jenis",
    );
  });

  it("OCR Review menyediakan presentasi khusus baris jenis kendaraan", () => {
    expect(ocrReviewSource).toContain(
      "Review Baris Jenis Kendaraan",
    );
    expect(ocrReviewSource).toContain(
      "Nomor urut dan duplicate tidak",
    );
    expect(ocrReviewSource).toContain(
      "Baris tidak dikenal",
    );
  });
});
