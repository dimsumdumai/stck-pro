import type { HistoryItem } from "../types/history";
import { calculateStatistic } from "./statistic";

export interface OperationalScore {
  score: number;
  grade: string;
  color: string;

  productivity: number;
  swdkllj: number;
  distribution: number;
  target: number;
}

export function buildOperationalScore(
  history: HistoryItem[]
): OperationalScore {

  const statistic = calculateStatistic(history);

  if (history.length === 0) {
    return {
      score: 0,
      grade: "No Data",
      color: "gray",

      productivity: 0,
      swdkllj: 0,
      distribution: 0,
      target: 0,
    };
  }

  // ===========================
  // Produktivitas (30)
  // ===========================

  const productivity = Math.min(
    (statistic.averageUnit / 30) * 30,
    30
  );

  // ===========================
  // SWDKLLJ (30)
  // ===========================

  const swdkllj = Math.min(
    statistic.totalSWDKLLJ / 500000,
    30
  );

  // ===========================
  // Distribusi Kendaraan (20)
  // ===========================

  const totalVehicle =
    statistic.vehicle.C1 +
    statistic.vehicle.DP +
    statistic.vehicle.F +
    statistic.vehicle.EP;

  const dpRatio =
    totalVehicle === 0
      ? 0
      : statistic.vehicle.DP / totalVehicle;

  const distribution =
    Math.min(dpRatio * 100, 20);

  // ===========================
  // Target (20)
  // ===========================

  const target = Math.min(
    statistic.totalUnit / 12,
    20
  );

  const score =
    productivity +
    swdkllj +
    distribution +
    target;

  let grade = "Poor";
  let color = "red";

  if (score >= 90) {
    grade = "Excellent";
    color = "green";
  } else if (score >= 75) {
    grade = "Very Good";
    color = "emerald";
  } else if (score >= 60) {
    grade = "Good";
    color = "blue";
  } else if (score >= 40) {
    grade = "Fair";
    color = "yellow";
  }

  return {
    score: Math.round(score),
    grade,
    color,

    productivity: Math.round(productivity),
    swdkllj: Math.round(swdkllj),
    distribution: Math.round(distribution),
    target: Math.round(target),
  };
}