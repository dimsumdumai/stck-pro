import { TARIF } from "../constants/tarif";
import type { ParserResult } from "../types/parser.ts";

export function calculateSummary(hasil: ParserResult) {
  const totalUnit =
    hasil.C1 +
    hasil.DP +
    hasil.F +
    hasil.EP;

  const totalSWDKLLJ =
    hasil.C1 * TARIF.C1 +
    hasil.DP * TARIF.DP +
    hasil.F * TARIF.F +
    hasil.EP * TARIF.EP;

  return {
    totalUnit,
    totalSWDKLLJ,
  };
}

export function createTableData(hasil: ParserResult) {
  return [
    {
      id: 1,
      golongan: "C1",
      unit: hasil.C1,
    },
    {
      id: 2,
      golongan: "DP",
      unit: hasil.DP,
    },
    {
      id: 3,
      golongan: "F",
      unit: hasil.F,
    },
    {
      id: 4,
      golongan: "EP",
      unit: hasil.EP,
    },
  ];
}