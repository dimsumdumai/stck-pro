import { create } from "zustand";

import type { HistoryItem } from "../types/history";

import {
  getHistory,
  saveHistory,
  clearHistory,
} from "../repositories/historyRepository";

type HistoryStore = {
  history: HistoryItem[];

  refreshHistory: () => void;

  addHistory: (item: HistoryItem) => void;

  removeHistory: (id: string) => void;

  clearAll: () => void;
};

export const useHistoryStore = create<HistoryStore>((set) => ({
  history: getHistory(),

  refreshHistory: () => {
    set({
      history: getHistory(),
    });
  },

  addHistory: (item) => {
    saveHistory(item);

    set({
      history: getHistory(),
    });
  },

  removeHistory: (id) => {
    const history = getHistory().filter(
      (item) => item.id !== id
    );

    localStorage.setItem(
      "stck_history",
      JSON.stringify(history)
    );

    set({
      history,
    });
  },

  clearAll: () => {
    clearHistory();

    set({
      history: [],
    });
  },
}));