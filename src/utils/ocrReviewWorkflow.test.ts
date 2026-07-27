import { beforeEach, describe, expect, it, vi } from "vitest";

import { useOCRStore } from "../store/ocrStore";
import type { HistoryItem } from "../types/history";
import type {
  RecordOCRResult,
  VehicleTypeOCRResult,
} from "../types/ocr";
import {
  cancelActiveScan,
  restoreReviewCounter,
  saveOCRReview,
  SAVE_SUCCESS_MESSAGE,
  SCAN_STCK_PATH,
} from "./ocrReviewWorkflow";

const recognizedRecord = {
  nomor: 96,
  rawLines: ["96 MOBIL PENUMPANG MINIBUS"],
  rawText: "96 MOBIL PENUMPANG MINIBUS",
  normalizedText: "MOBIL PENUMPANG MINIBUS",
  category: "DP" as const,
  matchedKeyword: "MOBIL PENUMPANG",
  confidence: 100,
  status: "recognized" as const,
};

const duplicateRecord = {
  ...recognizedRecord,
  nomor: 98,
  status: "duplicate" as const,
};

function createOCRResult(): RecordOCRResult {
  return {
    C1: 0,
    DP: 1,
    F: 0,
    EP: 0,
    total: 1,
    rawText: "96 MOBIL PENUMPANG MINIBUS",
    normalizedText: "96 MOBIL PENUMPANG MINIBUS",
    records: [recognizedRecord, duplicateRecord],
    recognizedRecords: [recognizedRecord],
    duplicateRecords: [duplicateRecord],
    unknownRecords: [],
    newlyProcessedNumbers: [96],
    processedNumbers: [96, 98],
    warnings: [],
    confidence: 100,
    fileName: "scan-stck.jpg",
    imageUrl: "data:image/jpeg;base64,preview",
  };
}

function createVehicleTypeOCRResult(): VehicleTypeOCRResult {
  return {
    C1: 0,
    DP: 1,
    F: 1,
    EP: 0,
    total: 2,
    rawText: "MOBIL PENUMPANG\nMOBIL BARANG",
    normalizedText:
      "MOBIL PENUMPANG\nMOBIL BARANG",
    recognizedLines: [
      {
        rawLine: "MOBIL PENUMPANG",
        normalizedLine: "MOBIL PENUMPANG",
        category: "DP",
        matchedKeyword: "MOBIL PENUMPANG",
      },
      {
        rawLine: "MOBIL BARANG",
        normalizedLine: "MOBIL BARANG",
        category: "F",
        matchedKeyword: "MOBIL BARANG",
      },
    ],
    unknownLines: [],
    mode: "vehicle-type-only",
    engine: "tesseract",
    fileName: "vehicle-types.jpg",
    imageUrl: "data:image/jpeg;base64,preview",
  };
}

function createHistoryItem() {
  return {
    id: "history-96",
    tanggal: "25/07/2026 13.00.00",
    fileName: "scan-stck.jpg",
    C1: 0,
    DP: 1,
    F: 0,
    EP: 0,
    totalUnit: 1,
    totalSWDKLLJ: 14700,
  };
}

