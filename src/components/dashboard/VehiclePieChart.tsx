import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
} from "recharts";

import { useChartStore } from "../../store/chartStore";

const COLORS = [
  "#2563EB",
  "#16A34A",
  "#F59E0B",
  "#DC2626",
];

function VehiclePieChart() {
  const data = useChartStore(
    (state) => state.vehicleDistribution
  );

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 h-[420px]">
      <h2 className="text-xl font-bold mb-4">
        Distribusi Kendaraan
      </h2>

      <ResponsiveContainer width="100%" height="90%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            outerRadius={120}
            label
          >
            {data.map((_, index) => (
              <Cell
                key={index}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Pie>

          <Tooltip />

          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export default VehiclePieChart;