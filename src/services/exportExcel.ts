import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

type Data = {
  golongan: string;
  unit: number;
};

const tarif = {
  C1: 5700,
  DP: 14700,
  F: 16400,
  EP: 15500,
};

export function exportExcel(data: Data[]) {
  const rows = data.map((item) => ({
    Golongan: item.golongan,
    Unit: item.unit,
    Tarif: tarif[item.golongan as keyof typeof tarif],
    Total:
      item.unit *
      tarif[item.golongan as keyof typeof tarif],
  }));

  const totalUnit = rows.reduce((a, b) => a + b.Unit, 0);
  const totalSW = rows.reduce((a, b) => a + b.Total, 0);

  rows.push({
    Golongan: "",
    Unit: 0,
    Tarif: 0,
    Total: 0,
  });

  rows.push({
    Golongan: "TOTAL",
    Unit: totalUnit,
    Tarif: 0,
    Total: totalSW,
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Rekap STCK"
  );

  const excelBuffer = XLSX.write(workbook, {
    bookType: "xlsx",
    type: "array",
  });

  const blob = new Blob([excelBuffer], {
    type: "application/octet-stream",
  });

  saveAs(blob, "Rekap_STCK.xlsx");
}