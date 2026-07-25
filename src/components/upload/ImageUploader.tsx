import {
  useEffect,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import { bacaGambar } from "../../services/ocrService";
import { parseJenisKendaraan } from "../../services/parser";
import { useOCRStore } from "../../store/ocrStore";
import type { STCKCounter } from "../../types/parser";
import {
  OCR_SHADOW_MODE_ENABLED,
  OCR_SHADOW_RAW_DEBUG_ENABLED,
} from "../../config/ocrShadowFeatureFlags";
import {
  getSingleUploadErrorMessage,
  prepareSingleUpload,
  retrySingleOCR,
  SINGLE_UPLOAD_ACCEPT,
  type SingleUploadErrorCode,
  type UploadSource,
} from "../../utils/singleUploadWorkflow";
import { publishProductionThenStartShadow } from "../../utils/ocrShadowGate";

type ImageUploaderProps = {
  onResult: (result: STCKCounter) => void;
  autoFocus?: boolean;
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
  autoFocus = false,
}: ImageUploaderProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadAreaRef = useRef<HTMLLabelElement>(null);
  const readButtonRef = useRef<HTMLButtonElement>(null);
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
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<{
    code: SingleUploadErrorCode;
    message: string;
  } | null>(null);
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

  useEffect(() => {
    if (autoFocus) {
      uploadAreaRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    if (image && selectedFile) {
      readButtonRef.current?.focus();
    }
  }, [image, selectedFile]);

  const readPreview = (file: File) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setUploadError({
          code: "file-read",
          message: getSingleUploadErrorMessage(
            "file-read",
            file.name,
          ),
        });
        return;
      }

      setImage(reader.result);
    };

    reader.onerror = () => {
      setUploadError({
        code: "file-read",
        message: getSingleUploadErrorMessage(
          "file-read",
          file.name,
        ),
      });
    };

    reader.readAsDataURL(file);
  };

  const selectFile = (
    file: File,
    source: UploadSource,
  ) => {
    const prepared = prepareSingleUpload(file, source);

    if (!prepared.accepted) {
      setUploadError({
        code: prepared.errorCode,
        message: prepared.message,
      });
      return;
    }

    setUploadError(null);
    setSelectedFile(prepared.file);
    setImage("");
    resetOCR();
    readPreview(prepared.file);
  };

  const handleImageChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (file) {
      selectFile(file, "picker");
    }

    event.target.value = "";
  };

  const runOCR = async (file: File) => {
    setLoading(true);
    setUploadError(null);

    try {
      // Full-image OCR keeps the sequence-number column available to V4.
      const productionOcrStartedAt = performance.now();
      const rawOCR = await bacaGambar(file);
      const productionOcrDurationMs =
        performance.now() - productionOcrStartedAt;
      const processedNumbers =
        useOCRStore.getState().processedNumbers;
      const parsed = parseJenisKendaraan(
        rawOCR,
        processedNumbers,
      );

      if (parsed.records.length === 0) {
        resetOCR();
        setOcrText(rawOCR);
        setUploadError({
          code: "no-records",
          message: getSingleUploadErrorMessage(
            "no-records",
            file.name,
          ),
        });
        return;
      }

      publishProductionThenStartShadow({
        enabled: OCR_SHADOW_MODE_ENABLED,
        publishProduction: () => {
          setOcrText(rawOCR);
          setHasilParser(parsed);
          setRecordSummary({
            recognized:
              parsed.recognizedRecords.length,
            duplicate:
              parsed.duplicateRecords.length,
            unknown: parsed.unknownRecords.length,
          });
          onResult(parsed);

          markProcessedNumbers(
            parsed.newlyProcessedNumbers,
          );
          setOCRResult({
            ...parsed,
            fileName: file.name,
            imageUrl: image,
          });

          navigate("/ocr-review");
        },
        startShadow: async () => {
          const { runAndStoreOCRShadow } =
            await import(
              "../../services/ocrShadow/runtime"
            );

          await runAndStoreOCRShadow({
            file,
            filename: file.name,
            productionRawOcr: rawOCR,
            productionResult: parsed,
            productionOcrDurationMs,
            includeRawOcrInMemory:
              OCR_SHADOW_RAW_DEBUG_ENABLED,
          });
        },
        onShadowError: (error) => {
          console.warn(
            "OCR shadow gagal dijalankan tanpa memengaruhi hasil resmi.",
            error,
          );
        },
      });
    } catch (error) {
      console.error(error);
      resetOCR();
      setUploadError({
        code: "ocr-failed",
        message: getSingleUploadErrorMessage(
          "ocr-failed",
          file.name,
        ),
      });
    } finally {
      setLoading(false);
    }
  };

  const prosesOCR = () => {
    if (!selectedFile || loading) return;

    void runOCR(selectedFile);
  };

  const handleRetry = () => {
    if (!selectedFile || loading || !uploadError) return;

    if (uploadError.code === "file-read") {
      setUploadError(null);
      readPreview(selectedFile);
      return;
    }

    void retrySingleOCR(selectedFile, runOCR);
  };

  const handleDragOver = (
    event: React.DragEvent<HTMLLabelElement>,
  ) => {
    event.preventDefault();

    if (!loading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (
    event: React.DragEvent<HTMLLabelElement>,
  ) => {
    const nextTarget = event.relatedTarget;

    if (
      nextTarget instanceof Node &&
      event.currentTarget.contains(nextTarget)
    ) {
      return;
    }

    setIsDragging(false);
  };

  const handleDrop = (
    event: React.DragEvent<HTMLLabelElement>,
  ) => {
    event.preventDefault();
    setIsDragging(false);

    if (loading) return;

    const file = event.dataTransfer.files[0];

    if (file) {
      selectFile(file, "drop");
    }
  };

  const handleUploadKeyDown = (
    event: React.KeyboardEvent<HTMLLabelElement>,
  ) => {
    if (
      !loading &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      inputRef.current?.click();
    }
  };

  return (
    <div className="mt-8 rounded-xl bg-white p-6 shadow-md">
      <h2 className="mb-6 text-2xl font-bold">
        Upload Foto STCK
      </h2>

      <label
        ref={uploadAreaRef}
        role="button"
        tabIndex={0}
        aria-label="Pilih atau jatuhkan gambar STCK"
        aria-disabled={loading}
        onKeyDown={handleUploadKeyDown}
        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 outline-none transition focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
          loading
            ? "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400"
            : isDragging
              ? "cursor-copy border-blue-500 bg-blue-50 ring-4 ring-blue-100"
              : "cursor-pointer border-gray-300 hover:border-blue-500"
        }`}
      >
        <span className="text-lg text-gray-600">
          Klik atau Drag Gambar STCK
        </span>

        <input
          ref={inputRef}
          hidden
          type="file"
          accept={SINGLE_UPLOAD_ACCEPT}
          disabled={loading}
          onChange={handleImageChange}
        />
      </label>

      {uploadError && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
        >
          <p className="font-semibold">
            Scan belum dapat diproses
          </p>
          <p className="mt-1 text-sm">
            {uploadError.message}
          </p>

          {selectedFile &&
            uploadError.code !== "unsupported-format" && (
              <button
                type="button"
                disabled={loading}
                onClick={handleRetry}
                className="mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-red-300"
              >
                {loading ? "Mencoba Lagi…" : "Coba Lagi"}
              </button>
            )}
        </div>
      )}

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
            ref={readButtonRef}
            type="button"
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
