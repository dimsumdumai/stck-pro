import type { LucideIcon } from "lucide-react";

type Props = {
  title: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  color: string;
};

function IconCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
}: Props) {
  return (
    <div
      className={`rounded-2xl bg-gradient-to-r ${color} p-6 text-white shadow-lg transition-all duration-300 hover:scale-[1.02] hover:shadow-xl`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm opacity-80">{title}</p>

          <h2 className="mt-2 text-3xl font-bold">
            {value}
          </h2>
        </div>

        <div className="rounded-xl bg-white/20 p-3">
          <Icon size={30} />
        </div>
      </div>

      <div className="mt-6 border-t border-white/20 pt-4">
        <p className="text-sm opacity-80">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

export default IconCard;