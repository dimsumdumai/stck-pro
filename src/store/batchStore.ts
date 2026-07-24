import { create } from "zustand";
import type { ProcessSTCKResult } from "../services/processSTCK";

interface BatchStore {

  results: ProcessSTCKResult[];

  processing: boolean;

  progress: number;

  current: number;

  total: number;

  setProcessing: (value: boolean) => void;

  setProgress: (
    progress: number,
    current: number,
    total: number
  ) => void;

  addResult: (result: ProcessSTCKResult) => void;

  clear: () => void;
}

export const useBatchStore = create<BatchStore>((set) => ({

  results: [],

  processing: false,

  progress: 0,

  current: 0,

  total: 0,

  setProcessing: (processing) =>
    set({ processing }),

  setProgress: (progress, current, total) =>
    set({
      progress,
      current,
      total,
    }),

  addResult: (result) =>
    set((state) => ({
      results: [...state.results, result],
    })),

  clear: () =>
    set({
      results: [],
      processing: false,
      progress: 0,
      current: 0,
      total: 0,
    }),

}));