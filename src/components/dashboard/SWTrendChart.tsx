import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import { useChartStore } from "../../store/chartStore";

function SWTrendChart() {
  const data = useChartStore(
    (state) => state.swTrend
  );

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 h-[420px]">
      <h2 className="text-xl font-bold mb-4">
        Trend SWDKLLJ
      </h2>

      <ResponsiveContainer width="100%" height="90%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />

          <XAxis dataKey="day" />

          <YAxis />

          <Tooltip
            formatter={(value) => {
              const nominal = Number(value ?? 0);

              return [
                `Rp ${nominal.toLocaleString("id-ID")}`,
                "SWDKLLJ",
              ];
            }}
          />

          <Bar
            dataKey="value"
            fill="#16A34A"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default SWTrendChart;