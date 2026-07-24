import type { HistoryItem } from "../../types/history";
import HistoryRow from "./HistoryRow";

type Props = {
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
};

function HistoryTable({
  history,
  onSelect,
}: Props) {
  if (history.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow p-10 text-center text-gray-500">
        Belum ada riwayat scan.
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow overflow-hidden">

      <table className="w-full">

        <thead className="bg-blue-600 text-white">

          <tr>
            <th className="p-3">Tanggal</th>
            <th className="p-3">File</th>
            <th className="p-3 text-center">Unit</th>
            <th className="p-3 text-right">SWDKLLJ</th>
          </tr>

        </thead>

        <tbody>

          {history.map((item) => (
            <HistoryRow
              key={item.id}
              item={item}
              onClick={() => onSelect(item)}
            />
          ))}

        </tbody>

      </table>

    </div>
  );
}

export default HistoryTable;