import { describe, expect, it } from "vitest";

import {
  buildRecords,
  correctOCR,
  extractRecordNumber,
  normalize,
  parseJenisKendaraan,
} from "./parser";

describe("Parser V3", () => {
  it("membaca satu record dalam satu baris", () => {
    const result = parseJenisKendaraan(
      "1 IRMANSYAH HARAHAP MOBIL BARANG PICK UP",
    );

    expect(result.records).toHaveLength(1);
    expect(result.records[0]).toMatchObject({
      nomor: 1,
      normalizedText:
        "IRMANSYAH HARAHAP MOBIL BARANG PICK UP",
      category: "F",
      status: "recognized",
      confidence: 100,
    });
    expect(result).toMatchObject({
      F: 1,
      total: 1,
    });
  });

  it("menggabungkan satu record yang terpecah menjadi beberapa baris OCR", () => {
    const records = buildRecords([
      "1",
      "IRMANSYAH HARAHAP",
      "MOBIL PENUMPANG",
      "MINIBUS",
    ].join("\n"));

    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      nomor: 1,
      normalizedText:
        "IRMANSYAH HARAHAP MOBIL PENUMPANG MINIBUS",
    });

    const result = parseJenisKendaraan(
      records[0].rawText,
    );

    expect(result.DP).toBe(1);
  });

  it("membangun beberapa record berurutan berdasarkan nomor", () => {
    const result = parseJenisKendaraan([
      "1",
      "IRMANSYAH HARAHAP",
      "MOBIL PENUMPANG",
      "MINIBUS",
      "2",
      "RIDHO PRATAMA",
      "MOBIL BARANG",
      "PICK UP",
      "3",
      "BUDI",
      "SEPEDA MOTOR",
    ].join("\n"));

    expect(result.records.map((record) => record.nomor))
      .toEqual([1, 2, 3]);
    expect(result).toMatchObject({
      C1: 1,
      DP: 1,
      F: 1,
      EP: 0,
      total: 3,
    });
  });

  it("menerima nomor berformat 12, 12., dan 12 |", () => {
    expect(extractRecordNumber("12")).toBe(12);
    expect(extractRecordNumber("12.")).toBe(12);
    expect(extractRecordNumber("12 |")).toBe(12);

    const records = buildRecords([
      "12 BUDI SEPEDA MOTOR",
      "13. SARI MOBIL BARANG",
      "14 | ANDI MOBIL BUS",
    ].join("\n"));

    expect(records.map((record) => record.nomor))
      .toEqual([12, 13, 14]);
  });

  it("menandai nomor overlap sebagai duplicate dan hanya menghitung nomor baru", () => {
    const firstUpload = parseJenisKendaraan([
      "1 SEPEDA MOTOR",
      "2 SEPEDA MOTOR",
      "3 SEPEDA MOTOR",
      "4 SEPEDA MOTOR",
      "5 SEPEDA MOTOR",
    ].join("\n"));
    const secondUpload = parseJenisKendaraan([
      "4 SEPEDA MOTOR",
      "5 SEPEDA MOTOR",
      "6 SEPEDA MOTOR",
      "7 SEPEDA MOTOR",
      "8 SEPEDA MOTOR",
    ].join("\n"), firstUpload.processedNumbers);

    expect(
      secondUpload.duplicateRecords.map(
        (record) => record.nomor,
      ),
    ).toEqual([4, 5]);
    expect(
      secondUpload.recognizedRecords.map(
        (record) => record.nomor,
      ),
    ).toEqual([6, 7, 8]);
    expect(secondUpload).toMatchObject({
      C1: 3,
      total: 3,
    });
  });

  it("mengklasifikasikan MOBIL BARANG sebagai F", () => {
    const result = parseJenisKendaraan(
      "1 PEMILIK MOBIL BARANG",
    );

    expect(result.records[0].category).toBe("F");
    expect(result.F).toBe(1);
  });

  it("mengklasifikasikan MOBIL PENUMPANG MINIBUS sebagai DP", () => {
    const result = parseJenisKendaraan(
      "1 PEMILIK MOBIL PENUMPANG MINIBUS",
    );

    expect(result.records[0]).toMatchObject({
      category: "DP",
      matchedKeyword: "MOBIL PENUMPANG",
    });
    expect(result.DP).toBe(1);
  });

  it("mengklasifikasikan MOBIL BUS sebagai EP", () => {
    const result = parseJenisKendaraan(
      "1 PEMILIK MOBIL BUS",
    );

    expect(result.records[0].category).toBe("EP");
    expect(result.EP).toBe(1);
  });

  it("mengklasifikasikan SEPEDA MOTOR sebagai C1", () => {
    const result = parseJenisKendaraan(
      "1 PEMILIK SEPEDA MOTOR",
    );

    expect(result.records[0].category).toBe("C1");
    expect(result.C1).toBe(1);
  });

  it("tidak menghitung record unknown", () => {
    const result = parseJenisKendaraan(
      "1 PEMILIK KENDARAAN TIDAK TERBACA",
    );

    expect(result.unknownRecords).toHaveLength(1);
    expect(result.unknownRecords[0]).toMatchObject({
      status: "unknown",
      confidence: 0,
    });
    expect(result.total).toBe(0);
  });

  it("tidak mendeteksi BUS di dalam kata MINIBUS", () => {
    const result = parseJenisKendaraan(
      "1 PEMILIK MINIBUS",
    );

    expect(result.records[0]).toMatchObject({
      category: "DP",
      matchedKeyword: "MINIBUS",
    });
    expect(result.EP).toBe(0);
  });

  it("menyimpan record terakhir tanpa membutuhkan nomor berikutnya", () => {
    const records = buildRecords([
      "1 BUDI SEPEDA MOTOR",
      "2 SARI",
      "MOBIL BARANG",
      "PICK UP",
    ].join("\n"));

    expect(records).toHaveLength(2);
    expect(records[1]).toMatchObject({
      nomor: 2,
      normalizedText: "SARI MOBIL BARANG PICK UP",
    });
  });

  it("menormalisasi alias OCR tanpa menghilangkan baris atau angka", () => {
    const raw = [
      "12 | MOBILPENUMPANG MINIBIS",
      "13. MOBILBARANG PICKUF",
      "14 SEPEDAMOTOR",
      "15 MICRO BUS",
    ].join("\n");

    expect(normalize(raw).split("\n")).toHaveLength(4);
    expect(correctOCR(raw)).toBe([
      "12 MOBIL PENUMPANG MINIBUS",
      "13 MOBIL BARANG PICK UP",
      "14 SEPEDA MOTOR",
      "15 MICROBUS",
    ].join("\n"));

    const result = parseJenisKendaraan(
      "12 PEMILIK MOBILPENUMPANG MINIBIS",
    );

    expect(result.records[0]).toMatchObject({
      category: "DP",
      confidence: 95,
    });
  });
});
