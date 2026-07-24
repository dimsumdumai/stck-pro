import { NavLink } from "react-router-dom";

const actions = [
  {
    title: "Scan Baru",
    icon: "📷",
    path: "/calculator",
    color: "from-blue-600 to-blue-500",
  },
  {
    title: "Riwayat",
    icon: "📂",
    path: "/history",
    color: "from-green-600 to-green-500",
  },
  {
    title: "Statistik",
    icon: "📈",
    path: "/statistik",
    color: "from-orange-500 to-yellow-500",
  },
  {
    title: "Laporan",
    icon: "📄",
    path: "/report",
    color: "from-purple-600 to-fuchsia-500",
  },
];

function QuickAction() {
  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">

      <h2 className="text-xl font-bold mb-6">
        ⚡ Quick Action
      </h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        {actions.map((action) => (

          <NavLink
            key={action.path}
            to={action.path}
            className={`bg-gradient-to-r ${action.color}
            rounded-xl
            p-6
            text-white
            text-center
            transition
            hover:scale-105`}
          >

            <div className="text-5xl">
              {action.icon}
            </div>

            <p className="mt-4 font-semibold">
              {action.title}
            </p>

          </NavLink>

        ))}

      </div>

    </div>
  );
}

export default QuickAction;