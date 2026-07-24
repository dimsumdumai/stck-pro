import { NavLink } from "react-router-dom";

import {
  Home,
  ScanLine,
  History,
  BarChart3,
  FileText,
  Settings,
  Car,
  Wifi,
} from "lucide-react";

function Sidebar() {
  const menuClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
      isActive
        ? "bg-blue-600 text-white shadow-lg"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;

  return (
    <aside className="relative flex flex-col w-72 min-h-screen bg-slate-900 shadow-2xl">

      {/* ================= LOGO ================= */}

      <div className="p-6 border-b border-slate-800">

        <div className="flex items-center gap-3">

          <div className="bg-blue-600 rounded-xl p-3">
            <Car size={28} className="text-white" />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-white">
              STCK PRO
            </h1>

            <p className="text-sm text-slate-400">
              OCR & Monitoring
            </p>
          </div>

        </div>

      </div>

      {/* ================= MENU ================= */}

      <nav className="flex-1 p-4 space-y-2">

        <NavLink to="/" className={menuClass}>
          <Home size={20} />
          <span>Dashboard</span>
        </NavLink>

        <NavLink to="/calculator" className={menuClass}>
          <ScanLine size={20} />
          <span>Scan STCK</span>
        </NavLink>

        <NavLink to="/history" className={menuClass}>
          <History size={20} />
          <span>Riwayat</span>
        </NavLink>

        <NavLink to="/statistik" className={menuClass}>
          <BarChart3 size={20} />
          <span>Statistik</span>
        </NavLink>

        <NavLink to="/report" className={menuClass}>
          <FileText size={20} />
          <span>Laporan</span>
        </NavLink>

        {/* Soon */}

        <div className="flex items-center gap-3 px-4 py-3 rounded-xl text-slate-500 cursor-not-allowed">

          <Settings size={20} />

          <div className="flex flex-col">

            <span>Pengaturan</span>

            <span className="text-xs">
              Coming Soon
            </span>

          </div>

        </div>

      </nav>

      {/* ================= FOOTER ================= */}

      <div className="border-t border-slate-800 p-5">

        <div className="bg-slate-800 rounded-xl p-4">

          <div className="flex items-center gap-2 text-green-400">

            <Wifi size={18} />

            <span className="font-medium">
              Online
            </span>

          </div>

          <div className="mt-3 text-sm text-slate-400">

            <p>STCK PRO v5.0</p>

            <p className="mt-1">
              © 2026 Dimas Andaru
            </p>

          </div>

        </div>

      </div>

    </aside>
  );
}

export default Sidebar;