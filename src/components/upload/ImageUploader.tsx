import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";

import {
  ImageWorkspaceError,
  prepareOCRImage,
  PreviewUrlManager,
  readFileAsDataUrl,
} from "../../services/imageWorkspace";
import { bacaGambar } from "../../services/ocrService";
import { parseJenisKendaraan } from "../../services/parser";
import { useOCRStore } from "../../store/ocrStore";
import type {
  CropMode,
  ImageWorkspaceErrorCode,
  NaturalImageDimensions,
  NormalizedCrop,
} from "../../types/imageWorkspace";
import type { STCKCounter } from "../../types/parser";
import {
  DEFAULT_MANUAL_CROP,
  MINIMUM_CROP_PIXELS,
  normalizedToPixelCrop,
} from "../../utils/cropGeometry";
import {
  prepareSingleUpload,
  SINGLE_UPLOAD_ACCEPT,
  type UploadSource,
} from "../../utils/singleUploadWorkflow";
import { executeSingleScanAttempt } from "../../utils/singleScanAttempt";
import ManualCropEditor from "./ManualCropEditor";

type ImageUploaderProps = {
  onResult: (result: STCKCounter) => void;
  autoFocus?: boolean;
};

type WorkspaceErrorCode =
  | ImageWorkspaceErrorCode
  | "UNSUPPORTED_FILE";

type WorkspaceError = {
  code: WorkspaceErrorCode;
  message: string;
};

type ImageWorkspaceState = {
  sourceFile: File | null;
  previewUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  cropMode: CropMode;
  normalizedCrop: NormalizedCrop | null;
  loading: boolean;
  error: WorkspaceError | null;
};

type ActiveRequest = {
  id: number;
  controller: AbortController;
};

const EMPTY_COUNTER: STCKCounter = {
  C1: 0,
  DP: 0,
  F: 0,
  EP: 0,
  total: 0,
};

const INITIAL_WORKSPACE: ImageWorkspaceState = {
  sourceFile: null,
  previewUrl: "",
  naturalWidth: 0,
  naturalHeight: 0,
  cropMode: "full-image",
  normalizedCrop: null,
  loading: false,
  error: null,
};

function workspaceErrorMessage(
  code: ImageWorkspaceErrorCode,
  fileName: string,
): string {
  switch (code) {
    case "IMAGE_DECODE_FAILED":
      return (
        `Gambar "${fileName}" tidak dapat didekode. ` +
        "Pastikan file tidak rusak, lalu pilih ulang gambar."
      );
    case "INVALID_CROP":
      return (
        "Area crop tidak valid. Pilih kembali area di dalam " +
        "gambar atau gunakan gambar penuh."
      );
    case "CROP_TOO_SMALL":
      return (
        `Area crop minimal ${MINIMUM_CROP_PIXELS} × ` +
        `${MINIMUM_CROP_PIXELS} piksel. Perbesar area lalu ` +
        "scan kembali."
      );
    case "OCR_FAILED":
      return (
        `OCR gagal memproses "${fileName}". ` +
        "Coba lagi dengan area yang sama, ubah crop, atau " +
        "gunakan gambar penuh."
      );
    case "NO_VEHICLE_RECORDS":
      return (
        `Tidak ada record kendaraan ditemukan di "${fileName}". ` +
        "Perbesar atau geser area crop, lalu scan kembali. " +
        "Anda juga dapat menggunakan gambar penuh."
      );
    case "OCR_ABORTED":
      return (
        "Proses OCR dibatalkan. File dan area crop tetap " +
        "tersedia untuk dicoba kembali."
      );
  }
}

