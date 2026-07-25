import { Download, FlaskConical } from "lucide-react";

import { useOCRShadowStore } from "../../store/ocrShadowStore";
import type { STCKCounter } from "../../types/parser";

function formatDuration(value: number): string {
  return `${Math.round(value)} ms`;
}

function counterLabel(counter: STCKCounter): string {
  return [
    `C1 ${counter.C1}`,
    `DP ${counter.DP}`,
    `F ${counter.F}`,
    `EP ${counter.EP}`,
    `Total ${counter.total}`,
  ].join(" · ");
}

function listLabel(values: readonly number[]): string {
  return values.length > 0 ? values.join(", ") : "—";
}

export default function OCRShadowDebugPanel() {
  const status = useOCRShadowStore(
    (state) => state.status,
  );
  const activeFilename = useOCRShadowStore(
    (state) => state.activeFilename,
  );
  const report = useOCRShadowStore(
    (state) => state.report,
  );

  const handleExport = () => {
    if (!report) return;

    const blob = new Blob(
      [JSON.stringify(report, null, 2)],
      {
        type: "application/json",
      },
    );
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `ocr-shadow-${report.id}.json`;
    link.click();
    URL.revokeObjectURL(objectUrl);
  };

  return (
    <details className="rounded-2xl border border-violet-300 bg-violet-50 p-5 text-sm text-slate-800 shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-3 font-semibold text-violet-900">
        <FlaskConical size={20} />
        Eksperimen OCR — Tidak memengaruhi hasil
        <span className="ml-auto rounded-full bg-violet-200 px-3 py-1 text-xs">
          {status === "running"
            ? "Shadow berjalan"
            : status === "failed"
              ? "Shadow gagal"
              : status === "complete"
                ? "Comparison tersedia"
                : "Menunggu scan"}
        </span>
      </summary>

      <div className="mt-5 space-y-4">
        {status === "running" && (
          <p role="status">
            Menjalankan PSM 4 untuk{" "}
            <span className="font-medium">
              {activeFilename}
            </span>
            . Hasil resmi sudah tersedia dan tidak akan
            diubah.
          </p>
        )}

        {report && (
          <>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <Metric
                label="Production records"
                value={`${report.production.records.length} · ${listLabel(
                  report.production.recordNumbers,
                )}`}
              />
              <Metric
                label="Shadow records"
                value={`${report.shadow?.records.length ?? 0} · ${listLabel(
                  report.shadow?.recordNumbers ?? [],
                )}`}
              />
              <Metric
                label="Only production"
                value={listLabel(
                  report.recordsOnlyInProduction,
                )}
              />
              <Metric
                label="Only shadow"
                value={listLabel(
                  report.recordsOnlyInShadow,
                )}
              />
            </div>

            <div className="rounded-xl bg-white p-4">
              <p className="font-semibold">
                Status: {report.status}
              </p>
              <p className="mt-2">
                Production:{" "}
                {counterLabel(
                  report.production.counter,
                )}
              </p>
              <p>
                Shadow:{" "}
                {report.shadow
                  ? counterLabel(report.shadow.counter)
                  : "tidak tersedia"}
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <Metric
                label="Production OCR"
                value={formatDuration(
                  report.productionOcrDurationMs,
                )}
              />
              <Metric
                label="Shadow ROI / OCR"
                value={`${formatDuration(
                  report.shadowRoiDetectionDurationMs,
                )} / ${formatDuration(
                  report.shadowOcrDurationMs,
                )}`}
              />
            </div>

            <div className="rounded-xl bg-white p-4">
              <p className="font-semibold">
                Category disagreement
              </p>
              <p className="mt-1">
                {report.categoryDisagreements.length > 0
                  ? report.categoryDisagreements
                      .map(
                        (item) =>
                          `${item.nomor}: ${item.production} → ${item.shadow}`,
                      )
                      .join(", ")
                  : "—"}
              </p>
            </div>

            <div className="rounded-xl bg-white p-4">
              <p className="font-semibold">ROI bounds</p>
              <pre className="mt-2 overflow-auto text-xs">
                {report.roiBounds
                  ? JSON.stringify(
                      report.roiBounds,
                      null,
                      2,
                    )
                  : `Tidak tersedia${
                      report.fallbackReason
                        ? ` — ${report.fallbackReason}`
                        : ""
                    }`}
              </pre>
            </div>

            {report.status === "shadow_failed" && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800"
              >
                Shadow gagal:{" "}
                {report.errorMessage ??
                  report.fallbackReason ??
                  "penyebab tidak tersedia"}
              </div>
            )}

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 font-semibold text-white transition hover:bg-violet-800"
            >
              <Download size={18} />
              Export Comparison JSON
            </button>

            <p className="text-xs text-slate-600">
              Metadata ringkas disimpan lokal maksimal 20
              report. Raw OCR hanya ikut dalam export apabila
              debug raw flag diaktifkan dan tidak disimpan ke
              localStorage.
            </p>
          </>
        )}
      </div>
    </details>
  );
}

type MetricProps = {
  label: string;
  value: string;
};

function Metric({ label, value }: MetricProps) {
  return (
    <div className="rounded-xl bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-1 break-words font-semibold">
        {value}
      </p>
    </div>
  );
}
