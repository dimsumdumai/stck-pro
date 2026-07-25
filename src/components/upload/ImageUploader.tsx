import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { bacaGambar } from "../../services/ocrService";
import { parseJenisKendaraan } from "../../services/parser";
import { useOCRStore } from "../../store/ocrStore";
import type { STCKCounter } from "../../types/parser";

type ImageUploaderProps = {
  onResult: (result: STCKCounter) => void;
};

const EMPTY_COUNTER: STCKCounter = {
  C1: 0,
  DP: 0,
  F: 0,
  EP: 0,
  total: 0,
};

function ImageUploader({
  onResult,
}: ImageUploaderProps) {
  const navigate = useNavigate();
  const setOCRResult = useOCRStore(
    (state) => state.setResult,
  );
  const markProcessedNumbers = useOCRStore(
    (state) => state.markProcessedNumbers,
  );

  const [image, setImage] = useState("");
  const [selectedFile, setSelectedFile] =
    useState<File | null>(null);
  const [ocrText, setOcrText] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasilParser, setHasilParser] =
    useState<STCKCounter>(EMPTY_COUNTER);
  const [recordSummary, setRecordSummary] = useState({
    recognized: 0,
    duplicate: 0,
    unknown: 0,
  });

  const resetOCR = () => {
    setOcrText("");
    setHasilParser(EMPTY_COUNTER);
    setRecordSummary({
      recognized: 0,
      duplicate: 0,
      unknown: 0,
    });
    onResult(EMPTY_COUNTER);
  };

  const handleImageChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setSelectedFile(file);

    const reader = new FileReader();

    reader.onload = () => {
      setImage(String(reader.result ?? ""));
    };

    reader.readAsDataURL(file);
    resetOCR();
  };

  const prosesOCR = async () => {
    if (!selectedFile) return;

    setLoading(true);

    try {
      // Full-image OCR keeps the sequence-number column available to V3.
      const rawOCR = await bacaGambar(selectedFile);
      const processedNumbers =
        useOCRStore.getState().processedNumbers;
      const parsed = parseJenisKendaraan(
        rawOCR,
        processedNumbers,
      );

      setOcrText(rawOCR);
      setHasilParser(parsed);
      setRecordSummary({
        recognized: parsed.recognizedRecords.length,
        duplicate: parsed.duplicateRecords.length,
        unknown: parsed.unknownRecords.length,
      });
      onResult(parsed);

      markProcessedNumbers(
        parsed.newlyProcessedNumbers,
      );
      setOCRResult({
        ...parsed,
        fileName: selectedFile.name,
        imageUrl: image,
      });

      navigate("/ocr-review");
    } catch (error) {
      console.error(error);
      resetOCR();
      setOcrText("❌ Gagal membaca gambar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 rounded-xl bg-white p-6 shadow-md">
      <h2 className="mb-6 text-2xl font-bold">
        Upload Foto STCK
      </h2>

      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-8 transition hover:border-blue-500">
        <span className="text-lg text-gray-600">
          Klik atau Drag Gambar STCK
        </span>

        <input
          hidden
          type="file"
          accept="image/*"
          onChange={handleImageChange}
        />
      </label>

      {image && (
        <>
          <div className="mt-8">
            <h3 className="mb-3 text-xl font-bold">
              Preview Gambar
            </h3>

            <img
              src={image}
              alt="Preview"
              className="max-h-[500px] rounded-lg border shadow"
            />
          </div>

          <p className="mt-3 text-sm text-gray-500">
            OCR akan membaca seluruh gambar. Nomor urut
            digunakan sebagai batas record dan pemeriksaan
            duplikasi.
          </p>

          <button
            onClick={prosesOCR}
            disabled={loading || !selectedFile}
            className="mt-8 rounded-lg bg-blue-600 px-6 py-3 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {loading
              ? "Membaca Gambar..."
              : "Baca Gambar"}
          </button>

          {loading && (
            <div className="mt-5">
              <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
                <div className="h-full w-full animate-pulse bg-blue-600" />
              </div>

              <p className="mt-3 text-sm text-gray-500">
                Sedang menjalankan OCR...
              </p>
            </div>
          )}

          <div className="mt-8">
            <h3 className="mb-3 text-xl font-bold">
              Hasil OCR
            </h3>

            <div className="min-h-[220px] overflow-auto whitespace-pre-wrap rounded-lg border bg-gray-100 p-4">
              {loading
                ? "Sedang membaca gambar..."
                : ocrText || "Belum ada hasil OCR."}
            </div>
          </div>

          <div className="mt-8 rounded-lg border border-green-300 bg-green-50 p-6">
            <h3 className="mb-4 text-xl font-bold">
              Hasil Deteksi Kendaraan
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>🛵 C1</div>
              <div className="font-bold">
                {hasilParser.C1} Unit
              </div>

              <div>🚗 DP</div>
              <div className="font-bold">
                {hasilParser.DP} Unit
              </div>

              <div>🚚 F</div>
              <div className="font-bold">
                {hasilParser.F} Unit
              </div>

              <div>🚌 EP</div>
              <div className="font-bold">
                {hasilParser.EP} Unit
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-3 text-sm">
              <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
                Dikenali: {recordSummary.recognized}
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-700">
                Duplikat: {recordSummary.duplicate}
              </span>
              <span className="rounded-full bg-gray-200 px-3 py-1 text-gray-700">
                Review: {recordSummary.unknown}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default ImageUploader;
