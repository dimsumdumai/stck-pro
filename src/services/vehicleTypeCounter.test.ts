import { describe, expect, it } from "vitest";

import { countVehicleTypes } from "./vehicleTypeCounter";

describe("vehicle type counter", () => {
  it("menghitung satu baris maksimal satu unit", () => {
    const result = countVehicleTypes(
      "MOBIL PENUMPANG MINIBUS JEEP",
    );

    expect(result.DP).toBe(1);
    expect(result.total).toBe(1);
    expect(result.recognizedLines).toHaveLength(1);
  });

  it("MOBIL PENUMPANG MINIBUS menjadi DP satu unit", () => {
    const result = countVehicleTypes(
      "MOBIL PENUMPANG MINIBUS",
    );

    expect(result).toMatchObject({
      DP: 1,
      EP: 0,
      total: 1,
    });
    expect(
      result.recognizedLines[0]?.matchedKeyword,
    ).toBe("MOBIL PENUMPANG");
  });

  it("MOBIL BARANG PICK UP DOUBLE CABIN menjadi F satu unit", () => {
    const result = countVehicleTypes(
      "MOBIL BARANG PICK UP DOUBLE CABIN",
    );

    expect(result.F).toBe(1);
    expect(result.total).toBe(1);
  });

  it("MINIBUS tidak dihitung sebagai BUS atau EP", () => {
    const result = countVehicleTypes("MINIBUS");

    expect(result.DP).toBe(1);
    expect(result.EP).toBe(0);
    expect(result.total).toBe(1);
  });

  it("MOBIL BUS menjadi EP satu unit", () => {
    const result = countVehicleTypes("MOBIL BUS");

    expect(result.EP).toBe(1);
    expect(result.total).toBe(1);
    expect(
      result.recognizedLines[0]?.matchedKeyword,
    ).toBe("MOBIL BUS");
  });

  it.each([
    ["MOBILPENUMPANG", "MOBIL PENUMPANG"],
    ["MOBILBARANG", "MOBIL BARANG"],
    ["IMOBILPENUMPANG", "MOBIL PENUMPANG"],
    ["MOBIL PENDMPANG", "MOBIL PENUMPANG"],
  ])(
    "menormalisasi alias eksplisit %s",
    (rawLine, normalizedLine) => {
      const result = countVehicleTypes(rawLine);

      expect(result.total).toBe(1);
      expect(
        result.recognizedLines[0]?.normalizedLine,
      ).toBe(normalizedLine);
    },
  );

  it("memasukkan baris tanpa phrase ke unknown", () => {
    const result = countVehicleTypes(
      "JENIS KENDARAAN\nTIDAK TERBACA",
    );

    expect(result.total).toBe(0);
    expect(result.unknownLines).toEqual([
      "JENIS KENDARAAN",
      "TIDAK TERBACA",
    ]);
  });

  it("tidak membutuhkan nomor urut untuk menghitung kendaraan", () => {
    const result = countVehicleTypes(
      "MOBIL PENUMPANG\nMOBIL BARANG\nSEPEDA MOTOR",
    );

    expect(result).toMatchObject({
      C1: 1,
      DP: 1,
      F: 1,
      EP: 0,
      total: 3,
    });
  });

  it("baris yang sama pada screenshot berbeda tetap dihitung", () => {
    const first = countVehicleTypes(
      "MOBIL PENUMPANG\nMOBIL BARANG",
    );
    const second = countVehicleTypes(
      "MOBIL PENUMPANG\nMOBIL BARANG",
    );

    expect(first.total).toBe(2);
    expect(second).toEqual(first);
  });

  it("menangani separator OCR secara deterministik", () => {
    const result = countVehicleTypes(
      "[MOBILPENUMPANG] | MINIBUS",
    );

    expect(result.DP).toBe(1);
    expect(result.total).toBe(1);
  });
});
