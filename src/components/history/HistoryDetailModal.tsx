import type { HistoryItem } from "../../types/history";

type Props = {
  item: HistoryItem | null;
  onClose: () => void;
};

function HistoryDetailModal({
  item,
  onClose,
}: Props) {
  if (!item) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">

      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">

        <div className="flex justify-between items-center border-b p-5">

          <h2 className="text-2xl font-bold">
            Detail Scan
          </h2>

          <button
            onClick={onClose}
            className="text-2xl"
          >
            ×
          </button>

        </div>

        <div className="p-6 space-y-4">

          <div className="flex justify-between">
            <span>File</span>
            <strong>{item.fileName}</strong>
          </div>

          <div className="flex justify-between">
            <span>Tanggal</span>
            <strong>{item.tanggal}</strong>
          </div>

          <hr />

          <div className="flex justify-between">
            <span>C1</span>
            <strong>{item.C1}</strong>
          </div>

          <div className="flex justify-between">
            <span>DP</span>
            <strong>{item.DP}</strong>
          </div>

          <div className="flex justify-between">
            <span>F</span>
            <strong>{item.F}</strong>
          </div>

          <div className="flex justify-between">
            <span>EP</span>
            <strong>{item.EP}</strong>
          </div>

          <hr />

          <div className="flex justify-between text-lg font-bold">
            <span>Total Unit</span>
            <span>{item.totalUnit}</span>
          </div>

          <div className="flex justify-between text-lg font-bold text-blue-700">
            <span>Total SWDKLLJ</span>
            <span>
              Rp {item.totalSWDKLLJ.toLocaleString("id-ID")}
            </span>
          </div>

        </div>

      </div>

    </div>
  );
}

export default HistoryDetailModal;