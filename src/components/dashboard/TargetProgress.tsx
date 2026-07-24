type Props = {
  current: number;
  target: number;
};

function TargetProgress({
  current,
  target,
}: Props) {

  const percent =
    Math.min((current / target) * 100, 100);

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">

      <div className="flex justify-between">

        <h2 className="text-xl font-bold">
          🎯 Target Hari Ini
        </h2>

        <span className="font-semibold">
          {percent.toFixed(0)}%
        </span>

      </div>

      <p className="mt-6 text-3xl font-bold">

        {current}

        <span className="text-gray-500 text-lg">

          {" "}
          / {target} Unit

        </span>

      </p>

      <div className="h-4 rounded-full bg-gray-200 mt-6">

        <div
          className="h-4 rounded-full bg-green-500 transition-all"
          style={{
            width: `${percent}%`,
          }}
        />

      </div>

    </div>
  );
}

export default TargetProgress;