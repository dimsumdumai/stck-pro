import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import { useChartStore } from "../../store/chartStore";

function WeeklyTrendChart() {
  const data = useChartStore(
    (state) => state.weeklyTrend
  );

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 h-[420px]">
      <h2 className="text-xl font-bold mb-4">
        Trend Scan
      </h2>

      <ResponsiveContainer width="100%" height="90%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />

          <XAxis dataKey="day" />

          <YAxis allowDecimals={false} />

          <Tooltip />

          <Line
            type="monotone"
            dataKey="scan"
            stroke="#2563EB"
            strokeWidth={3}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default WeeklyTrendChart;