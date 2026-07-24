import { create } from "zustand";

import { useDashboardStore } from "./dashboardStore";
import { useChartStore } from "./chartStore";

type AppStore = {
  refreshAll: () => void;
};

export const useAppStore = create<AppStore>(() => ({
  refreshAll: () => {
    useDashboardStore
      .getState()
      .refreshDashboard();

    useChartStore
      .getState()
      .refreshCharts();
  },
}));