describe("OCR Review workflow", () => {
  beforeEach(() => {
    useOCRStore.setState({
      result: createOCRResult(),
      batchSessionId: "20260725-007",
      batchSessionDate: "20260725",
      batchSessionSequence: 7,
      processedNumbers: [91, 92, 96, 98],
    });
  });

  it("Kembalikan Counter hanya mengembalikan nilai form ke hasil parser", () => {
    const result = createOCRResult();
    const stateBefore = useOCRStore.getState();
    const setCounter = vi.fn();

    restoreReviewCounter(result, setCounter);

    expect(setCounter).toHaveBeenCalledWith({
      C1: 0,
      DP: 1,
      F: 0,
      EP: 0,
    });
    expect(useOCRStore.getState().result).toBe(
      stateBefore.result,
    );
    expect(
      useOCRStore.getState().processedNumbers,
    ).toEqual([91, 92, 96, 98]);
    expect(useOCRStore.getState().batchSessionId).toBe(
      "20260725-007",
    );
  });

  it("Save hanya menambah satu history item ketika dipicu dua kali", () => {
    const savedHistory: HistoryItem[] = [];
    const savingGuard = { current: false };
    const setSaving = vi.fn();
    const navigate = vi.fn();
    const options = {
      savingGuard,
      setSaving,
      records: createOCRResult().records,
      createHistoryItem,
      completeReview:
        useOCRStore.getState().completeReview,
      addHistory: (item: HistoryItem) => {
        savedHistory.push(item);
      },
      clearResult: useOCRStore.getState().clear,
      navigate,
    };

    const firstSave = saveOCRReview(options);
    const secondSave = saveOCRReview(options);

    expect(firstSave).toBe(true);
    expect(secondSave).toBe(false);
    expect(savedHistory).toHaveLength(1);
    expect(setSaving).toHaveBeenCalledTimes(1);
  });

  it("Save menghapus result tetapi mempertahankan session", () => {
    const processedNumbersBefore = [
      ...useOCRStore.getState().processedNumbers,
    ];
    const sessionIdBefore =
      useOCRStore.getState().batchSessionId;

    saveOCRReview({
      savingGuard: { current: false },
      setSaving: vi.fn(),
      records: createOCRResult().records,
      createHistoryItem,
      completeReview:
        useOCRStore.getState().completeReview,
      addHistory: vi.fn(),
      clearResult: useOCRStore.getState().clear,
      navigate: vi.fn(),
    });

    const stateAfter = useOCRStore.getState();

    expect(stateAfter.result).toBeNull();
    expect(stateAfter.processedNumbers).toEqual(
      processedNumbersBefore,
    );
    expect(stateAfter.batchSessionId).toBe(
      sessionIdBefore,
    );
  });

  it("Save mengarahkan ke Scan STCK dengan toast sukses", () => {
    const navigate = vi.fn();

    saveOCRReview({
      savingGuard: { current: false },
      setSaving: vi.fn(),
      records: createOCRResult().records,
      createHistoryItem,
      completeReview:
        useOCRStore.getState().completeReview,
      addHistory: vi.fn(),
      clearResult: useOCRStore.getState().clear,
      navigate,
    });

    expect(navigate).toHaveBeenCalledWith(
      SCAN_STCK_PATH,
      {
        toastMessage: SAVE_SUCCESS_MESSAGE,
      },
    );
  });

  it("Save mode jenis menambah satu History tanpa mengubah session nomor", () => {
    const history: HistoryItem[] = [];
    const navigate = vi.fn();
    const processedNumbersBefore = [
      ...useOCRStore.getState().processedNumbers,
    ];
    const sessionIdBefore =
      useOCRStore.getState().batchSessionId;

    useOCRStore
      .getState()
      .setResult(createVehicleTypeOCRResult());

    const saved = saveOCRReview({
      savingGuard: { current: false },
      setSaving: vi.fn(),
      records: [],
      createHistoryItem,
      completeReview:
        useOCRStore.getState().completeReview,
      addHistory: (item) => history.push(item),
      clearResult: useOCRStore.getState().clear,
      navigate,
    });

    const stateAfter = useOCRStore.getState();

    expect(saved).toBe(true);
    expect(history).toHaveLength(1);
    expect(stateAfter.result).toBeNull();
    expect(stateAfter.processedNumbers).toEqual(
      processedNumbersBefore,
    );
    expect(stateAfter.batchSessionId).toBe(
      sessionIdBefore,
    );
    expect(navigate).toHaveBeenCalledWith(
      SCAN_STCK_PATH,
      {
        toastMessage: SAVE_SUCCESS_MESSAGE,
      },
    );
  });

  it("Batalkan Scan menghapus result dan menuju halaman Scan STCK", () => {
    const navigate = vi.fn();
    const resetCounter = vi.fn();

    const cancelled = cancelActiveScan({
      confirm: () => true,
      clearResult: useOCRStore.getState().clear,
      resetCounter,
      navigate,
      imageUrl: createOCRResult().imageUrl,
    });

    const stateAfter = useOCRStore.getState();

    expect(cancelled).toBe(true);
    expect(stateAfter.result).toBeNull();
    expect(stateAfter.processedNumbers).toEqual([
      91, 92, 96, 98,
    ]);
    expect(stateAfter.batchSessionId).toBe(
      "20260725-007",
    );
    expect(stateAfter.batchSessionDate).toBe("20260725");
    expect(stateAfter.batchSessionSequence).toBe(7);
    expect(resetCounter).toHaveBeenCalledWith({
      C1: 0,
      DP: 0,
      F: 0,
      EP: 0,
    });
    expect(navigate).toHaveBeenCalledWith(SCAN_STCK_PATH);
  });

  it("tidak menghapus scan ketika konfirmasi dibatalkan", () => {
    const navigate = vi.fn();
    const resetCounter = vi.fn();

    const cancelled = cancelActiveScan({
      confirm: () => false,
      clearResult: useOCRStore.getState().clear,
      resetCounter,
      navigate,
      imageUrl: createOCRResult().imageUrl,
    });

    expect(cancelled).toBe(false);
    expect(useOCRStore.getState().result).not.toBeNull();
    expect(resetCounter).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("merevoke object URL preview sebelum scan aktif dihapus", () => {
    const revokeObjectURL = vi.fn();

    cancelActiveScan({
      confirm: () => true,
      clearResult: useOCRStore.getState().clear,
      resetCounter: vi.fn(),
      navigate: vi.fn(),
      imageUrl: "blob:http://localhost/preview-stck",
      revokeObjectURL,
    });

    expect(revokeObjectURL).toHaveBeenCalledWith(
      "blob:http://localhost/preview-stck",
    );
  });
});
