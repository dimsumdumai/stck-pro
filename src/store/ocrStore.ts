import { create } from "zustand";
import type { OCRResult } from "../types/ocr";

interface OCRStore {
  result: OCRResult | null;
  processedNumbers: number[];
  setResult: (result: OCRResult) => void;
  markProcessedNumbers: (numbers: Iterable<number>) => void;
  resetProcessedNumbers: () => void;
  clear: () => void;
}

export const useOCRStore = create<OCRStore>((set) => ({
  result: null,
  processedNumbers: [],

  setResult: (result) => set({ result }),

  markProcessedNumbers: (numbers) =>
    set((state) => ({
      processedNumbers: [
        ...new Set([
          ...state.processedNumbers,
          ...numbers,
        ]),
      ].sort((a, b) => a - b),
    })),

  resetProcessedNumbers: () =>
    set({ processedNumbers: [] }),

  clear: () => set({ result: null }),
}));
