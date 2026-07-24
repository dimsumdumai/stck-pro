type Props = {
  vehicle: {
    C1: number;
    DP: number;
    F: number;
    EP: number;
  };
};

function VehicleStatistic({ vehicle }: Props) {
  const total =
    vehicle.C1 +
    vehicle.DP +
    vehicle.F +
    vehicle.EP;

  const percent = (value: number) =>
    total === 0 ? 0 : (value / total) * 100;

  const items = [
    { label: "C1", value: vehicle.C1 },
    { label: "DP", value: vehicle.DP },
    { label: "F", value: vehicle.F },
    { label: "EP", value: vehicle.EP },
  ];

  return (
    <div className="bg-white rounded-xl shadow-md p-6">

      <h2 className="text-xl font-bold mb-6">
        Distribusi Kendaraan
      </h2>

      <div className="space-y-5">

        {items.map((item) => (
          <div key={item.label}>

            <div className="flex justify-between mb-2">

              <span className="font-medium">
                {item.label}
              </span>

              <span>
                {item.value} Unit
              </span>

            </div>

            <div className="w-full bg-gray-200 rounded-full h-4">

              <div
                className="bg-blue-600 h-4 rounded-full transition-all duration-700"
                style={{
                  width: `${percent(item.value)}%`,
                }}
              />

            </div>

          </div>
        ))}

      </div>

    </div>
  );
}

export default VehicleStatistic;