import type { HistoryItem } from "../types/history";

export interface Analytics {
  busiestDay: string;
  busiestScan: number;

  highestSWDay: string;
  highestSW: number;

  averageVehiclePerDay: number;

  averageSWPerDay: number;

  growth: number;

  prediction: number;
}

export function buildAnalytics(
  history: HistoryItem[]
): Analytics {
  if (history.length === 0) {
    return {
      busiestDay: "-",
      busiestScan: 0,

      highestSWDay: "-",
      highestSW: 0,

      averageVehiclePerDay: 0,

      averageSWPerDay: 0,

      growth: 0,

      prediction: 0,
    };
  }

  // ================================
  // Kelompokkan data per tanggal
  // ================================

  const grouped = new Map<
    string,
    {
      unit: number;
      sw: number;
      scan: number;
    }
  >();

  history.forEach((item) => {
    const current = grouped.get(item.tanggal);

    if (current) {
      current.unit += item.totalUnit;
      current.sw += item.totalSWDKLLJ;
      current.scan++;
    } else {
      grouped.set(item.tanggal, {
        unit: item.totalUnit,
        sw: item.totalSWDKLLJ,
        scan: 1,
      });
    }
  });

  const daily = Array.from(grouped.entries()).map(
    ([tanggal, value]) => ({
      tanggal,
      ...value,
    })
  );

  // ================================
  // Hari tersibuk
  // ================================

  const busiest = daily.reduce((prev, current) =>
    current.unit > prev.unit ? current : prev
  );

  // ================================
  // SWDKLLJ terbesar
  // ================================

  const highestSW = daily.reduce((prev, current) =>
    current.sw > prev.sw ? current : prev
  );

  // ================================
  // Rata-rata
  // ================================

  const totalVehicle = daily.reduce(
    (sum, item) => sum + item.unit,
    0
  );

  const totalSW = daily.reduce(
    (sum, item) => sum + item.sw,
    0
  );

  const averageVehiclePerDay =
    totalVehicle / daily.length;

  const averageSWPerDay =
    totalSW / daily.length;

  // ================================
  // Growth (2 hari terakhir)
  // ================================

  let growth = 0;

  if (daily.length >= 2) {
    const yesterday = daily[daily.length - 2];
    const today = daily[daily.length - 1];

    if (yesterday.unit > 0) {
      growth =
        ((today.unit - yesterday.unit) /
          yesterday.unit) *
        100;
    }
  }

  // ================================
  // Prediksi akhir bulan
  // ================================

  const now = new Date();

  const totalDay = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0
  ).getDate();

  const prediction =
    averageVehiclePerDay * totalDay;

  return {
    busiestDay: busiest.tanggal,
    busiestScan: busiest.unit,

    highestSWDay: highestSW.tanggal,
    highestSW: highestSW.sw,

    averageVehiclePerDay,

    averageSWPerDay,

    growth,

    prediction,
  };
}