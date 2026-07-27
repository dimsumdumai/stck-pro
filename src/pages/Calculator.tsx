import { useEffect, useState } from "react";
import { Layers3, RotateCcw } from "lucide-react";
import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import ImageUploader from "../components/upload/ImageUploader";
import BatchUploader from "../components/upload/BatchUploader";

import StckTable from "../components/calculator/StckTable";
import BatchTable from "../components/calculator/BatchTable";

import { initialData } from "../data/stckData";
import { useBatchStore } from "../store/batchStore";
import { useOCRStore } from "../store/ocrStore";

import type { STCKCounter } from "../types/parser";

import {
  calculateSummary,
  createTableData,
} from "../utils/calculator";
import type { ScanNavigationState } from "../utils/ocrReviewWorkflow";

const EMPTY_COUNTER: STCKCounter = {
  C1: 0,
  DP: 0,
  F: 0,
  EP: 0,
  total: 0,
};

function Calculator() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationState =
    location.state as ScanNavigationState | null;
  const [data, setData] = useState(initialData);

  const [mode, setMode] = useState<"single" | "batch">("single");
  const [toastMessage, setToastMessage] = useState(
    () => navigationState?.toastMessage ?? "",
  );

  const batchSessionId = useOCRStore(
    (state) => state.batchSessionId,
  );
  const processedCount = useOCRStore(
    (state) => state.processedNumbers.length,
  );
  const startBatchSession = useOCRStore(
    (state) => state.startBatchSession,
  );
  const clearBatchResults = useBatchStore(
    (state) => state.clear,
  );

  useEffect(() => {
    if (!toastMessage) return;

    const timeout = window.setTimeout(() => {
      setToastMessage("");
    }, 4000);

    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  useEffect(() => {
    if (!navigationState?.toastMessage) return;

    navigate(location.pathname, {
      replace: true,
      state: null,
    });
  }, [
    location.pathname,
    navigate,
    navigationState?.toastMessage,
  ]);

  const handleOCRResult = (hasil: STCKCounter) => {
    const tableData = createTableData(hasil);

    setData(tableData);

    calculateSummary(hasil);
  };

  const handleStartBatchSession = () => {
    const confirmed = window.confirm(
      "Mulai batch baru? Data duplicate dan counter session saat ini akan direset.",
    );

    if (!confirmed) return;

    startBatchSession();
    clearBatchResults();
    handleOCRResult(EMPTY_COUNTER);
    setToastMessage(
      "Batch baru dimulai. Duplicate dihitung dari awal.",
    );
  };

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
              <Layers3 size={24} />
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-blue-700">
                Batch Session
              </p>
              <h1 className="mt-1 text-xl font-bold text-slate-900">
                Session #{batchSessionId}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                {mode === "single" ? (
                  "Scan mandiri · nomor dan duplicate tidak digunakan"
                ) : (
                  <>
                    Processed:{" "}
                    <span className="font-semibold text-slate-900">
                      {processedCount} kendaraan
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartBatchSession}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-600 px-4 py-2.5 font-semibold text-blue-700 transition hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            <RotateCcw size={18} />
            Batch Baru
          </button>
        </div>
      </div>

      <div className="flex gap-3">

        <button
          onClick={() => setMode("single")}
          className={`px-5 py-2 rounded-lg font-medium transition ${
            mode === "single"
              ? "bg-blue-600 text-white"
              : "bg-gray-200 hover:bg-gray-300"
          }`}
        >
          Single Upload
        </button>

        <button
          onClick={() => setMode("batch")}
          className={`px-5 py-2 rounded-lg font-medium transition ${
            mode === "batch"
              ? "bg-blue-600 text-white"
              : "bg-gray-200 hover:bg-gray-300"
          }`}
        >
          Batch Upload
        </button>

      </div>

      {mode === "single" && (
        <>
          <ImageUploader
            key={batchSessionId}
            onResult={handleOCRResult}
            autoFocus
          />

          <StckTable
            data={data}
            setData={setData}
          />
        </>
      )}

      {mode === "batch" && (
        <>
          <BatchUploader key={batchSessionId} />

          <BatchTable />
        </>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 max-w-sm rounded-xl bg-slate-900 px-5 py-4 text-sm font-medium text-white shadow-xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default Calculator;
