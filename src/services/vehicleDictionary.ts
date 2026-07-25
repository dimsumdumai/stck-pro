import type { STCKCategory } from "../types/parser";

export const vehicleDictionary = {
  C1: [
    "SEPEDA MOTOR",
    "MOTOR",
  ],

  DP: [
    "MOBIL PENUMPANG",
    "MINIBUS",
    "MINI BUS",
    "JEEP",
    "SEDAN",
  ],

  F: [
    "MOBIL BARANG",
    "PICK UP",
    "PICKUP",
    "DOUBLE CABIN",
    "PICK UP DOUBLE CABIN",
    "BLIND VAN",
    "TRUCK",
    "TRUK",
  ],

  EP: [
    "MICROBUS",
    "MICRO BUS",
    "MOBIL BUS",
    "BUS",
  ],
} as const satisfies Record<STCKCategory, readonly string[]>;
