export function paginate<T>(
  data: T[],
  page: number,
  pageSize: number
) {
  const start = (page - 1) * pageSize;

  return data.slice(
    start,
    start + pageSize
  );
}

export function totalPages(
  total: number,
  pageSize: number
) {
  return Math.ceil(total / pageSize);
}