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

describe("Parser V4 session integration", () => {
  beforeEach(() => {
    useOCRStore.setState({
      result: null,
      processedNumbers: [],
    });
  });

  it("tidak memasukkan numeric noise ke session", () => {
    useOCRStore.getState().startBatchSession();

    const noiseResult = parseInCurrentSession(
      "1 PEMILIK KENDARAAN TIDAK TERBACA",
    );

    expect(noiseResult.records).toHaveLength(0);
    expect(noiseResult.unknownRecords).toHaveLength(0);
    expect(noiseResult.newlyProcessedNumbers).toEqual([]);
    expect(
      useOCRStore.getState().processedNumbers,
    ).toEqual([]);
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

  it("membangun record V4 dari segmentasi raw OCR STCK nyata", () => {
    const rawOCR = [
      "#1 Menu Program v.4.0.1 - [Laporan Cetak STC K] — x",
      "& Program Data Master Transaksi Setting Program _Laporan Tools NO",
      "PE lr il: a WO",
      "Per Tanggal",
      "",
      "Tanagal [24 Ju 2026 | S/d [24.0uly 2026 |",
      "",
      "5",
      "",
      "[96 [seared [p/o7/205 [BM SBGSWY [HEWDRA  [MOBILPENUMPANG  [MINBUS 2005 [PTH |",
      "",
      "[98 [sarees [24/07/2056 [BM SB8SYY [HENDVBESTARI [MOBILPENUMPANG  [MINBUS [2006 [PTH |",
      "",
      "[93 |se37es7 [24/07/2056 [BM S88SYY [HENDVBESTARI ~~ [MOBILPENUMPANG [MINIBUS [2006 |PUTH |",
      "",
      "120 [5637808 24/07/2028 BM 9910 |YASSIR SUHARI ABBAS NASUTION MOBIL PENUMPANG JEEP. 20% [FUTH =|",
      "Jumat, 24 Juli 2026 ste CAPs [NUM | INS [DESKTOPHEILORD |(c)Maret2011 | MySalv 5627-40",
      "@ Oo 9% en & O@ B AT zW MG es Bl",
    ].join("\n");

    const result = parseJenisKendaraan(rawOCR);

    expect(
      result.recognizedRecords.map((record) => record.nomor),
    ).toEqual([96, 98, 93, 120]);
    expect(result.recognizedRecords).toHaveLength(4);
    expect(result.duplicateRecords).toHaveLength(0);
    expect(result.unknownRecords).toHaveLength(0);
    expect(result.DP).toBe(4);
    expect(result.total).toBe(4);
  });
});
