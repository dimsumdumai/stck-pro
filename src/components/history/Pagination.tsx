type Props = {
  page: number;
  totalPage: number;
  onChange: (page: number) => void;
};

function Pagination({
  page,
  totalPage,
  onChange,
}: Props) {
  if (totalPage <= 1) return null;

  return (
    <div className="flex justify-between items-center mt-6">

      <button
        disabled={page === 1}
        onClick={() => onChange(page - 1)}
        className="px-4 py-2 rounded-lg border disabled:opacity-40"
      >
        ← Sebelumnya
      </button>

      <div className="flex gap-2">

        {Array.from(
          { length: totalPage },
          (_, i) => i + 1
        ).map((number) => (
          <button
            key={number}
            onClick={() => onChange(number)}
            className={`w-10 h-10 rounded-lg ${
              number === page
                ? "bg-blue-600 text-white"
                : "border"
            }`}
          >
            {number}
          </button>
        ))}

      </div>

      <button
        disabled={page === totalPage}
        onClick={() => onChange(page + 1)}
        className="px-4 py-2 rounded-lg border disabled:opacity-40"
      >
        Berikutnya →
      </button>

    </div>
  );
}

export default Pagination;