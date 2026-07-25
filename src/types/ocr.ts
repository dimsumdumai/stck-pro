import type { ParserResult } from "./parser";

export type OCRResult = ParserResult & {
  fileName: string;
  imageUrl: string;
};
