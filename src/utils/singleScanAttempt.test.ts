import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { parseJenisKendaraan } from "../services/parser";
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

  it("failed OCR tidak memanggil Parser atau mengubah session", async () => {
    const file = createFile();
    const parse = vi.fn(parseJenisKendaraan);
    const before = useOCRStore.getState();

    await expect(
      executeSingleScanAttempt(
        {
          ocrInput: file,
          processedNumbers: before.processedNumbers,
        },
        {
          readOCR: vi.fn(async () => {
            throw new Error("OCR failure");
          }),
          parse,
        },
      ),
    ).rejects.toThrow("OCR failure");

    const after = useOCRStore.getState();

    expect(parse).not.toHaveBeenCalled();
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
        processedNumbers: before.processedNumbers,
      },
      {
        readOCR: vi.fn(async () => "HEADER TANPA RECORD"),
        parse: parseJenisKendaraan,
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

  it("Parser dipanggil sekali hanya setelah raw OCR final tersedia", async () => {
    const file = createFile();
    const rawText =
      "60 PEMILIK MOBIL PENUMPANG MINIBUS";
    const readOCR = vi.fn(async () => rawText);
    const parse = vi.fn(parseJenisKendaraan);
    const result = await executeSingleScanAttempt(
      {
        ocrInput: file,
        processedNumbers: [],
      },
      {
        readOCR,
        parse,
      },
    );

    expect(readOCR).toHaveBeenCalledTimes(1);
    expect(readOCR).toHaveBeenCalledWith(file);
    expect(parse).toHaveBeenCalledTimes(1);
    expect(parse).toHaveBeenCalledWith(rawText, []);
    expect(result.status).toBe("success");
    expect(result.rawText).toBe(rawText);
    expect(
      result.parsed.recognizedRecords[0]?.nomor,
    ).toBe(60);
  });

  it("abort sebelum OCR tidak memanggil OCR atau Parser", async () => {
    const controller = new AbortController();
    const readOCR = vi.fn(async () => "raw");
    const parse = vi.fn(parseJenisKendaraan);

    controller.abort();

    await expect(
      executeSingleScanAttempt(
        {
          ocrInput: createFile(),
          processedNumbers: [],
          signal: controller.signal,
        },
        {
          readOCR,
          parse,
        },
      ),
    ).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(readOCR).not.toHaveBeenCalled();
    expect(parse).not.toHaveBeenCalled();
  });

  it("full-image mempertahankan raw OCR baseline tanpa transformasi", async () => {
    const baseline =
      "60 [5637749 MOBIL PENUMPANG [MINIBUS";
    const parse = vi.fn(parseJenisKendaraan);
    const result = await executeSingleScanAttempt(
      {
        ocrInput: createFile(),
        processedNumbers: [],
      },
      {
        readOCR: vi.fn(async () => baseline),
        parse,
      },
    );

    expect(result.rawText).toBe(baseline);
    expect(parse.mock.calls[0]?.[0]).toBe(baseline);
  });
});
