import { beforeEach, describe, expect, it, vi } from "vitest";

import { useOCRStore } from "../store/ocrStore";
import {
  prepareSingleUpload,
  retrySingleOCR,
} from "./singleUploadWorkflow";

function createFile(
  name: string,
  type: string,
): File {
  return {
    name,
    type,
  } as File;
}

describe("single upload workflow", () => {
  beforeEach(() => {
    useOCRStore.setState({
      batchSessionId: "20260725-009",
      batchSessionDate: "20260725",
      batchSessionSequence: 9,
      processedNumbers: [96, 98],
    });
  });

  it("menolak file non-image sebelum OCR dijalankan", () => {
    const file = createFile("catatan.txt", "text/plain");

    const prepared = prepareSingleUpload(
      file,
      "picker",
    );

    expect(prepared).toMatchObject({
      accepted: false,
      errorCode: "unsupported-format",
    });
  });

  it("drop file image mengikuti validasi yang sama dengan file picker", () => {
    const file = createFile(
      "scan-stck.jpg",
      "image/jpeg",
    );

    const fromPicker = prepareSingleUpload(
      file,
      "picker",
    );
    const fromDrop = prepareSingleUpload(file, "drop");

    expect(fromPicker).toMatchObject({
      accepted: true,
      file,
      source: "picker",
    });
    expect(fromDrop).toMatchObject({
      accepted: true,
      file,
      source: "drop",
    });
  });

  it("Retry menjalankan OCR menggunakan object file yang sama", async () => {
    const file = createFile(
      "scan-stck.png",
      "image/png",
    );
    const runOCR = vi.fn(async () => "OCR selesai");

    const result = await retrySingleOCR(file, runOCR);

    expect(result).toBe("OCR selesai");
    expect(runOCR).toHaveBeenCalledTimes(1);
    expect(runOCR).toHaveBeenCalledWith(file);
  });

  it("Retry tidak mengubah Batch Session atau processedNumbers", async () => {
    const file = createFile(
      "scan-stck.webp",
      "image/webp",
    );
    const stateBefore = useOCRStore.getState();

    await retrySingleOCR(file, async () => undefined);

    const stateAfter = useOCRStore.getState();

    expect(stateAfter.batchSessionId).toBe(
      stateBefore.batchSessionId,
    );
    expect(stateAfter.batchSessionDate).toBe(
      stateBefore.batchSessionDate,
    );
    expect(stateAfter.batchSessionSequence).toBe(
      stateBefore.batchSessionSequence,
    );
    expect(stateAfter.processedNumbers).toEqual(
      stateBefore.processedNumbers,
    );
  });
});
