import { useState } from "react";

import { useHistoryStore } from "../store/historyStore";
import { exportHistoryExcel } from "../services/excelService";

import type { HistoryItem } from "../types/history";


import {
  filterHistory,
  type SortType,
} from "../utils/historyUtils";

import {
  paginate,
  totalPages,
} from "../utils/pagination";

import HistoryToolbar from "../components/history/HistoryToolbar";
import HistoryTable from "../components/history/HistoryTable";
import HistoryDetailModal from "../components/history/HistoryDetailModal";
import Pagination from "../components/history/Pagination";

function History() {
  const history = useHistoryStore(
    (state) => state.history
  );

  const clearAll = useHistoryStore(
    (state) => state.clearAll
  );

  const [keyword, setKeyword] = useState("");

  const [golongan, setGolongan] =
    useState("ALL");

  const [sort, setSort] =
    useState<SortType>("newest");

  const [selectedItem, setSelectedItem] =
    useState<HistoryItem | null>(null);

  const [page, setPage] = useState(1);

  const pageSize = 10;

  const filteredHistory = filterHistory(
    history,
    keyword,
    golongan,
    sort
  );

  const totalPage = totalPages(
    filteredHistory.length,
    pageSize
  );

  const currentData = paginate(
    filteredHistory,
    page,
    pageSize
  );

  const handleKeywordChange = (value: string) => {
    setKeyword(value);
    setPage(1);
  };

  const handleGolonganChange = (value: string) => {
    setGolongan(value);
    setPage(1);
  };

  const handleSortChange = (value: SortType) => {
    setSort(value);
    setPage(1);
  };

  const handleClear = () => {
    if (!confirm("Hapus seluruh riwayat scan?")) {
      return;
    }

    clearAll();
  };

  return (
    <div className="p-6 space-y-6">

      {/* Header */}

      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4">

        <h1 className="text-3xl font-bold">
          Riwayat Scan
        </h1>

        <button
          onClick={handleClear}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg"
        >
          🗑 Hapus Riwayat
        </button>

        <button
           onClick={() => exportHistoryExcel(filteredHistory)
     }
  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
>
  📊 Export Excel
</button>

      </div>

      {/* Toolbar */}

      <HistoryToolbar
        keyword={keyword}
        setKeyword={handleKeywordChange}
        golongan={golongan}
        setGolongan={handleGolonganChange}
        sort={sort}
        setSort={handleSortChange}
      />

      {/* Table */}

      <HistoryTable
        history={currentData}
        onSelect={setSelectedItem}
      />

      {/* Pagination */}

      <Pagination
        page={page}
        totalPage={totalPage}
        onChange={setPage}
      />

      {/* Detail */}

      <HistoryDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
      />

    </div>
  );
}

export default History;
