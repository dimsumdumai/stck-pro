import type { SortType } from "../../utils/historyUtils";

type Props = {
  keyword: string;
  setKeyword: (value: string) => void;

  golongan: string;
  setGolongan: (value: string) => void;

  sort: SortType;
  setSort: (value: SortType) => void;
};

function HistoryToolbar({
  keyword,
  setKeyword,
  golongan,
  setGolongan,
  sort,
  setSort,
}: Props) {
  return (
    <div className="bg-white rounded-xl shadow p-4">

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <input
          type="text"
          placeholder="🔍 Cari scan..."
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          className="border rounded-lg px-4 py-2"
        />

        <select
          value={golongan}
          onChange={(e) => setGolongan(e.target.value)}
          className="border rounded-lg px-4 py-2"
        >
          <option value="ALL">Semua Golongan</option>
          <option value="C1">C1</option>
          <option value="DP">DP</option>
          <option value="F">F</option>
          <option value="EP">EP</option>
        </select>

        <select
          value={sort}
          onChange={(e) =>
            setSort(e.target.value as SortType)
          }
          className="border rounded-lg px-4 py-2"
        >
          <option value="newest">Terbaru</option>
          <option value="oldest">Terlama</option>
          <option value="unit">Unit Terbanyak</option>
          <option value="swdkllj">SWDKLLJ Terbesar</option>
        </select>

      </div>

    </div>
  );
}

export default HistoryToolbar;