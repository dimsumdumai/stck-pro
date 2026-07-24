import type { HistoryItem } from "../types/history";

export type SortType =
  | "newest"
  | "oldest"
  | "unit"
  | "swdkllj";

export function filterHistory(
  history: HistoryItem[],
  keyword: string,
  golongan: string,
  sort: SortType
) {
  let data = [...history];

  // Search
  if (keyword.trim() !== "") {
    const key = keyword.toLowerCase();

    data = data.filter((item) =>
      JSON.stringify(item)
        .toLowerCase()
        .includes(key)
    );
  }

  // Filter Golongan
  if (golongan !== "ALL") {
    data = data.filter((item) => {
      switch (golongan) {
        case "C1":
          return item.C1 > 0;
        case "DP":
          return item.DP > 0;
        case "F":
          return item.F > 0;
        case "EP":
          return item.EP > 0;
        default:
          return true;
      }
    });
  }

  // Sorting
  switch (sort) {
    case "oldest":
      data.sort(
        (a, b) =>
          new Date(a.tanggal).getTime() -
          new Date(b.tanggal).getTime()
      );
      break;

    case "unit":
      data.sort(
        (a, b) => b.totalUnit - a.totalUnit
      );
      break;

    case "swdkllj":
      data.sort(
        (a, b) => b.totalSWDKLLJ - a.totalSWDKLLJ
      );
      break;

    default:
      data.sort(
        (a, b) =>
          new Date(b.tanggal).getTime() -
          new Date(a.tanggal).getTime()
      );
  }

  return data;
}