import type { HistoryItem } from "../types/history";

export function calculateStatistic(history: HistoryItem[]) {
  const statistic = {
    totalScan: history.length,
    totalUnit: 0,
    totalSWDKLLJ: 0,

    vehicle: {
      C1: 0,
      DP: 0,
      F: 0,
      EP: 0,
    },
  };

  history.forEach((item) => {
    statistic.totalUnit += item.totalUnit;
    statistic.totalSWDKLLJ += item.totalSWDKLLJ;

    statistic.vehicle.C1 += item.C1;
    statistic.vehicle.DP += item.DP;
    statistic.vehicle.F += item.F;
    statistic.vehicle.EP += item.EP;
  });

  return {
    ...statistic,

    averageUnit:
      statistic.totalScan === 0
        ? 0
        : statistic.totalUnit / statistic.totalScan,

    averageSWDKLLJ:
      statistic.totalScan === 0
        ? 0
        : statistic.totalSWDKLLJ / statistic.totalScan,
  };
}