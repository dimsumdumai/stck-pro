import type { HistoryItem } from "../../types/history";

type Props = {
  item: HistoryItem;
  onClick: () => void;
};

function HistoryRow({
  item,
  onClick,
}: Props) {
  return (
    <tr
      onClick={onClick}
      className="border-b hover:bg-blue-50 cursor-pointer transition"
    >
      <td className="p-3">
        {item.tanggal}
      </td>

      <td className="p-3">
        {item.fileName}
      </td>

      <td className="text-center">
        {item.totalUnit}
      </td>

      <td className="text-right pr-4 font-medium">
        Rp {item.totalSWDKLLJ.toLocaleString("id-ID")}
      </td>
    </tr>
  );
}

export default HistoryRow;