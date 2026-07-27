import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { countVehicleTypes } from "../services/vehicleTypeCounter";
import { useOCRStore } from "../store/ocrStore";
import { executeSingleScanAttempt } from "./singleScanAttempt";

function createFile(): File {
  return {
    name: "scan-stck.png",
    type: "image/png",
  } as File;
}

describe("single scan attempt transaction", () => {
  beforeEach(() => {
    useOCRStore.setState({
      batchSessionId: "20260726-003",
      batchSessionDate: "20260726",
      batchSessionSequence: 3,
      processedNumbers: [31, 32],
      result: null,
    });
  });

  it("failed OCR tidak menghitung baris atau mengubah session", async () => {
    const file = createFile();
    const count = vi.fn(countVehicleTypes);
    const before = useOCRStore.getState();

    await expect(
      executeSingleScanAttempt(
        {
          ocrInput: file,
        },
        {
          readOCR: vi.fn(async () => {
            throw new Error("OCR failure");
          }),
          countVehicleTypes: count,
        },
      ),
    ).rejects.toThrow("OCR failure");

    const after = useOCRStore.getState();

    expect(count).not.toHaveBeenCalled();
    expect(after.processedNumbers).toEqual(
      before.processedNumbers,
    );
    expect(after.batchSessionId).toBe(
      before.batchSessionId,
    );
  });

  it("no-record tidak mengubah processedNumbers atau Batch Session", async () => {
    const file = createFile();
    const before = useOCRStore.getState();
    const result = await executeSingleScanAttempt(
      {
        ocrInput: file,
      },
      {
        readOCR: vi.fn(async () => "HEADER TANPA RECORD"),
        countVehicleTypes,
      },
    );
    const after = useOCRStore.getState();

    expect(result.status).toBe("no-records");
    expect(after.processedNumbers).toEqual(
      before.processedNumbers,
    );
    expect(after.batchSessionId).toBe(
      before.batchSessionId,
    );
    expect(after.batchSessionDate).toBe(
      before.batchSessionDate,
    );
    expect(after.batchSessionSequence).toBe(
      before.batchSessionSequence,
    );
  });

  it("penghitung jenis dipanggil sekali setelah raw OCR final tersedia", async () => {
    const file = createFile();
    const rawText =
      "MOBIL PENUMPANG MINIBUS";
    const readOCR = vi.fn(async () => rawText);
    const count = vi.fn(countVehicleTypes);
    const result = await executeSingleScanAttempt(
      {
        ocrInput: file,
      },
      {
        readOCR,
        countVehicleTypes: count,
      },
    );

    expect(readOCR).toHaveBeenCalledTimes(1);
    expect(readOCR).toHaveBeenCalledWith(file);
    expect(count).toHaveBeenCalledTimes(1);
    expect(count).toHaveBeenCalledWith(rawText);
    expect(result.status).toBe("success");
    expect(result.rawText).toBe(rawText);
    expect(
      result.counted.recognizedLines[0]?.category,
    ).toBe("DP");
  });

  it("abort sebelum OCR tidak memanggil OCR atau penghitung", async () => {
    const controller = new AbortController();
    const readOCR = vi.fn(async () => "raw");
    const count = vi.fn(countVehicleTypes);

    controller.abort();

    await expect(
      executeSingleScanAttempt(
        {
          ocrInput: createFile(),
          signal: controller.signal,
        },
        {
          readOCR,
          countVehicleTypes: count,
        },
      ),
    ).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(readOCR).not.toHaveBeenCalled();
    expect(count).not.toHaveBeenCalled();
  });

  it("full-image mempertahankan raw OCR baseline tanpa transformasi", async () => {
    const baseline =
      "[MOBIL PENUMPANG] [MINIBUS";
    const count = vi.fn(countVehicleTypes);
    const result = await executeSingleScanAttempt(
      {
        ocrInput: createFile(),
      },
      {
        readOCR: vi.fn(async () => baseline),
        countVehicleTypes: count,
      },
    );

    expect(result.rawText).toBe(baseline);
    expect(count.mock.calls[0]?.[0]).toBe(baseline);
  });

  it("scan sederhana tidak membaca atau mengubah processedNumbers", async () => {
    const before = useOCRStore.getState();

    await executeSingleScanAttempt(
      {
        ocrInput: createFile(),
      },
      {
        readOCR: vi.fn(async () => "MOBIL BARANG"),
        countVehicleTypes,
      },
    );

    const after = useOCRStore.getState();

    expect(after.processedNumbers).toEqual(
      before.processedNumbers,
    );
    expect(after.batchSessionId).toBe(
      before.batchSessionId,
    );
  });
});
