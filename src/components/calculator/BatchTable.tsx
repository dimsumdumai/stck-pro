import { useBatchStore } from "../../store/batchStore";

function BatchTable() {
  const { results } = useBatchStore();

  if (results.length === 0) return null;

  const totalFile = results.length;

  const totalUnit = results.reduce(
    (sum, item) => sum + item.totalUnit,
    0
  );

  const totalSWDKLLJ = results.reduce(
    (sum, item) => sum + item.totalSWDKLLJ,
    0
  );

  const totalDuplicate = results.reduce(
    (sum, item) =>
      sum + item.duplicateRecords.length,
    0
  );

  return (
    <div className="rounded-lg border p-6 space-y-4">

      <h2 className="text-lg font-semibold">
        Hasil Batch OCR
      </h2>

      {totalDuplicate > 0 && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 font-medium text-amber-900"
        >
          ⚠ {totalDuplicate} kendaraan merupakan duplicate dari
          session yang sedang aktif.
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full border">

          <thead className="bg-gray-100">
            <tr>
              <th className="border p-2">File</th>
              <th className="border p-2">C1</th>
              <th className="border p-2">DP</th>
              <th className="border p-2">F</th>
              <th className="border p-2">EP</th>
              <th className="border p-2">Total</th>
              <th className="border p-2">SWDKLLJ</th>
            </tr>
          </thead>

          <tbody>

            {results.map((item) => (

              <tr key={item.fileName}>

                <td className="border p-2">
                  {item.fileName}
                </td>

                <td className="border p-2 text-center">
                  {item.C1}
                </td>

                <td className="border p-2 text-center">
                  {item.DP}
                </td>

                <td className="border p-2 text-center">
                  {item.F}
                </td>

                <td className="border p-2 text-center">
                  {item.EP}
                </td>

                <td className="border p-2 text-center">
                  {item.totalUnit}
                </td>

                <td className="border p-2 text-right">
                  Rp{" "}
                  {item.totalSWDKLLJ.toLocaleString("id-ID")}
                </td>

              </tr>

            ))}

          </tbody>

          <tfoot className="bg-gray-100 font-semibold">

            <tr>

              <td className="border p-2">
                Total ({totalFile} File)
              </td>

              <td className="border p-2"></td>
              <td className="border p-2"></td>
              <td className="border p-2"></td>
              <td className="border p-2"></td>

              <td className="border p-2 text-center">
                {totalUnit}
              </td>

              <td className="border p-2 text-right">
                Rp{" "}
                {totalSWDKLLJ.toLocaleString("id-ID")}
              </td>

            </tr>

          </tfoot>

        </table>
      </div>

    </div>
  );
}

export default BatchTable;
