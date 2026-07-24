import { useDashboardStore } from "../store/dashboardStore";

function Report() {
  const data = useDashboardStore(
    (state) => state.dashboard
  );

  const today = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <h1 className="text-4xl font-bold">
        Laporan Harian
      </h1>

      <p className="text-gray-500 mt-2">
        Ringkasan operasional STCK
      </p>

      <div className="bg-white rounded-xl shadow-md mt-8 p-8">
        <h2 className="text-2xl font-bold mb-8">
          📄 Rekap Harian
        </h2>

        <div className="space-y-3 text-lg">
          <p>
            <b>Tanggal</b> : {today}
          </p>

          <p>
            <b>Total Scan</b> : {data.totalScan}
          </p>

          <p>
            <b>Total Kendaraan</b> : {data.totalUnit}
          </p>

          <p>
            <b>Total SWDKLLJ</b> : Rp{" "}
            {data.totalSWDKLLJ.toLocaleString("id-ID")}
          </p>

          <p>
            <b>Rata-rata Unit</b> :{" "}
            {data.averageUnit.toFixed(1)}
          </p>

          <p>
            <b>Rata-rata SWDKLLJ</b> : Rp{" "}
            {data.averageSWDKLLJ.toLocaleString("id-ID")}
          </p>

          <p>
            <b>Distribusi Kendaraan</b>
          </p>

          <ul className="ml-6 list-disc">
            <li>C1 : {data.vehicle.C1}</li>
            <li>DP : {data.vehicle.DP}</li>
            <li>F : {data.vehicle.F}</li>
            <li>EP : {data.vehicle.EP}</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default Report;