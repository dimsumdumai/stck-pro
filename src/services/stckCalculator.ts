import { tarif } from "../data/tarif";

export type Kendaraan = {
  id: number;
  golongan: keyof typeof tarif;
  unit: number;
};

export type HasilSTCK = {
  id: number;
  golongan: keyof typeof tarif;
  unit: number;
  tarif: number;
  total: number;
};

export function hitungSTCK(data: Kendaraan[]) {
  const detail: HasilSTCK[] = data.map((item) => {
    const tarifPerUnit = tarif[item.golongan];

    return {
      ...item,
      tarif: tarifPerUnit,
      total: item.unit * tarifPerUnit,
    };
  });

  const totalUnit = detail.reduce(
    (sum, item) => sum + item.unit,
    0
  );

  const totalSWDKLLJ = detail.reduce(
    (sum, item) => sum + item.total,
    0
  );

  return {
    detail,
    totalUnit,
    totalSWDKLLJ,
  };
}