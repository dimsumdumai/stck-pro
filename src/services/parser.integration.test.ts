import { beforeEach, describe, expect, it } from "vitest";

import { useOCRStore } from "../store/ocrStore";
import { parseJenisKendaraan } from "./parser";

function parseInCurrentSession(text: string) {
  const state = useOCRStore.getState();
  const result = parseJenisKendaraan(
    text,
    state.processedNumbers,
  );

  state.markProcessedNumbers(result.newlyProcessedNumbers);

  return result;
}

describe("Parser V3 session integration", () => {
  beforeEach(() => {
    useOCRStore.setState({
      result: null,
      processedNumbers: [],
    });
  });

  it("memproses unknown hanya setelah operator menyimpan review", () => {
    useOCRStore.getState().startBatchSession();

    const unknownResult = parseInCurrentSession(
      "1 PEMILIK KENDARAAN TIDAK TERBACA",
    );

    expect(unknownResult.unknownRecords).toHaveLength(1);
    expect(unknownResult.newlyProcessedNumbers).toEqual([]);
    expect(
      useOCRStore.getState().processedNumbers,
    ).toEqual([]);

    useOCRStore
      .getState()
      .completeReview(unknownResult.records);

    expect(
      useOCRStore.getState().processedNumbers,
    ).toEqual([1]);

    const repeatedResult = parseInCurrentSession(
      "1 PEMILIK SEPEDA MOTOR",
    );

    expect(repeatedResult.duplicateRecords).toHaveLength(1);
    expect(repeatedResult.total).toBe(0);
  });

  it("menandai nomor yang berulang dalam session sebagai duplicate", () => {
    useOCRStore.getState().startBatchSession();

    const firstResult = parseInCurrentSession([
      "1 SEPEDA MOTOR",
      "2 MOBIL BARANG",
    ].join("\n"));
    const overlappingResult = parseInCurrentSession([
      "2 MOBIL BARANG",
      "3 MOBIL BUS",
    ].join("\n"));

    expect(firstResult.total).toBe(2);
    expect(
      overlappingResult.duplicateRecords.map(
        (record) => record.nomor,
      ),
    ).toEqual([2]);
    expect(
      overlappingResult.recognizedRecords.map(
        (record) => record.nomor,
      ),
    ).toEqual([3]);
  });

  it("menyimpan satu record dan warning untuk duplicate dalam satu OCR", () => {
    const result = parseJenisKendaraan([
      "1 PEMILIK TIDAK TERBACA",
      "1 PEMILIK SEPEDA MOTOR",
    ].join("\n"));

    expect(result.records).toHaveLength(1);
    expect(result.records[0]).toMatchObject({
      nomor: 1,
      category: "C1",
      status: "recognized",
    });
    expect(result.warnings).toEqual([
      {
        code: "DUPLICATE_RECORD_NUMBER",
        nomor: 1,
        occurrences: 2,
        message: "Nomor 1 muncul 2 kali dalam satu OCR.",
      },
    ]);
    expect(result.total).toBe(1);
  });

  it("mengabaikan header dan footer numerik di luar urutan STCK", () => {
    const result = parseJenisKendaraan([
      "2026 LAPORAN STCK",
      "1 BUDI SEPEDA MOTOR",
      "2 SARI MOBIL BARANG",
      "99 HALAMAN 1",
    ].join("\n"));

    expect(
      result.records.map((record) => record.nomor),
    ).toEqual([1, 2]);
    expect(result.records[0].rawText).not.toContain("2026");
    expect(result.records[1].rawText).not.toContain("99");
    expect(result.total).toBe(2);
  });

  it("mengosongkan processedNumbers ketika batch baru dimulai", () => {
    const store = useOCRStore.getState();

    store.startBatchSession();

    parseInCurrentSession("1 PEMILIK SEPEDA MOTOR");

    expect(
      useOCRStore.getState().processedNumbers,
    ).toEqual([1]);

    useOCRStore.getState().startBatchSession();

    expect(
      useOCRStore.getState().processedNumbers,
    ).toEqual([]);

    const newBatchResult = parseInCurrentSession(
      "1 PEMILIK SEPEDA MOTOR",
    );

    expect(newBatchResult.recognizedRecords).toHaveLength(1);
    expect(newBatchResult.duplicateRecords).toHaveLength(0);
  });

  it("memilih record kendaraan bernomor besar daripada header numerik kosong", () => {
    const rawOCR = [
      "5",
      "",
      "60 [5637749 24/07/2028 BM 38507 |SMAN MOBIL PENUMPANG [MINIBUS",
      "2056 [FUTH =|",
    ].join("\n");

    const result = parseJenisKendaraan(rawOCR);

    expect(result.records).toHaveLength(1);
    expect(result.records[0]).toMatchObject({
      nomor: 60,
      category: "DP",
      matchedKeyword: "MOBIL PENUMPANG",
      status: "recognized",
    });
    expect(result.DP).toBe(1);
    expect(result.total).toBe(1);
  });
});
