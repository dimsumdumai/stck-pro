import type { STCKCounter } from "../types/parser";
import type { HistoryItem } from "../types/history";
import type { STCKRecord } from "../types/parser";

export const SCAN_STCK_PATH = "/calculator";
export const SAVE_SUCCESS_MESSAGE =
  "Scan berhasil disimpan. Siap memproses gambar berikutnya.";

export type ReviewCounter = Pick<
  STCKCounter,
  "C1" | "DP" | "F" | "EP"
>;

export function createReviewCounter(
  result: STCKCounter,
): ReviewCounter {
  return {
    C1: result.C1,
    DP: result.DP,
    F: result.F,
    EP: result.EP,
  };
}

export function createEmptyReviewCounter(): ReviewCounter {
  return {
    C1: 0,
    DP: 0,
    F: 0,
    EP: 0,
  };
}

export function restoreReviewCounter(
  result: STCKCounter,
  setCounter: (counter: ReviewCounter) => void,
): void {
  setCounter(createReviewCounter(result));
}

export type SavingGuard = {
  current: boolean;
};

export type ScanNavigationState = {
  toastMessage: string;
};

type SaveOCRReviewOptions = {
  savingGuard: SavingGuard;
  setSaving: (saving: boolean) => void;
  records: readonly STCKRecord[];
  createHistoryItem: () => HistoryItem;
  completeReview: (records: readonly STCKRecord[]) => void;
  addHistory: (item: HistoryItem) => void;
  clearResult: () => void;
  navigate: (
    path: string,
    state: ScanNavigationState,
  ) => void;
};

export function saveOCRReview({
  savingGuard,
  setSaving,
  records,
  createHistoryItem,
  completeReview,
  addHistory,
  clearResult,
  navigate,
}: SaveOCRReviewOptions): boolean {
  if (savingGuard.current) return false;

  savingGuard.current = true;
  setSaving(true);

  try {
    completeReview(records);
    addHistory(createHistoryItem());
    clearResult();
    navigate(SCAN_STCK_PATH, {
      toastMessage: SAVE_SUCCESS_MESSAGE,
    });

    return true;
  } catch (error) {
    savingGuard.current = false;
    setSaving(false);
    throw error;
  }
}

type CancelActiveScanOptions = {
  confirm: () => boolean;
  clearResult: () => void;
  resetCounter: (counter: ReviewCounter) => void;
  navigate: (path: string) => void;
  imageUrl?: string;
  revokeObjectURL?: (url: string) => void;
};

export function cancelActiveScan({
  confirm,
  clearResult,
  resetCounter,
  navigate,
  imageUrl,
  revokeObjectURL = URL.revokeObjectURL,
}: CancelActiveScanOptions): boolean {
  if (!confirm()) return false;

  if (imageUrl?.startsWith("blob:")) {
    revokeObjectURL(imageUrl);
  }

  resetCounter(createEmptyReviewCounter());
  clearResult();
  navigate(SCAN_STCK_PATH);

  return true;
}
