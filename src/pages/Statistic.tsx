import { useDashboardStore } from "../store/dashboardStore";

function Statistic() {
  const data = useDashboardStore(
    (state) => state.dashboard
  );

  return (
    <div>
      <h1 className="text-4xl font-bold">
        Statistik
      </h1>

      <p className="text-gray-500 mt-2">
        Analisis hasil OCR STCK
      </p>

      <div className="grid grid-cols-2 gap-6 mt-8">
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="font-bold text-xl mb-5">
            Ringkasan
          </h2>

          <div className="space-y-3">
            <p>Total Scan : {data.totalScan}</p>

            <p>Total Kendaraan : {data.totalUnit}</p>

            <p>
              Total SWDKLLJ :
              {" "}
              Rp {data.totalSWDKLLJ.toLocaleString("id-ID")}
            </p>

            <p>
              Rata-rata Unit :
              {" "}
              {data.averageUnit.toFixed(1)}
            </p>

            <p>
              Rata-rata SWDKLLJ :
              {" "}
              Rp {data.averageSWDKLLJ.toLocaleString("id-ID")}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="font-bold text-xl mb-5">
            Distribusi Kendaraan
          </h2>

          <div className="space-y-3">
            <p>C1 : {data.vehicle.C1}</p>

            <p>DP : {data.vehicle.DP}</p>

            <p>F : {data.vehicle.F}</p>

            <p>EP : {data.vehicle.EP}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Statistic;