function ImageUploader({
  onResult,
  autoFocus = false,
}: ImageUploaderProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadAreaRef = useRef<HTMLLabelElement>(null);
  const readButtonRef = useRef<HTMLButtonElement>(null);
  const activeRequestRef =
    useRef<ActiveRequest | null>(null);
  const requestSequenceRef = useRef(0);
  const reviewImagePromiseRef =
    useRef<Promise<string> | null>(null);
  const currentSourceFileRef = useRef<File | null>(null);
  const [previewUrlManager] = useState(
    () => new PreviewUrlManager(),
  );
  const setOCRResult = useOCRStore(
    (state) => state.setResult,
  );
  const markProcessedNumbers = useOCRStore(
    (state) => state.markProcessedNumbers,
  );

  const [workspace, setWorkspace] =
    useState<ImageWorkspaceState>(
      INITIAL_WORKSPACE,
    );
  const [ocrText, setOcrText] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [hasilParser, setHasilParser] =
    useState<STCKCounter>(EMPTY_COUNTER);
  const [recordSummary, setRecordSummary] = useState({
    recognized: 0,
    duplicate: 0,
    unknown: 0,
  });

  const dimensions = useMemo<
    NaturalImageDimensions | null
  >(
    () =>
      workspace.naturalWidth > 0 &&
      workspace.naturalHeight > 0
        ? {
            width: workspace.naturalWidth,
            height: workspace.naturalHeight,
          }
        : null,
    [workspace.naturalHeight, workspace.naturalWidth],
  );
  const pixelCrop = useMemo(() => {
    if (
      workspace.cropMode !== "manual" ||
      !workspace.normalizedCrop ||
      !dimensions
    ) {
      return null;
    }

    return normalizedToPixelCrop(
      workspace.normalizedCrop,
      dimensions,
    );
  }, [
    dimensions,
    workspace.cropMode,
    workspace.normalizedCrop,
  ]);
  const cropTooSmall =
    workspace.cropMode === "manual" &&
    pixelCrop !== null &&
    (pixelCrop.width < MINIMUM_CROP_PIXELS ||
      pixelCrop.height < MINIMUM_CROP_PIXELS);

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

  const abortActiveRequest = () => {
    activeRequestRef.current?.controller.abort();
    activeRequestRef.current = null;
  };

  const clearScanWorkspace = () => {
    abortActiveRequest();
    previewUrlManager.clear();
    reviewImagePromiseRef.current = null;
    currentSourceFileRef.current = null;
    setWorkspace(INITIAL_WORKSPACE);
    resetOCR();

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  useEffect(() => {
    if (autoFocus) {
      uploadAreaRef.current?.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    if (
      workspace.previewUrl &&
      workspace.sourceFile &&
      dimensions
    ) {
      readButtonRef.current?.focus();
    }
  }, [
    dimensions,
    workspace.previewUrl,
    workspace.sourceFile,
  ]);

  useEffect(
    () => () => {
      abortActiveRequest();
      previewUrlManager.clear();
    },
    [previewUrlManager],
  );

  const setWorkspaceError = (
    code: ImageWorkspaceErrorCode,
    message?: string,
  ) => {
    const fileName =
      currentSourceFileRef.current?.name ?? "gambar";

    setWorkspace((current) => ({
      ...current,
      error: {
        code,
        message:
          message ??
          workspaceErrorMessage(code, fileName),
      },
    }));
  };

  const selectFile = (
    file: File,
    source: UploadSource,
  ) => {
    const prepared = prepareSingleUpload(file, source);

    if (!prepared.accepted) {
      setWorkspace((current) => ({
        ...current,
        error: {
          code: "UNSUPPORTED_FILE",
          message: prepared.message,
        },
      }));
      return;
    }

    abortActiveRequest();
    const previewUrl = previewUrlManager.replace(
      prepared.file,
    );
    const reviewImagePromise = readFileAsDataUrl(
      prepared.file,
    );

    currentSourceFileRef.current = prepared.file;
    reviewImagePromiseRef.current = reviewImagePromise;
    void reviewImagePromise.catch(() => {
      if (
        currentSourceFileRef.current === prepared.file
      ) {
        setWorkspaceError("IMAGE_DECODE_FAILED");
      }
    });

    setWorkspace({
      sourceFile: prepared.file,
      previewUrl,
      naturalWidth: 0,
      naturalHeight: 0,
      cropMode: "full-image",
      normalizedCrop: null,
      loading: false,
      error: null,
    });
    resetOCR();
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

  const handlePreviewLoad = (
    event: React.SyntheticEvent<HTMLImageElement>,
  ) => {
    const { naturalWidth, naturalHeight } =
      event.currentTarget;

    if (naturalWidth <= 0 || naturalHeight <= 0) {
      setWorkspaceError("IMAGE_DECODE_FAILED");
      return;
    }

    setWorkspace((current) => ({
      ...current,
      naturalWidth,
      naturalHeight,
      error:
        current.error?.code === "IMAGE_DECODE_FAILED"
          ? null
          : current.error,
    }));
  };

  const handlePreviewError = () => {
    setWorkspaceError("IMAGE_DECODE_FAILED");
  };

  const useFullImage = () => {
    setWorkspace((current) => ({
      ...current,
      cropMode: "full-image",
      normalizedCrop: null,
      error:
        current.error?.code === "UNSUPPORTED_FILE" ||
        current.error?.code === "IMAGE_DECODE_FAILED"
          ? current.error
          : null,
    }));
  };

  const useManualCrop = () => {
    if (!dimensions) {
      setWorkspaceError("IMAGE_DECODE_FAILED");
      return;
    }

    setWorkspace((current) => ({
      ...current,
      cropMode: "manual",
      normalizedCrop:
        current.normalizedCrop ?? DEFAULT_MANUAL_CROP,
      error:
        current.error?.code === "UNSUPPORTED_FILE" ||
        current.error?.code === "IMAGE_DECODE_FAILED"
          ? current.error
          : null,
    }));
  };

  const updateManualCrop = (
    normalizedCrop: NormalizedCrop,
  ) => {
    setWorkspace((current) => ({
      ...current,
      cropMode: "manual",
      normalizedCrop,
      error:
        current.error?.code === "UNSUPPORTED_FILE" ||
        current.error?.code === "IMAGE_DECODE_FAILED"
          ? current.error
          : null,
    }));
  };

  const runOCR = async (file: File) => {
    if (
      activeRequestRef.current ||
      file !== currentSourceFileRef.current
    ) {
      return;
    }

    if (!dimensions) {
      setWorkspaceError("IMAGE_DECODE_FAILED");
      return;
    }

    const request: ActiveRequest = {
      id: ++requestSequenceRef.current,
      controller: new AbortController(),
    };
    activeRequestRef.current = request;
    setWorkspace((current) => ({
      ...current,
      loading: true,
      error: null,
    }));

    try {
      const preparedImage = await prepareOCRImage(
        file,
        workspace.cropMode,
        dimensions,
        workspace.normalizedCrop,
        request.controller.signal,
      );
      const processedNumbers = [
        ...useOCRStore.getState().processedNumbers,
      ];
      const attempt = await executeSingleScanAttempt(
        {
          ocrInput: preparedImage.input,
          processedNumbers,
          signal: request.controller.signal,
        },
        {
          readOCR: bacaGambar,
          parse: parseJenisKendaraan,
        },
      );

      if (
        activeRequestRef.current?.id !== request.id ||
        request.controller.signal.aborted
      ) {
        return;
      }

      if (attempt.status === "no-records") {
        resetOCR();
        setOcrText(attempt.rawText);
        setWorkspaceError("NO_VEHICLE_RECORDS");
        return;
      }

      const reviewImageUrl = await (
        reviewImagePromiseRef.current ??
        readFileAsDataUrl(file)
      );

      if (
        activeRequestRef.current?.id !== request.id ||
        request.controller.signal.aborted
      ) {
        return;
      }

      const parsed = attempt.parsed;

      setOcrText(attempt.rawText);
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
        fileName: file.name,
        imageUrl: reviewImageUrl,
      });

      navigate("/ocr-review");
    } catch (error) {
      if (
        activeRequestRef.current?.id !== request.id
      ) {
        return;
      }

      resetOCR();

      if (
        error instanceof DOMException &&
        error.name === "AbortError"
      ) {
        setWorkspaceError("OCR_ABORTED");
      } else if (
        error instanceof ImageWorkspaceError
      ) {
        setWorkspaceError(error.code, error.message);
      } else {
        console.error(error);
        setWorkspaceError("OCR_FAILED");
      }
    } finally {
      if (
        activeRequestRef.current?.id === request.id
      ) {
        activeRequestRef.current = null;
        setWorkspace((current) => ({
          ...current,
          loading: false,
        }));
      }
    }
  };

  const prosesOCR = () => {
    if (
      !workspace.sourceFile ||
      workspace.loading ||
      cropTooSmall
    ) {
      if (cropTooSmall) {
        setWorkspaceError("CROP_TOO_SMALL");
      }
      return;
    }

    void runOCR(workspace.sourceFile);
  };

  const handleRetry = () => {
    if (
      !workspace.sourceFile ||
      workspace.loading
    ) {
      return;
    }

    if (
      workspace.error?.code ===
      "IMAGE_DECODE_FAILED"
    ) {
      selectFile(workspace.sourceFile, "picker");
      return;
    }

    void runOCR(workspace.sourceFile);
  };

  const handleAbortOCR = () => {
    const activeRequest = activeRequestRef.current;

    if (!activeRequest) return;

    activeRequest.controller.abort();
    activeRequestRef.current = null;
    setWorkspace((current) => ({
      ...current,
      loading: false,
      error: {
        code: "OCR_ABORTED",
        message: workspaceErrorMessage(
          "OCR_ABORTED",
          current.sourceFile?.name ?? "gambar",
        ),
      },
    }));
  };

  const handleDragOver = (
    event: React.DragEvent<HTMLLabelElement>,
  ) => {
    event.preventDefault();

    if (!workspace.loading) {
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

    if (workspace.loading) return;

    const file = event.dataTransfer.files[0];

    if (file) {
      selectFile(file, "drop");
    }
  };

  const handleUploadKeyDown = (
    event: React.KeyboardEvent<HTMLLabelElement>,
  ) => {
    if (
      !workspace.loading &&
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
        aria-disabled={workspace.loading}
        onKeyDown={handleUploadKeyDown}
        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 outline-none transition focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
          workspace.loading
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
          disabled={workspace.loading}
          onChange={handleImageChange}
        />
      </label>

      {workspace.error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-red-900"
        >
          <p className="font-semibold">
            Scan belum dapat diproses
          </p>
          <p className="mt-1 text-sm">
            {workspace.error.message}
          </p>

          {workspace.sourceFile &&
            workspace.error.code !==
              "UNSUPPORTED_FILE" && (
              <button
                type="button"
                disabled={
                  workspace.loading || cropTooSmall
                }
                onClick={handleRetry}
                className="mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-red-300"
              >
                {workspace.loading
                  ? "Mencoba Lagi…"
                  : "Coba Lagi"}
              </button>
            )}
        </div>
      )}

      {workspace.previewUrl && (
        <>
          <section className="mt-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-bold">
                Image Workspace
              </h3>
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  workspace.cropMode === "full-image"
                    ? "bg-slate-100 text-slate-700"
                    : "bg-blue-100 text-blue-700"
                }`}
              >
                Mode aktif:{" "}
                {workspace.cropMode === "full-image"
                  ? "Full Image"
                  : "Manual Crop"}
              </span>
            </div>

            {workspace.cropMode === "manual" &&
            workspace.normalizedCrop &&
            dimensions ? (
              <ManualCropEditor
                previewUrl={workspace.previewUrl}
                crop={workspace.normalizedCrop}
                dimensions={dimensions}
                disabled={workspace.loading}
                onChange={updateManualCrop}
                onImageLoad={handlePreviewLoad}
                onImageError={handlePreviewError}
              />
            ) : (
              <div className="overflow-auto rounded-xl border border-slate-300 bg-slate-100 p-3">
                <img
                  src={workspace.previewUrl}
                  alt="Preview gambar STCK"
                  draggable={false}
                  onLoad={handlePreviewLoad}
                  onError={handlePreviewError}
                  className="block max-h-[500px] max-w-full rounded-lg"
                />
              </div>
            )}

            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-lg bg-slate-50 p-3">
                <span className="block text-slate-500">
                  Gambar natural
                </span>
                <strong>
                  {dimensions
                    ? `${dimensions.width} × ${dimensions.height} px`
                    : "Membaca dimensi…"}
                </strong>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <span className="block text-slate-500">
                  Input OCR
                </span>
                <strong>
                  {workspace.cropMode === "full-image"
                    ? "File asli"
                    : "PNG lossless"}
                </strong>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <span className="block text-slate-500">
                  Ukuran area
                </span>
                <strong>
                  {workspace.cropMode === "full-image" &&
                  dimensions
                    ? `${dimensions.width} × ${dimensions.height} px`
                    : pixelCrop
                      ? `${pixelCrop.width} × ${pixelCrop.height} px`
                      : "Belum tersedia"}
                </strong>
              </div>
            </div>

            {cropTooSmall && (
              <p
                role="alert"
                className="mt-3 text-sm font-medium text-red-700"
              >
                Area terlalu kecil. Minimal{" "}
                {MINIMUM_CROP_PIXELS} ×{" "}
                {MINIMUM_CROP_PIXELS} piksel.
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={workspace.loading}
                onClick={useFullImage}
                className={`rounded-lg border px-4 py-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  workspace.cropMode === "full-image"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Gunakan Gambar Penuh
              </button>
              <button
                type="button"
                disabled={
                  workspace.loading || !dimensions
                }
                onClick={useManualCrop}
                className={`rounded-lg border px-4 py-2 font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  workspace.cropMode === "manual"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Pilih Area Manual
              </button>
              <button
                type="button"
                disabled={workspace.loading}
                onClick={useFullImage}
                className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Reset Area
              </button>
            </div>
          </section>

          <p className="mt-4 text-sm text-gray-500">
            {workspace.cropMode === "full-image"
              ? "Tesseract menerima object File asli tanpa canvas atau Blob baru."
              : "Area dipotong dari file asli pada koordinat natural pixel dan dikirim sebagai PNG lossless tanpa resize."}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              ref={readButtonRef}
              type="button"
              onClick={prosesOCR}
              disabled={
                workspace.loading ||
                !workspace.sourceFile ||
                !dimensions ||
                cropTooSmall
              }
              className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
            >
              {workspace.loading
                ? "Membaca Gambar..."
                : workspace.cropMode === "manual"
                  ? "Scan Area Ini"
                  : "Baca Gambar"}
            </button>

            {workspace.loading && (
              <button
                type="button"
                onClick={handleAbortOCR}
                className="rounded-lg border border-amber-500 px-5 py-3 font-semibold text-amber-800 transition hover:bg-amber-50"
              >
                Batalkan Proses
              </button>
            )}

            <button
              type="button"
              disabled={workspace.loading}
              onClick={clearScanWorkspace}
              className="rounded-lg border border-red-300 px-5 py-3 font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Batalkan Scan
            </button>
          </div>

          {workspace.loading && (
            <div className="mt-5">
              <div className="h-3 w-full overflow-hidden rounded-full bg-gray-200">
                <div className="h-full w-full animate-pulse bg-blue-600" />
              </div>

              <p className="mt-3 text-sm text-gray-500">
                {workspace.cropMode === "manual"
                  ? "Menyiapkan PNG crop full-resolution dan menjalankan OCR…"
                  : "Menjalankan OCR pada object File asli…"}
              </p>
            </div>
          )}

          <div className="mt-8">
            <h3 className="mb-3 text-xl font-bold">
              Hasil OCR
            </h3>

            <div className="min-h-[220px] overflow-auto whitespace-pre-wrap rounded-lg border bg-gray-100 p-4">
              {workspace.loading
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
