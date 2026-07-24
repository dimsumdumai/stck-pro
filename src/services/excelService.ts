import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import type { HistoryItem } from "../types/history";

export function exportHistoryExcel(
  history: HistoryItem[]
) {
  const rows = history.map((item) => ({
    Tanggal: item.tanggal,
    File: item.fileName,
    C1: item.C1,
    DP: item.DP,
    F: item.F,
    EP: item.EP,
    "Total Unit": item.totalUnit,
    "Total SWDKLLJ": item.totalSWDKLLJ,
  }));

  const worksheet =
    XLSX.utils.json_to_sheet(rows);

  const workbook =
    XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "History"
  );

  const buffer =
    XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

  saveAs(
    new Blob([buffer]),
    "History STCK.xlsx"
  );
}