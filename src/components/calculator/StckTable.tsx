import type { Dispatch, SetStateAction } from "react";
import { initialData } from "../../data/stckData";
import { tarif } from "../../data/tarif";
import { exportExcel } from "../../services/exportExcel";

type StckTableProps = {
  data: typeof initialData;
  setData: Dispatch<SetStateAction<typeof initialData>>;
};

function StckTable({
  data,
  setData,
}: StckTableProps) {

  const totalUnit = data.reduce(
    (sum, item) => sum + item.unit,
    0
  );

  const totalSWDKLLJ = data.reduce(
    (sum, item) =>
      sum +
      item.unit *
        tarif[item.golongan as keyof typeof tarif],
    0
  );

  const updateUnit = (
    id: number,
    value: number
  ) => {

    const newData = data.map((item) =>
      item.id === id
        ? {
            ...item,
            unit: Number(value),
          }
        : item
    );

    setData(newData);
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 mt-8">

      <h2 className="text-2xl font-bold mb-6">
        Rekap STCK
      </h2>

      <table className="w-full">

        <thead>
          <tr className="border-b">
            <th className="text-left pb-3">
              Golongan
            </th>

            <th className="text-center pb-3">
              Unit
            </th>

            <th className="text-right pb-3">
              Tarif
            </th>

            <th className="text-right pb-3">
              Total
            </th>
          </tr>
        </thead>

        <tbody>

          {data.map((item) => {

            const tarifItem =
              tarif[item.golongan as keyof typeof tarif];

            const totalItem =
              item.unit * tarifItem;

            return (
              <tr
                key={item.id}
                className="border-b"
              >

                <td className="py-3">
                  {item.golongan}
                </td>

                <td className="text-center py-3">

                  <input
                    type="number"
                    min={0}
                    value={item.unit}
                    onChange={(e) =>
                      updateUnit(
                        item.id,
                        Number(e.target.value)
                      )
                    }
                    className="border rounded w-24 text-center p-1"
                  />

                </td>

                <td className="text-right">
                  Rp{" "}
                  {tarifItem.toLocaleString("id-ID")}
                </td>

                <td className="text-right font-semibold">
                  Rp{" "}
                  {totalItem.toLocaleString("id-ID")}
                </td>

              </tr>
            );

          })}

        </tbody>

      </table>

      {/* Ringkasan */}

      <div className="mt-8 border-t pt-5 flex justify-between">

        <div>

          <p className="text-gray-500">
            Total Unit
          </p>

          <p className="text-2xl font-bold">
            {totalUnit}
          </p>

        </div>

        <div className="text-right">

          <p className="text-gray-500">
            Total SWDKLLJ
          </p>

          <p className="text-2xl font-bold text-blue-600">
            Rp {totalSWDKLLJ.toLocaleString("id-ID")}
          </p>

        </div>

      </div>

      {/* Tombol Export */}

      <div className="mt-6 flex justify-end">

        <button
          onClick={() => exportExcel(data)}
          className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-3 rounded-lg shadow transition"
        >
          📄 Export Excel
        </button>

      </div>

    </div>
  );
}

export default StckTable;