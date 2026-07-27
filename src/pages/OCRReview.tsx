import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  Save,
  RotateCcw,
  XCircle,
  Image as ImageIcon,
  CheckCircle,
  CircleDot,
} from "lucide-react";

import { useOCRStore } from "../store/ocrStore";
import { useHistoryStore } from "../store/historyStore";
import type {
  OCRResult,
  VehicleTypeOCRResult,
} from "../types/ocr";
import {
  cancelActiveScan,
  createReviewCounter,
  restoreReviewCounter,
  saveOCRReview,
  SCAN_STCK_PATH,
} from "../utils/ocrReviewWorkflow";

const TARIF = {
  C1: 5700,
  DP: 14700,
  F: 16400,
  EP: 15500,
};

function isVehicleTypeResult(
  result: OCRResult,
): result is VehicleTypeOCRResult {
  return result.mode === "vehicle-type-only";
}

export default function OCRReview() {
  const result = useOCRStore((state) => state.result);
  const clearOCR = useOCRStore((state) => state.clear);
  const completeReview = useOCRStore(
    (state) => state.completeReview
  );
  const batchSessionId = useOCRStore(
    (state) => state.batchSessionId
  );

  const addHistory = useHistoryStore(
    (state) => state.addHistory
  );

  const navigate = useNavigate();
  const savingGuard = useRef(false);
  const [saving, setSaving] = useState(false);
  const vehicleTypeResult =
    result && isVehicleTypeResult(result)
      ? result
      : null;
  const recordResult =
    result && !isVehicleTypeResult(result)
      ? result
      : null;

  const [form, setForm] = useState(() =>
    createReviewCounter(
      result ?? {
        C1: 0,
        DP: 0,
        F: 0,
        EP: 0,
        total: 0,
      },
    ),
  );

  // Redirect jika halaman dibuka langsung tanpa hasil OCR
  useEffect(() => {
    if (!result) {
      navigate(SCAN_STCK_PATH);
    }
  }, [result, navigate]);

  const totalUnit = useMemo(() => {
    return (
      form.C1 +
      form.DP +
      form.F +
      form.EP
    );
  }, [form]);

  const totalSWDKLLJ = useMemo(() => {
    return (
      form.C1 * TARIF.C1 +
      form.DP * TARIF.DP +
      form.F * TARIF.F +
      form.EP * TARIF.EP
    );
  }, [form]);

  const handleChange = (
    key: keyof typeof form,
    value: string
  ) => {
    const number = Number(value);

    setForm((prev) => ({
      ...prev,
      [key]: isNaN(number)
        ? 0
        : Math.max(number, 0),
    }));
  };

  const handleRestoreCounter = () => {
    if (!result) return;

    restoreReviewCounter(result, setForm);
  };

  const handleCancelScan = () => {
    if (!result) return;

    cancelActiveScan({
      confirm: () =>
        window.confirm(
          "Batalkan scan ini? Hasil OCR aktif akan dihapus, tetapi Batch Session tetap dipertahankan.",
        ),
      clearResult: clearOCR,
      resetCounter: setForm,
      navigate: (path) => navigate(path, { replace: true }),
      imageUrl: result.imageUrl,
    });
  };

  const handleSave = () => {
    if (!result || savingGuard.current) return;

    saveOCRReview({
      savingGuard,
      setSaving,
      records: recordResult?.records ?? [],
      createHistoryItem: () => ({
        id: crypto.randomUUID(),
        tanggal: new Date().toLocaleString("id-ID"),
        fileName: result.fileName,
        C1: form.C1,
        DP: form.DP,
        F: form.F,
        EP: form.EP,
        totalUnit,
        totalSWDKLLJ,
      }),
      completeReview,
      addHistory,
      clearResult: clearOCR,
      navigate: (path, state) =>
        navigate(path, {
          replace: true,
          state,
        }),
    });
  };

  return ( 

    <div className="space-y-6 pb-52 lg:pb-28">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            OCR Review
          </h1>

          <p className="text-gray-500">
            Periksa kembali hasil OCR sebelum disimpan.
          </p>
        </div>

        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
          <CircleDot size={16} />
          Session Aktif · #{batchSessionId}
        </span>
      </div>

      {recordResult &&
        recordResult.duplicateRecords.length > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 font-medium text-amber-900"
        >
          ⚠ {recordResult.duplicateRecords.length} kendaraan merupakan
          duplicate dari session yang sedang aktif.
        </div>
      )}

      {/* Main */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Preview */}
        <div className="bg-white rounded-2xl shadow p-6">

          <div className="flex items-center gap-2 mb-4">
            <ImageIcon size={20} />
            <h2 className="font-semibold">
              Preview STCK
            </h2>
          </div>

          <div className="rounded-xl border-2 border-dashed p-4">

            <div className="h-[380px] flex items-center justify-center bg-gray-100 rounded-lg overflow-hidden">

              {result?.imageUrl ? (
                <img
                  src={result.imageUrl}
                  alt={result.fileName}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-gray-400">
                  Tidak ada gambar
                </div>
              )}

            </div>

            {result && (
              <div className="mt-4 text-center text-sm text-gray-500 truncate">
                {result.fileName}
              </div>
            )}

          </div>

        </div>

        {/* OCR Result */}
        <div className="bg-white rounded-2xl shadow p-6">

          <div className="flex items-center gap-2 mb-6">
            <CheckCircle size={20} />
            <h2 className="font-semibold">
              Hasil OCR
            </h2>
          </div>

          {recordResult && (
            <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4">

              <p className="text-sm text-gray-500">
                OCR Confidence
              </p>

              <h2
                className={`text-3xl font-bold ${
                  recordResult.confidence >= 90
                    ? "text-green-600"
                    : recordResult.confidence >= 75
                    ? "text-yellow-600"
                    : "text-red-600"
                }`}
              >
                {recordResult.confidence}%
              </h2>

              <div className="mt-3 h-3 w-full rounded-full bg-gray-200 overflow-hidden">

                <div
                  className={`h-full transition-all duration-500 ${
                    recordResult.confidence >= 90
                      ? "bg-green-500"
                      : recordResult.confidence >= 75
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  }`}
                  style={{
                    width: `${recordResult.confidence}%`,
                  }}
                />

              </div>

            </div>
          )}

          {vehicleTypeResult && (
            <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <p className="text-sm text-gray-500">
                Mode OCR
              </p>
              <p className="mt-1 font-semibold text-blue-800">
                Penghitungan Jenis Kendaraan · Tesseract
              </p>
              <p className="mt-2 text-sm text-blue-700">
                Setiap baris dikenali maksimal sebagai satu
                kendaraan. Nomor urut dan duplicate tidak
                digunakan pada mode ini.
              </p>
            </div>
          )}

          <div className="space-y-4">

            <NumberField
              label="C1"
              value={form.C1}
              onChange={(v) =>
                handleChange("C1", v)
              }
            />

            <NumberField
              label="DP"
              value={form.DP}
              onChange={(v) =>
                handleChange("DP", v)
              }
            />

            <NumberField
              label="F"
              value={form.F}
              onChange={(v) =>
                handleChange("F", v)
              }
            />

            <NumberField
              label="EP"
              value={form.EP}
              onChange={(v) =>
                handleChange("EP", v)
              }
            />

          </div>

          <div className="border-t mt-6 pt-6">

            <div className="grid grid-cols-2 gap-4">

              <div className="rounded-xl bg-blue-50 p-4">

                <p className="text-sm text-gray-500">
                  Total Kendaraan
                </p>

                <h2 className="text-3xl font-bold text-blue-600">
                  {totalUnit}
                </h2>

                <p className="text-sm text-gray-500">
                  Unit
                </p>

              </div>

              <div className="rounded-xl bg-green-50 p-4">

                <p className="text-sm text-gray-500">
                  Total SWDKLLJ
                </p>

                <h2 className="text-xl font-bold text-green-600">
                  Rp{" "}
                  {totalSWDKLLJ.toLocaleString(
                    "id-ID"
                  )}
                </h2>

              </div>

            </div>

          </div>

          {recordResult && (
            <div className="mt-6 border-t pt-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold">
                  Review Record
                </h3>

                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
                    Dikenali {recordResult.recognizedRecords.length}
                  </span>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">
                    Duplikat {recordResult.duplicateRecords.length}
                  </span>
                  <span className="rounded-full bg-gray-200 px-3 py-1 text-gray-700">
                    Perlu review {recordResult.unknownRecords.length}
                  </span>
                </div>
              </div>

              {recordResult.warnings.length > 0 && (
                <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
                  <p className="font-semibold">
                    Warning Parser
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    {recordResult.warnings.map((warning) => (
                      <li
                        key={`${warning.code}-${warning.nomor}`}
                      >
                        {warning.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="max-h-[360px] overflow-auto rounded-xl border">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-gray-100">
                    <tr>
                      <th className="p-3">No.</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Gol.</th>
                      <th className="p-3">Keyword</th>
                      <th className="p-3">Raw OCR</th>
                    </tr>
                  </thead>

                  <tbody>
                    {recordResult.records.map((record, index) => (
                      <tr
                        key={`${record.nomor}-${index}`}
                        className="border-t align-top"
                      >
                        <td className="p-3 font-medium">
                          {record.nomor}
                        </td>
                        <td className="p-3">
                          <span
                            className={`rounded-full px-2 py-1 text-xs ${
                              record.status === "recognized"
                                ? "bg-green-100 text-green-700"
                                : record.status === "duplicate"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-gray-200 text-gray-700"
                            }`}
                          >
                            {record.status}
                          </span>
                        </td>
                        <td className="p-3">
                          {record.category ?? "—"}
                        </td>
                        <td className="p-3">
                          {record.matchedKeyword ?? "—"}
                          <div className="mt-1 text-xs text-gray-500">
                            {record.confidence}%
                          </div>
                        </td>
                        <td className="max-w-[280px] whitespace-pre-wrap p-3 text-xs text-gray-600">
                          {record.rawText}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {recordResult.records.length === 0 && (
                <p className="mt-3 text-sm text-gray-500">
                  Tidak ada record bernomor yang ditemukan.
                </p>
              )}

              <details className="mt-4 rounded-xl bg-gray-100 p-4">
                <summary className="cursor-pointer font-medium">
                  Lihat raw text OCR
                </summary>

                <pre className="mt-3 overflow-auto whitespace-pre-wrap text-xs text-gray-700">
                  {recordResult.rawText}
                </pre>
              </details>
            </div>
          )}

          {vehicleTypeResult && (
            <VehicleTypeLineReview
              result={vehicleTypeResult}
            />
          )}
        </div>

      </div>

      {/* Action */}
      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur md:left-72">
        <div className="flex flex-col-reverse gap-3 lg:flex-row lg:justify-end">

          <button
            type="button"
            disabled={saving}
            onClick={handleCancelScan}
            className="flex items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-5 py-3 font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XCircle size={18} />
            Batalkan Scan
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleRestoreCounter}
            className="flex items-center justify-center gap-2 rounded-xl bg-gray-600 px-5 py-3 text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={18} />
            Kembalikan Counter
          </button>

          <button
            type="button"
            disabled={!result || saving}
            onClick={handleSave}
            className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-white transition ${
              result && !saving
                ? "bg-green-600 hover:bg-green-700"
                : "cursor-not-allowed bg-gray-400"
            }`}
          >
            <Save size={18} />
            {saving ? "Menyimpan…" : "Simpan"}
          </button>

        </div>
      </div>

    </div>
  );
}

function VehicleTypeLineReview({
  result,
}: {
  result: VehicleTypeOCRResult;
}) {
  return (
    <div className="mt-6 border-t pt-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">
          Review Baris Jenis Kendaraan
        </h3>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
            Dikenali {result.recognizedLines.length}
          </span>
          <span className="rounded-full bg-gray-200 px-3 py-1 text-gray-700">
            Tidak dikenal {result.unknownLines.length}
          </span>
        </div>
      </div>

      <div className="max-h-[360px] overflow-auto rounded-xl border">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-gray-100">
            <tr>
              <th className="p-3">Gol.</th>
              <th className="p-3">Keyword</th>
              <th className="p-3">Normalisasi</th>
              <th className="p-3">Raw OCR</th>
            </tr>
          </thead>

          <tbody>
            {result.recognizedLines.map(
              (line, index) => (
                <tr
                  key={`${line.category}-${line.matchedKeyword}-${index}`}
                  className="border-t align-top"
                >
                  <td className="p-3 font-semibold">
                    {line.category}
                  </td>
                  <td className="p-3">
                    {line.matchedKeyword}
                  </td>
                  <td className="p-3 text-xs text-gray-700">
                    {line.normalizedLine}
                  </td>
                  <td className="p-3 text-xs text-gray-600">
                    {line.rawLine}
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>

      {result.recognizedLines.length === 0 && (
        <p className="mt-3 text-sm text-gray-500">
          Tidak ada baris jenis kendaraan yang dikenali.
        </p>
      )}

      <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
        <p className="font-medium">
          Baris tidak dikenal
        </p>

        {result.unknownLines.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-gray-600">
            {result.unknownLines.map((line, index) => (
              <li key={`${line}-${index}`}>
                {line}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-gray-500">
            Tidak ada.
          </p>
        )}
      </div>

      <details className="mt-4 rounded-xl bg-gray-100 p-4">
        <summary className="cursor-pointer font-medium">
          Lihat raw text OCR
        </summary>

        <pre className="mt-3 overflow-auto whitespace-pre-wrap text-xs text-gray-700">
          {result.rawText}
        </pre>
      </details>
    </div>
  );
}

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: string) => void;
}

function NumberField({
  label,
  value,
  onChange,
}: NumberFieldProps) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        {label}
      </label>

      <input
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-gray-300 px-4 py-3 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}
