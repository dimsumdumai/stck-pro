import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Save,
  Calculator,
  Image as ImageIcon,
  CheckCircle,
} from "lucide-react";

import { useOCRStore } from "../store/ocrStore";
import { useHistoryStore } from "../store/historyStore";

const TARIF = {
  C1: 5700,
  DP: 14700,
  F: 16400,
  EP: 15500,
};

export default function OCRReview() {
  const result = useOCRStore((state) => state.result);
  const clearOCR = useOCRStore((state) => state.clear);

  const addHistory = useHistoryStore(
    (state) => state.addHistory
  );

  const navigate = useNavigate();

  const [form, setForm] = useState({
    C1: 0,
    DP: 0,
    F: 0,
    EP: 0,
  });

  // Redirect jika halaman dibuka langsung tanpa hasil OCR
  useEffect(() => {
    if (!result) {
      navigate("/");
    }
  }, [result, navigate]);

  // Isi form dari hasil OCR
  useEffect(() => {
    if (!result) return;

    setForm({
      C1: result.C1,
      DP: result.DP,
      F: result.F,
      EP: result.EP,
    });
  }, [result]);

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

  const handleReset = () => {
    if (!result) return;

    setForm({
      C1: result.C1,
      DP: result.DP,
      F: result.F,
      EP: result.EP,
    });
  };

  const handleSave = () => {
    if (!result) return;

    addHistory({
      id: crypto.randomUUID(),
      tanggal: new Date().toLocaleString("id-ID"),
      fileName: result.fileName,

      C1: form.C1,
      DP: form.DP,
      F: form.F,
      EP: form.EP,

      totalUnit,
      totalSWDKLLJ,
    });

    clearOCR();

    navigate("/");
  };

  return ( 

    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">
          OCR Review
        </h1>

        <p className="text-gray-500">
          Periksa kembali hasil OCR sebelum disimpan.
        </p>
      </div>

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

          {result && (
            <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4">

              <p className="text-sm text-gray-500">
                OCR Confidence
              </p>

              <h2
                className={`text-3xl font-bold ${
                  result.confidence >= 90
                    ? "text-green-600"
                    : result.confidence >= 75
                    ? "text-yellow-600"
                    : "text-red-600"
                }`}
              >
                {result.confidence}%
              </h2>

              <div className="mt-3 h-3 w-full rounded-full bg-gray-200 overflow-hidden">

                <div
                  className={`h-full transition-all duration-500 ${
                    result.confidence >= 90
                      ? "bg-green-500"
                      : result.confidence >= 75
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  }`}
                  style={{
                    width: `${result.confidence}%`,
                  }}
                />

              </div>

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
        </div>

      </div>

      {/* Action */}
      <div className="flex justify-end gap-4">

        <button
          onClick={handleReset}
          className="flex items-center gap-2 rounded-xl bg-gray-600 px-5 py-3 text-white transition hover:bg-gray-700"
        >
          <Calculator size={18} />
          Reset
        </button>

        <button
          disabled={!result}
          onClick={handleSave}
          className={`flex items-center gap-2 rounded-xl px-5 py-3 text-white transition ${
            result
              ? "bg-green-600 hover:bg-green-700"
              : "cursor-not-allowed bg-gray-400"
          }`}
        >
          <Save size={18} />
          Simpan
        </button>

      </div>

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

