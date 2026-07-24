export interface OCRResult {
  fileName: string;
  imageUrl: string;

  C1: number;
  DP: number;
  F: number;
  EP: number;

  confidence: number;
}