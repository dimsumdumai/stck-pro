import {
  cropNoDanJenisKendaraan,
} from "./imageProcessor";

import { bacaGambar } from "./ocrService";
import { parseJenisKendaraan } from "./parser";
import { tarif } from "../data/tarif";

export interface ProcessSTCKResult {
  fileName: string;

  imageUrl: string;

  cropUrl: string;

  confidence: number;

  rawOCR: string;

  C1: number;
  DP: number;
  F: number;
  EP: number;

  totalUnit: number;

  totalSWDKLLJ: number;

  duration: number;
}

export async function processSTCK(
  file: File
): Promise<ProcessSTCKResult> {

  const start = performance.now();

  // Preview original
  const imageUrl = URL.createObjectURL(file);

  // Crop No + Jenis Kendaraan
  const croppedBlob =
    await cropNoDanJenisKendaraan(file);

  const cropUrl =
    URL.createObjectURL(croppedBlob);

  // OCR
  const rawOCR =
    await bacaGambar(croppedBlob);

  console.log("=================================");
  console.log("RAW OCR TABLE");
  console.log("=================================");
  console.log(rawOCR);

  // Parser
  const parsed =
    parseJenisKendaraan(rawOCR);

  // Hitung total unit
  const totalUnit =
      parsed.C1
    + parsed.DP
    + parsed.F
    + parsed.EP;

  // Hitung SWDKLLJ
  const totalSWDKLLJ =
      parsed.C1 * tarif.C1
    + parsed.DP * tarif.DP
    + parsed.F * tarif.F
    + parsed.EP * tarif.EP;

  const duration =
    performance.now() - start;

  return {

    fileName: file.name,

    imageUrl,

    cropUrl,

    confidence: parsed.confidence,

    rawOCR,

    C1: parsed.C1,

    DP: parsed.DP,

    F: parsed.F,

    EP: parsed.EP,

    totalUnit,

    totalSWDKLLJ,

    duration,

  };

}