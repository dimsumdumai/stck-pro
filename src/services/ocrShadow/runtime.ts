import type { OCRShadowRunInput } from "../../types/ocrShadow";
import { useOCRShadowStore } from "../../store/ocrShadowStore";
import { saveLocalShadowReport } from "./reportRepository";
import { runOCRShadow } from "./runner";

export async function runAndStoreOCRShadow(
  input: OCRShadowRunInput,
): Promise<void> {
  useOCRShadowStore.getState().begin(input.filename);
  const report = await runOCRShadow(input);
  useOCRShadowStore.getState().complete(report);

  if (typeof window !== "undefined") {
    saveLocalShadowReport(report, window.localStorage);
  }
}
