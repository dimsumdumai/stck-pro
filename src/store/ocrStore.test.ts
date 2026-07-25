import { beforeEach, describe, expect, it } from "vitest";

import { useOCRStore } from "./ocrStore";

describe("OCR batch session workflow", () => {
  beforeEach(() => {
    const currentDateCode = useOCRStore
      .getState()
      .batchSessionId.slice(0, 8);

    useOCRStore.setState({
      result: null,
      batchSessionId: `${currentDateCode}-007`,
      batchSessionDate: currentDateCode,
      batchSessionSequence: 7,
      processedNumbers: [],
    });
  });

  it("menampilkan jumlah kendaraan yang sudah diproses di session aktif", () => {
    useOCRStore
      .getState()
      .markProcessedNumbers([96, 98, 93, 120, 96]);

    expect(
      useOCRStore.getState().processedNumbers,
    ).toEqual([93, 96, 98, 120]);
  });

  it("memulai batch baru dengan identitas baru dan duplicate cache kosong", () => {
    const store = useOCRStore.getState();

    store.markProcessedNumbers([96, 98, 93, 120]);
    store.startBatchSession();

    const nextSession = useOCRStore.getState();

    expect(nextSession.batchSessionId).toBe(
      `${nextSession.batchSessionDate}-008`,
    );
    expect(nextSession.batchSessionSequence).toBe(8);
    expect(nextSession.processedNumbers).toEqual([]);
    expect(nextSession.result).toBeNull();
  });
});
