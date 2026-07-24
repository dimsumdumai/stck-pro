type StatCardProps = {
  title: string;
  value: string;
  subtitle: string;
  icon?: string;
  color?: string;
};

function StatCard({
  title,
  value,
  subtitle,
  icon = "📊",
  color = "from-blue-600 to-blue-500",
}: StatCardProps) {
  return (
    <div
      className={`bg-gradient-to-r ${color}
      rounded-2xl
      shadow-lg
      p-6
      text-white
      transition-all
      duration-300
      hover:scale-[1.02]
      hover:shadow-xl`}
    >
      <div className="flex justify-between items-start">

        <div>

          <p className="text-sm opacity-80">
            {title}
          </p>

          <h2 className="text-3xl font-bold mt-2">
            {value}
          </h2>

        </div>

        <div className="text-5xl opacity-70">
          {icon}
        </div>

      </div>

      <p className="text-sm mt-6 opacity-80">
        {subtitle}
      </p>

    </div>
  );
}

export default StatCard;