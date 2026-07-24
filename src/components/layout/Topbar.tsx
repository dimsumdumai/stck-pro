import { Bell, Search, UserCircle2 } from "lucide-react";

function Topbar() {
  return (
    <header className="h-16 bg-white border-b border-slate-200 shadow-sm flex items-center justify-between px-8">

      <div className="relative w-96">

        <Search
          size={18}
          className="absolute left-3 top-3 text-gray-400"
        />

        <input
          placeholder="Cari menu..."
          className="w-full rounded-xl border border-gray-300 py-2 pl-10 pr-4 focus:ring-2 focus:ring-blue-500 outline-none"
        />

      </div>

      <div className="flex items-center gap-6">

        <Bell size={22} className="text-slate-600" />

        <div className="text-right">

          <p className="font-semibold">
            Dimas Andaru
          </p>

          <p className="text-sm text-slate-500">
            Penanggung Jawab Samsat Pekanbaru Kota
          </p>

        </div>

        <UserCircle2
          size={40}
          className="text-blue-600"
        />

      </div>

    </header>
  );
}

export default Topbar;