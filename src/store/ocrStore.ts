import { create } from "zustand";
import type { OCRResult } from "../types/ocr";
import type { STCKRecord } from "../types/parser";

interface OCRStore {
  result: OCRResult | null;
  processedNumbers: number[];
  setResult: (result: OCRResult) => void;
  markProcessedNumbers: (numbers: Iterable<number>) => void;
  completeReview: (records: readonly STCKRecord[]) => void;
  startBatchSession: () => void;
  clear: () => void;
}

function mergeProcessedNumbers(
  current: readonly number[],
  incoming: Iterable<number>,
): number[] {
  return [...new Set([...current, ...incoming])].sort(
    (a, b) => a - b,
  );
}

export const useOCRStore = create<OCRStore>((set) => ({
  result: null,
  processedNumbers: [],

  setResult: (result) => set({ result }),

  markProcessedNumbers: (numbers) =>
    set((state) => ({
      processedNumbers: mergeProcessedNumbers(
        state.processedNumbers,
        numbers,
      ),
    })),

  completeReview: (records) =>
    set((state) => ({
      processedNumbers: mergeProcessedNumbers(
        state.processedNumbers,
        records
          .filter((record) => record.status !== "duplicate")
          .map((record) => record.nomor),
      ),
    })),

  startBatchSession: () =>
    set({
      processedNumbers: [],
    }),

  clear: () => set({ result: null }),
}));
