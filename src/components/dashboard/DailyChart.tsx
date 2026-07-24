import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

import { useChartStore } from "../../store/chartStore";

function DailyChart() {
  const data = useChartStore(
    (state) => state.weeklyTrend
  );

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 h-[420px]">
      <h2 className="text-xl font-bold mb-4">
        Aktivitas Scan Harian
      </h2>

      <ResponsiveContainer width="100%" height="90%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />

          <XAxis dataKey="day" />

          <YAxis allowDecimals={false} />

          <Tooltip
            formatter={(value) => [
              `${value} Scan`,
              "Jumlah Scan",
            ]}
          />

          <Bar
            dataKey="scan"
            fill="#2563EB"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default DailyChart;