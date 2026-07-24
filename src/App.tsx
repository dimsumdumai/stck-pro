import Sidebar from "./components/layout/Sidebar";

import Dashboard from "./pages/Dashboard";
import Calculator from "./pages/Calculator";
import OCRReview from "./pages/OCRReview";
import History from "./pages/History";
import Statistic from "./pages/Statistic";
import Report from "./pages/Report";

import { Routes, Route } from "react-router-dom";

import {
  Bell,
  Search,
  UserCircle2,
} from "lucide-react";

function App() {
  return (
    <div className="flex h-screen bg-slate-100">

      {/* ================= SIDEBAR ================= */}

      <Sidebar />

      {/* ================= CONTENT ================= */}

      <div className="flex flex-1 flex-col overflow-hidden">

        {/* ================= TOPBAR ================= */}

        <header className="h-16 bg-white border-b border-slate-200 shadow-sm flex items-center justify-between px-8">

          {/* Search */}

          <div className="relative w-96">

            <Search
              size={18}
              className="absolute left-3 top-3 text-gray-400"
            />

            <input
              type="text"
              placeholder="Cari menu..."
              className="w-full rounded-xl border border-gray-300 py-2 pl-10 pr-4 outline-none focus:ring-2 focus:ring-blue-500"
            />

          </div>

          {/* Right */}

          <div className="flex items-center gap-6">

            <button className="relative">

              <Bell
                size={22}
                className="text-slate-600"
              />

              <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500"></span>

            </button>

            <div className="text-right">

              <p className="font-semibold">
                Dimas Andaru
              </p>

              <p className="text-sm text-slate-500">
                Penanggung Jawab Samsat
              </p>

            </div>

            <UserCircle2
              size={40}
              className="text-blue-600"
            />

          </div>

        </header>

        {/* ================= PAGE ================= */}

        <main className="flex-1 overflow-y-auto p-8">

          <Routes>

            <Route
              path="/"
              element={<Dashboard />}
            />

            <Route
              path="/calculator"
              element={<Calculator />}
            />

            <Route
              path="/ocr-review"
              element={<OCRReview />}
            />

            <Route
              path="/history"
              element={<History />}
            />

            <Route
              path="/statistik"
              element={<Statistic />}
            />

            <Route
              path="/report"
              element={<Report />}
            />

          </Routes>

        </main>

      </div>

    </div>
  );
}

export default App;