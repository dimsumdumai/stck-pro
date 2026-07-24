import type { HistoryItem } from "../types/history";
import { calculateStatistic } from "./statistic";
import { buildInsight } from "./insight";
import { buildAnalytics } from "./analytics";
import { buildRecommendation } from "./recommendation";
import { buildOperationalScore } from "./score";

export function buildDashboard(
  history: HistoryItem[]
) {
  const statistic = calculateStatistic(history);

  const today = new Date().toLocaleDateString("id-ID");

  const scanHariIni = history.filter((item) =>
    item.tanggal.startsWith(today)
  ).length;

  const recentHistory = history
    .slice()
    .reverse()
    .slice(0, 5);

  const vehicleArray = [
    {
      name: "C1",
      value: statistic.vehicle.C1,
    },
    {
      name: "DP",
      value: statistic.vehicle.DP,
    },
    {
      name: "F",
      value: statistic.vehicle.F,
    },
    {
      name: "EP",
      value: statistic.vehicle.EP,
    },
  ];

  const topVehicle = vehicleArray.reduce((prev, current) =>
    current.value > prev.value ? current : prev
  );

  const targetHarian = 250;

  const progressTarget = Math.min(
    (statistic.totalUnit / targetHarian) * 100,
    100
  );

  return {
    ...statistic,

    scanHariIni,

    recentHistory,

    topVehicle,

    targetHarian,

    progressTarget,

    insights: buildInsight(history),

    analytics: buildAnalytics(history),

    recommendations: buildRecommendation(history),

    score: buildOperationalScore(history),
  };
}