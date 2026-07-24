import type { ReactNode } from "react";

type Variant =
  | "default"
  | "success"
  | "warning"
  | "info"
  | "danger";

type Props = {
  title: string;
  subtitle: string;
  value?: string | number;
  icon?: ReactNode;
  variant?: Variant;
};

const variantClass: Record<Variant, string> = {
  default: "from-indigo-600 to-blue-500",
  success: "from-green-600 to-emerald-500",
  warning: "from-yellow-500 to-orange-500",
  info: "from-sky-600 to-cyan-500",
  danger: "from-red-600 to-rose-500",
};

function InsightCard({
  title,
  subtitle,
  value,
  icon,
  variant = "default",
}: Props) {
  return (
    <div
      className={`
        rounded-xl
        shadow-lg
        text-white
        p-6
        bg-gradient-to-r
        ${variantClass[variant]}
      `}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm opacity-80">
            {title}
          </p>

          {value !== undefined && (
            <h2 className="text-3xl font-bold mt-3">
              {value}
            </h2>
          )}

          <p
            className={`text-sm opacity-80 ${
              value !== undefined ? "mt-4" : "mt-3"
            }`}
          >
            {subtitle}
          </p>
        </div>

        {icon && (
          <div className="ml-4 opacity-90">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

export default InsightCard;