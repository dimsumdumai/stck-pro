import { create } from "zustand";

import { useHistoryStore } from "./historyStore";

import { buildChartData } from "../services/chartService";

type ChartData = ReturnType<
  typeof buildChartData
>;

type ChartStore = ChartData & {
  refreshCharts: () => void;
};

function getState() {
  return buildChartData(
    useHistoryStore.getState().history
  );
}

export const useChartStore =
  create<ChartStore>((set) => ({
    ...getState(),

    refreshCharts: () =>
      set(getState()),
  }));