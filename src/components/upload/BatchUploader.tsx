import { useRef } from "react";
import { processSTCK } from "../../services/processSTCK";
import { useBatchStore } from "../../store/batchStore";
import { useOCRStore } from "../../store/ocrStore";

function BatchUploader() {
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    addResult,
    clear,
    setProcessing,
    setProgress,
    processing,
    progress,
    current,
    total,
  } = useBatchStore();
  const markProcessedNumbers = useOCRStore(
    (state) => state.markProcessedNumbers
  );
  const startBatchSession = useOCRStore(
    (state) => state.startBatchSession
  );

  const handleFiles = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;

    if (!files || files.length === 0) return;

    clear();
    startBatchSession();

    setProcessing(true);

    const totalFile = files.length;

    for (let i = 0; i < totalFile; i++) {
      const processedNumbers =
        useOCRStore.getState().processedNumbers;
      const result = await processSTCK(
        files[i],
        processedNumbers
      );

      addResult(result);
      markProcessedNumbers(
        result.newlyProcessedNumbers
      );

      setProgress(
        Math.round(((i + 1) / totalFile) * 100),
        i + 1,
        totalFile
      );
    }

    setProcessing(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <div className="rounded-lg border p-6 space-y-4">
      <h2 className="text-lg font-semibold">
        Batch Upload STCK
      </h2>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFiles}
      />

      {processing && (
        <div className="space-y-2">
          <div>
            Memproses {current} / {total}
          </div>

          <progress
            value={progress}
            max={100}
            className="w-full"
          />

          <div>{progress}%</div>
        </div>
      )}
    </div>
  );
}

export default BatchUploader;
