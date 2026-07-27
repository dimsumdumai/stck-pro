import type { VehicleTypeCounterResult } from "../types/vehicleTypeCounter";

type AttemptDependencies = {
  readOCR: (input: File | Blob) => Promise<string>;
  countVehicleTypes: (
    rawText: string,
  ) => VehicleTypeCounterResult;
};

type AttemptInput = {
  ocrInput: File | Blob;
  signal?: AbortSignal;
};

export type SingleScanAttemptResult =
  | {
      status: "success";
      rawText: string;
      counted: VehicleTypeCounterResult;
    }
  | {
      status: "no-records";
      rawText: string;
      counted: VehicleTypeCounterResult;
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

  const counted = dependencies.countVehicleTypes(
    rawText,
  );

  return {
    status:
      counted.recognizedLines.length === 0
        ? "no-records"
        : "success",
    rawText,
    counted,
  };
}
