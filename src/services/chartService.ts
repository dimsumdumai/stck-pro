import type { HistoryItem } from "../types/history";

/**
 * Trend Scan Harian
 */
export function buildWeeklyTrend(
  history: HistoryItem[]
) {
  const map = new Map<string, number>();

  history.forEach((item) => {
    const day = item.tanggal.split(",")[0];

    map.set(day, (map.get(day) ?? 0) + 1);
  });

  return Array.from(map.entries())
    .map(([day, scan]) => ({
      day,
      scan,
    }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * Trend SWDKLLJ Harian
 */
export function buildSWTrend(
  history: HistoryItem[]
) {
  const map = new Map<string, number>();

  history.forEach((item) => {
    const day = item.tanggal.split(",")[0];

    map.set(
      day,
      (map.get(day) ?? 0) +
        item.totalSWDKLLJ
    );
  });

  return Array.from(map.entries())
    .map(([day, value]) => ({
      day,
      value,
    }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * Distribusi Kendaraan
 */
export function buildVehicleDistribution(
  history: HistoryItem[]
) {
  const vehicle = {
    C1: 0,
    DP: 0,
    F: 0,
    EP: 0,
  };

  history.forEach((item) => {
    vehicle.C1 += item.C1;
    vehicle.DP += item.DP;
    vehicle.F += item.F;
    vehicle.EP += item.EP;
  });

  return [
    {
      name: "C1",
      value: vehicle.C1,
    },
    {
      name: "DP",
      value: vehicle.DP,
    },
    {
      name: "F",
      value: vehicle.F,
    },
    {
      name: "EP",
      value: vehicle.EP,
    },
  ];
}

/**
 * Semua data chart
 */
export function buildChartData(
  history: HistoryItem[]
) {
  return {
    weeklyTrend: buildWeeklyTrend(history),
    swTrend: buildSWTrend(history),
    vehicleDistribution:
      buildVehicleDistribution(history),
  };
}