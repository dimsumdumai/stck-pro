import { create } from "zustand";
import type { OCRResult } from "../types/ocr";
import type { STCKRecord } from "../types/parser";

interface OCRStore {
  result: OCRResult | null;
  batchSessionId: string;
  batchSessionDate: string;
  batchSessionSequence: number;
  processedNumbers: number[];
  setResult: (result: OCRResult) => void;
  markProcessedNumbers: (numbers: Iterable<number>) => void;
  completeReview: (records: readonly STCKRecord[]) => void;
  startBatchSession: () => void;
  clear: () => void;
}

type BatchSessionIdentity = Pick<
  OCRStore,
  | "batchSessionId"
  | "batchSessionDate"
  | "batchSessionSequence"
>;

function getLocalDateCode(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}${month}${day}`;
}

function createBatchSessionIdentity(
  previous?: BatchSessionIdentity,
): BatchSessionIdentity {
  const batchSessionDate = getLocalDateCode(new Date());
  const batchSessionSequence =
    previous?.batchSessionDate === batchSessionDate
      ? previous.batchSessionSequence + 1
      : 1;

  return {
    batchSessionId:
      `${batchSessionDate}-` +
      String(batchSessionSequence).padStart(3, "0"),
    batchSessionDate,
    batchSessionSequence,
  };
}

function mergeProcessedNumbers(
  current: readonly number[],
  incoming: Iterable<number>,
): number[] {
  return [...new Set([...current, ...incoming])].sort(
    (a, b) => a - b,
  );
}

const initialBatchSession = createBatchSessionIdentity();

export const useOCRStore = create<OCRStore>((set) => ({
  result: null,
  ...initialBatchSession,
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
    set((state) => ({
      ...createBatchSessionIdentity(state),
      processedNumbers: [],
      result: null,
    })),

  clear: () => set({ result: null }),
}));
