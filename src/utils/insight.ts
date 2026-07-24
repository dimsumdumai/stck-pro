import type { HistoryItem } from "../types/history";
import { calculateStatistic } from "./statistic";
import type { InsightItem } from "../types/insight";

export function buildInsight(
  history: HistoryItem[]
): InsightItem[] {
  const statistic = calculateStatistic(history);

  const insights: InsightItem[] = [];

  if (statistic.totalScan === 0) {
    insights.push({
      type: "warning",
      title: "Belum Ada Data",
      description:
        "Belum ada riwayat scan STCK yang tersimpan.",
    });

    return insights;
  }

  const totalVehicle =
    statistic.vehicle.C1 +
    statistic.vehicle.DP +
    statistic.vehicle.F +
    statistic.vehicle.EP;

  const c1Percent =
    totalVehicle === 0
      ? 0
      : (statistic.vehicle.C1 / totalVehicle) * 100;

  if (c1Percent >= 60) {
    insights.push({
      type: "info",
      title: "C1 Mendominasi",
      description: `Kendaraan golongan C1 mendominasi ${c1Percent.toFixed(
        1
      )}% dari seluruh kendaraan.`,
    });
  }

  if (statistic.averageUnit >= 30) {
    insights.push({
      type: "success",
      title: "Produktivitas Tinggi",
      description: `Rata-rata ${statistic.averageUnit.toFixed(
        1
      )} kendaraan per scan.`,
    });
  } else {
    insights.push({
      type: "warning",
      title: "Produktivitas Rendah",
      description: `Rata-rata baru ${statistic.averageUnit.toFixed(
        1
      )} kendaraan per scan.`,
    });
  }

  insights.push({
    type: "info",
    title: "Total SWDKLLJ",
    description: `Rp ${statistic.totalSWDKLLJ.toLocaleString(
      "id-ID"
    )} telah berhasil dihimpun.`,
  });

  return insights;
}