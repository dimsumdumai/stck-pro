import type { ParserResult } from "../types/parser";

type AttemptDependencies = {
  readOCR: (input: File | Blob) => Promise<string>;
  parse: (
    rawText: string,
    processedNumbers: Iterable<number>,
  ) => ParserResult;
};

type AttemptInput = {
  ocrInput: File | Blob;
  processedNumbers: readonly number[];
  signal?: AbortSignal;
};

export type SingleScanAttemptResult =
  | {
      status: "success";
      rawText: string;
      parsed: ParserResult;
    }
  | {
      status: "no-records";
      rawText: string;
      parsed: ParserResult;
    };

function assertNotAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException(
      "Proses OCR dibatalkan.",
      "AbortError",
    );
  }
}

export async function executeSingleScanAttempt(
  input: AttemptInput,
  dependencies: AttemptDependencies,
): Promise<SingleScanAttemptResult> {
  assertNotAborted(input.signal);
  const rawText = await dependencies.readOCR(
    input.ocrInput,
  );
  assertNotAborted(input.signal);

  const parsed = dependencies.parse(
    rawText,
    input.processedNumbers,
  );

  return {
    status:
      parsed.records.length === 0
        ? "no-records"
        : "success",
    rawText,
    parsed,
  };
}
