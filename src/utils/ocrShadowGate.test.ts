import { describe, expect, it, vi } from "vitest";

import shadowRunnerSource from "../services/ocrShadow/runner.ts?raw";
import shadowRuntimeSource from "../services/ocrShadow/runtime.ts?raw";
import { useOCRStore } from "../store/ocrStore";
import { publishProductionThenStartShadow } from "./ocrShadowGate";

describe("OCR shadow execution gate", () => {
  it("flag OFF hanya mempublikasikan hasil produksi", () => {
    const publishProduction = vi.fn();
    const startShadow = vi.fn(async () => {});

    publishProductionThenStartShadow({
      enabled: false,
      publishProduction,
      startShadow,
    });

    expect(publishProduction).toHaveBeenCalledOnce();
    expect(startShadow).not.toHaveBeenCalled();
  });

  it("flag ON mempublikasikan produksi sebelum memulai shadow", () => {
    const order: string[] = [];

    publishProductionThenStartShadow({
      enabled: true,
      publishProduction: () => {
        order.push("production");
      },
      startShadow: async () => {
        order.push("shadow");
      },
    });

    expect(order).toEqual(["production", "shadow"]);
  });

  it("kegagalan shadow tidak memblokir hasil resmi", async () => {
    const officialResult = { available: false };
    const onShadowError = vi.fn();

    publishProductionThenStartShadow({
      enabled: true,
      publishProduction: () => {
        officialResult.available = true;
      },
      startShadow: async () => {
        throw new Error("shadow failed");
      },
      onShadowError,
    });

    expect(officialResult.available).toBe(true);
    await vi.waitFor(() => {
      expect(onShadowError).toHaveBeenCalledOnce();
    });
  });

  it("shadow tidak mengubah processedNumbers atau identitas session", () => {
    useOCRStore.setState({
      processedNumbers: [49, 91],
      batchSessionId: "20260725-004",
      batchSessionDate: "20260725",
      batchSessionSequence: 4,
    });
    const stateBefore = useOCRStore.getState();

    publishProductionThenStartShadow({
      enabled: true,
      publishProduction: () => {},
      startShadow: async () => {},
    });

    const stateAfter = useOCRStore.getState();

    expect(stateAfter.processedNumbers).toEqual(
      stateBefore.processedNumbers,
    );
    expect(stateAfter.batchSessionId).toBe(
      stateBefore.batchSessionId,
    );
    expect(stateAfter.batchSessionDate).toBe(
      stateBefore.batchSessionDate,
    );
    expect(stateAfter.batchSessionSequence).toBe(
      stateBefore.batchSessionSequence,
    );
  });

  it("runtime shadow tidak terhubung ke official store atau history", () => {
    const shadowSource =
      shadowRuntimeSource + shadowRunnerSource;

    expect(shadowSource).not.toMatch(
      /ocrStore|historyStore|addHistory|markProcessedNumbers/,
    );
  });
});
