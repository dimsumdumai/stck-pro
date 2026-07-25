import { create } from "zustand";

import type { OCRShadowComparisonReport } from "../types/ocrShadow";

type OCRShadowState = {
  status: "idle" | "running" | "complete" | "failed";
  activeFilename: string | null;
  report: OCRShadowComparisonReport | null;
  begin: (filename: string) => void;
  complete: (report: OCRShadowComparisonReport) => void;
  clear: () => void;
};

export const useOCRShadowStore = create<OCRShadowState>(
  (set) => ({
    status: "idle",
    activeFilename: null,
    report: null,

    begin: (filename) =>
      set({
        status: "running",
        activeFilename: filename,
        report: null,
      }),

    complete: (report) =>
      set({
        status:
          report.status === "shadow_failed"
            ? "failed"
            : "complete",
        activeFilename: report.filename,
        report,
      }),

    clear: () =>
      set({
        status: "idle",
        activeFilename: null,
        report: null,
      }),
  }),
);
