import type { HistoryItem } from "../../types/history";

type Props = {
  history: HistoryItem[];
};

function RecentHistory({ history }: Props) {
  return (
    <div className="bg-white rounded-xl shadow-md p-6">

      <h2 className="text-xl font-bold mb-6">
        5 Scan Terakhir
      </h2>

      <table className="w-full">

        <thead>
          <tr className="border-b">
            <th className="text-left py-2">Tanggal</th>
            <th className="text-center py-2">Unit</th>
            <th className="text-right py-2">SWDKLLJ</th>
          </tr>
        </thead>

        <tbody>

          {history.map((item) => (
            <tr key={item.id} className="border-b">

              <td className="py-3">
                {item.tanggal}
              </td>

              <td className="text-center">
                {item.totalUnit}
              </td>

              <td className="text-right">
                Rp {item.totalSWDKLLJ.toLocaleString("id-ID")}
              </td>

            </tr>
          ))}

        </tbody>

      </table>

    </div>
  );
}

export default RecentHistory;