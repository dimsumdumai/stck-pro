import { create } from "zustand";
import { useHistoryStore } from "./historyStore";
import { buildDashboard } from "../utils/dashboard";

type DashboardData = ReturnType<typeof buildDashboard>;

type DashboardStore = {
  dashboard: DashboardData;
  refreshDashboard: () => void;
};

function getDashboardState() {
  return {
    dashboard: buildDashboard(
      useHistoryStore.getState().history
    ),
  };
}

export const useDashboardStore =
  create<DashboardStore>((set) => ({
    ...getDashboardState(),

    refreshDashboard: () =>
      set(getDashboardState()),
  }));