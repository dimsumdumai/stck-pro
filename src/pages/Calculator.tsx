import { useState } from "react";

import ImageUploader from "../components/upload/ImageUploader";
import BatchUploader from "../components/upload/BatchUploader";

import StckTable from "../components/calculator/StckTable";
import BatchTable from "../components/calculator/BatchTable";

import { initialData } from "../data/stckData";

import type { ParserResult } from "../types/parser";

import {
  calculateSummary,
  createTableData,
} from "../utils/calculator";

function Calculator() {
  const [data, setData] = useState(initialData);

  const [mode, setMode] = useState<"single" | "batch">("single");

  const handleOCRResult = (hasil: ParserResult) => {
    const tableData = createTableData(hasil);

    setData(tableData);

    calculateSummary(hasil);
  };

  return (
    <div className="space-y-8">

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
          <ImageUploader onResult={handleOCRResult} />

          <StckTable
            data={data}
            setData={setData}
          />
        </>
      )}

      {mode === "batch" && (
        <>
          <BatchUploader />

          <BatchTable />
        </>
      )}

    </div>
  );
}

export default Calculator;