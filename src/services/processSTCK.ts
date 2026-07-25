import type { ParserResult } from "../types/parser";
import { tarif } from "../data/tarif";
import { bacaGambar } from "./ocrService";
import { parseJenisKendaraan } from "./parser";

export type ProcessSTCKResult = ParserResult & {
  fileName: string;
  imageUrl: string;
  rawOCR: string;
  totalUnit: number;
  totalSWDKLLJ: number;
  duration: number;
};

export async function processSTCK(
  file: File,
  processedNumbers: Iterable<number> = [],
): Promise<ProcessSTCKResult> {
  const start = performance.now();
  const imageUrl = URL.createObjectURL(file);

  // Parser V3 needs the complete page so the sequence number remains
  // available as the record boundary and duplicate key.
  const rawOCR = await bacaGambar(file);
  const parsed = parseJenisKendaraan(
    rawOCR,
    processedNumbers,
  );

  const totalSWDKLLJ =
    parsed.C1 * tarif.C1 +
    parsed.DP * tarif.DP +
    parsed.F * tarif.F +
    parsed.EP * tarif.EP;

  return {
    ...parsed,
    fileName: file.name,
    imageUrl,
    rawOCR,
    totalUnit: parsed.total,
    totalSWDKLLJ,
    duration: performance.now() - start,
  };
}
