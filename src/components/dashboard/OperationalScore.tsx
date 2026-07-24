import {
  Award,
  TrendingUp,
  Car,
  Target,
  Wallet,
} from "lucide-react";

interface Props {
  score: number;
  grade: string;

  productivity: number;
  swdkllj: number;
  distribution: number;
  target: number;
}

export default function OperationalScore({
  score,
  grade,
  productivity,
  swdkllj,
  distribution,
  target,
}: Props) {
  const progress = Math.min(score, 100);

  return (
    <div className="rounded-3xl bg-gradient-to-r from-indigo-700 via-blue-600 to-cyan-500 text-white shadow-2xl p-8">

      <div className="flex justify-between items-center">

        <div>

          <p className="text-lg opacity-80">
            Operational Score
          </p>

          <h1 className="text-7xl font-black mt-2">
            {score}
          </h1>

          <div className="flex items-center gap-2 mt-2">
            <Award size={22} />
            <span className="text-xl font-semibold">
              {grade}
            </span>
          </div>

        </div>

        <div className="hidden lg:flex">

          <div className="w-36 h-36 rounded-full border-8 border-white/30 flex items-center justify-center">

            <span className="text-4xl font-bold">
              {progress}%
            </span>

          </div>

        </div>

      </div>

      <div className="mt-8">

        <div className="w-full bg-white/20 rounded-full h-3">

          <div
            className="bg-white h-3 rounded-full"
            style={{
              width: `${progress}%`,
            }}
          />

        </div>

      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-6 mt-8">

        <ScoreItem
          icon={<TrendingUp size={20} />}
          label="Produktivitas"
          value={`${productivity}/30`}
        />

        <ScoreItem
          icon={<Wallet size={20} />}
          label="SWDKLLJ"
          value={`${swdkllj}/30`}
        />

        <ScoreItem
          icon={<Car size={20} />}
          label="Distribusi"
          value={`${distribution}/20`}
        />

        <ScoreItem
          icon={<Target size={20} />}
          label="Target"
          value={`${target}/20`}
        />

      </div>

    </div>
  );
}

interface ItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

function ScoreItem({
  icon,
  label,
  value,
}: ItemProps) {
  return (
    <div className="bg-white/10 rounded-2xl p-4">

      <div className="flex items-center gap-2">

        {icon}

        <span className="text-sm opacity-80">
          {label}
        </span>

      </div>

      <h2 className="text-2xl font-bold mt-3">
        {value}
      </h2>

    </div>
  );
}