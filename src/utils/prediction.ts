import type { HistoryItem } from "../types/history";

export interface Prediction {
  estimatedTotalUnit: number;
  estimatedTotalSWDKLLJ: number;
  remainingDay: number;
  confidence: number;
}

export function buildPrediction(
  history: HistoryItem[]
): Prediction {

  if (history.length === 0) {
    return {
      estimatedTotalUnit: 0,
      estimatedTotalSWDKLLJ: 0,
      remainingDay: 0,
      confidence: 0,
    };
  }

  const now = new Date();

  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const monthly = history.filter(item => {

    const d = new Date(item.tanggal);

    return (
      d.getMonth() === currentMonth &&
      d.getFullYear() === currentYear
    );

  });

  const totalUnit = monthly.reduce(
    (sum, item) => sum + item.totalUnit,
    0
  );

  const totalSW = monthly.reduce(
    (sum, item) => sum + item.totalSWDKLLJ,
    0
  );

  const passedDay = now.getDate();

  const totalDay = new Date(
    currentYear,
    currentMonth + 1,
    0
  ).getDate();

  const remainingDay =
    totalDay - passedDay;

  const averageUnit =
    totalUnit / Math.max(passedDay, 1);

  const averageSW =
    totalSW / Math.max(passedDay, 1);

  return {

    estimatedTotalUnit:
      Math.round(
        averageUnit * totalDay
      ),

    estimatedTotalSWDKLLJ:
      Math.round(
        averageSW * totalDay
      ),

    remainingDay,

    confidence:
      Math.min(
        (passedDay / totalDay) * 100,
        100
      ),

  };
}