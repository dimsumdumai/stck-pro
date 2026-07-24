import { useDashboardStore } from "../store/dashboardStore";

import StatCard from "../components/dashboard/StatCard";
import InsightCard from "../components/dashboard/InsightCard";
import TargetProgress from "../components/dashboard/TargetProgress";
import QuickAction from "../components/dashboard/QuickAction";
import RecentHistory from "../components/dashboard/RecentHistory";

import VehiclePieChart from "../components/dashboard/VehiclePieChart";
import WeeklyTrendChart from "../components/dashboard/WeeklyTrendChart";
import SWTrendChart from "../components/dashboard/SWTrendChart";
import OperationalScore from "../components/dashboard/OperationalScore";

function Dashboard() {
  const dashboard = useDashboardStore(
    (state) => state.dashboard
  );

  const hour = new Date().getHours();

const greeting =
  hour < 11
    ? "Selamat Pagi"
    : hour < 15
    ? "Selamat Siang"
    : hour < 18
    ? "Selamat Sore"
    : "Selamat Malam";

  return (
    <div className="space-y-8">
      {/* ================= HEADER ================= */}

      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4">
        <div>
         <h1 className="text-4xl font-bold">
  {greeting} 👋
         </h1>

          <p className="text-gray-500 mt-2">
            Monitoring aktivitas OCR, kendaraan, dan SWDKLLJ secara real-time.
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-lg px-6 py-4">
          <p className="text-sm text-gray-500">
            Update Terakhir
          </p>

          <h2 className="font-semibold text-lg">
            {new Date().toLocaleString("id-ID")}
          </h2>

          <p className="text-green-600 mt-1 font-medium">
            🟢 Sistem Online
          </p>
        </div>
      </div>

    <OperationalScore
  score={dashboard.score.score}
  grade={dashboard.score.grade}
  productivity={dashboard.score.productivity}
  swdkllj={dashboard.score.swdkllj}
  distribution={dashboard.score.distribution}
  target={dashboard.score.target}
/>

      {/* ================= KPI ================= */}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard
          title="Scan Hari Ini"
          value={dashboard.scanHariIni.toString()}
          subtitle="Jumlah scan hari ini"
          icon="📄"
          color="from-blue-700 to-blue-500"
        />

        <StatCard
          title="Total Scan"
          value={dashboard.totalScan.toString()}
          subtitle="Semua riwayat scan"
          icon="📁"
          color="from-green-600 to-emerald-500"
        />

        <StatCard
          title="Total Kendaraan"
          value={dashboard.totalUnit.toString()}
          subtitle="Seluruh kendaraan"
          icon="🚗"
          color="from-orange-500 to-yellow-500"
        />

        <StatCard
          title="Total SWDKLLJ"
          value={`Rp ${dashboard.totalSWDKLLJ.toLocaleString("id-ID")}`}
          subtitle="Akumulasi SWDKLLJ"
          icon="💰"
          color="from-purple-700 to-fuchsia-500"
        />
      </div>

      {/* ================= TARGET ================= */}

      <TargetProgress
        current={dashboard.totalUnit}
        target={dashboard.targetHarian}
      />

      {/* ================= QUICK ACTION ================= */}

      <QuickAction />

      {/* ================= INSIGHT ================= */}

      {/* ================= INSIGHT AI ================= */}

<div>
  <div className="mb-4">
    <h2 className="text-2xl font-bold">
      💡 Insight Operasional
    </h2>

    <p className="text-gray-500">
      Analisis otomatis berdasarkan data OCR.
    </p>
  </div>

  <div className="grid gap-4">
    {dashboard.insights.map((item, index) => (
      <InsightCard
        key={index}
        title={item.title}
        subtitle={item.description}
        variant={item.type}
      />
    ))}
  </div>
</div>

<div>
  <div className="mb-4">
    <h2 className="text-2xl font-bold">
      🎯 Rekomendasi
    </h2>

    <p className="text-gray-500">
      Rekomendasi otomatis berdasarkan aktivitas OCR.
    </p>
  </div>

  <div className="grid gap-4">
    {dashboard.recommendations.map((item, index) => (
      <InsightCard
        key={index}
        title={item.title}
        subtitle={item.description}
        variant={item.type}
      />
    ))}
  </div>
</div>

      {/* ================= ANALYTICS ================= */}

      <div>
        <div className="mb-4">
          <h2 className="text-2xl font-bold">
            Analytics
          </h2>

          <p className="text-gray-500">
            Visualisasi aktivitas OCR dan distribusi kendaraan.
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <VehiclePieChart />

          <WeeklyTrendChart />
        </div>

        <div className="mt-6">
          <SWTrendChart />
        </div>
      </div>

      {/* ================= HISTORY ================= */}

      <RecentHistory
        history={dashboard.recentHistory}
      />
    </div>
  );
}

export default Dashboard;