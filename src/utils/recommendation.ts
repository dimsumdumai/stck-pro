import type { HistoryItem } from "../types/history";
import { calculateStatistic } from "./statistic";

export interface Recommendation {
  type: "success" | "warning" | "info";
  title: string;
  description: string;
}

export function buildRecommendation(
  history: HistoryItem[]
): Recommendation[] {
  const statistic = calculateStatistic(history);

  const recommendations: Recommendation[] = [];

  if (statistic.totalScan === 0) {
    recommendations.push({
      type: "warning",
      title: "Belum Ada Aktivitas",
      description:
        "Belum terdapat riwayat scan. Mulailah melakukan proses OCR.",
    });

    return recommendations;
  }

  const totalVehicle =
    statistic.vehicle.C1 +
    statistic.vehicle.DP +
    statistic.vehicle.F +
    statistic.vehicle.EP;

  const percentDP =
    totalVehicle === 0
      ? 0
      : (statistic.vehicle.DP / totalVehicle) * 100;

  if (percentDP < 15) {
    recommendations.push({
      type: "warning",
      title: "Optimalkan Kendaraan DP",
      description:
        "Proporsi kendaraan DP masih rendah. Tingkatkan proses scan kendaraan golongan DP.",
    });
  }

  if (statistic.averageUnit >= 30) {
    recommendations.push({
      type: "success",
      title: "Produktivitas Sangat Baik",
      description:
        "Rata-rata kendaraan per scan sudah berada di atas target.",
    });
  } else {
    recommendations.push({
      type: "info",
      title: "Tingkatkan Produktivitas",
      description:
        "Cobalah meningkatkan jumlah kendaraan dalam setiap proses scan.",
    });
  }

  if (statistic.totalSWDKLLJ >= 10_000_000) {
    recommendations.push({
      type: "success",
      title: "Penerimaan Sangat Baik",
      description:
        "Akumulasi SWDKLLJ telah melewati Rp10 juta.",
    });
  }

  return recommendations;
}