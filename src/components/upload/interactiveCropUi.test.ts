import { describe, expect, it } from "vitest";

import imageUploaderSource from "./ImageUploader.tsx?raw";
import batchUploaderSource from "./BatchUploader.tsx?raw";
import processSTCKSource from "../../services/processSTCK.ts?raw";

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
});
