import { vehicleDictionary } from "./vehicleDictionary";

export type RecognizedLine = {
  original: string;
  normalized: string;
  category: "C1" | "DP" | "F" | "EP";
};

export type ParserResult = {
  C1: number;
  DP: number;
  F: number;
  EP: number;

  recognizedLines: RecognizedLine[];

  unknownLines: string[];

  confidence: number;
};

/* ===========================
 * NORMALIZE
 * =========================== */

function normalize(text: string): string {
  return text
    .toUpperCase()
    .replace(/[|:;.,'"`()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/* ===========================
 * KOREKSI OCR
 * =========================== */

const OCR_ALIAS: Record<string, string> = {
  // MINIBUS
  MINIBIS: "MINIBUS",
  MINIBVS: "MINIBUS",
  MINIBUSI: "MINIBUS",
  MINIBUSIS: "MINIBUS",
  MINIBUSS: "MINIBUS",

  // PICK UP
  PICKUF: "PICK UP",
  PICKLP: "PICK UP",
  PICKUFP: "PICK UP",
  PICKUP: "PICK UP",
  "PICK-UP": "PICK UP",

  // BLIND VAN
  BLINDVAN: "BLIND VAN",
};

function correctOCR(text: string): string {
  let result = normalize(text);

  for (const [wrong, correct] of Object.entries(OCR_ALIAS)) {
    result = result.replaceAll(wrong, correct);
  }

  return result;
}

/* ===========================
 * LEVENSHTEIN
 * =========================== */

function levenshtein(a: string, b: string): number {
  const matrix = Array.from(
    { length: b.length + 1 },
    () => Array(a.length + 1).fill(0)
  );

  for (let i = 0; i <= b.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b[i - 1] === a[j - 1]) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

/* ===========================
 * MATCH KEYWORD
 * =========================== */

function matchKeyword(line: string, keywords: string[]): boolean {
  const text = correctOCR(line);

  for (const keyword of keywords) {
    const key = normalize(keyword);

    // cocok persis
    if (text.includes(key)) {
      return true;
    }

    // fuzzy matching
    const distance = levenshtein(
      text.replace(/\s/g, ""),
      key.replace(/\s/g, "")
    );

    if (distance <= 2) {
      return true;
    }
  }

  return false;
}

/* ===========================
 * PARSER
 * =========================== */

export function parseJenisKendaraan(
  text: string
): ParserResult {

  const result: ParserResult = {
    C1: 0,
    DP: 0,
    F: 0,
    EP: 0,

    recognizedLines: [],

    unknownLines: [],

    confidence: 100,
  };

  const lines = text
    .split("\n")
    .map((line) => ({
      original: line,
      normalized: correctOCR(line),
    }))
    .filter((line) => line.normalized.length > 0);

  console.log("===== HASIL NORMALIZE =====");

  for (const line of lines) {
    console.log(line.normalized);

    if (
      matchKeyword(
        line.normalized,
        vehicleDictionary.C1
      )
    ) {
      result.C1++;

      result.recognizedLines.push({
        original: line.original,
        normalized: line.normalized,
        category: "C1",
      });

      continue;
    }

    if (
      matchKeyword(
        line.normalized,
        vehicleDictionary.DP
      )
    ) {
      result.DP++;

      result.recognizedLines.push({
        original: line.original,
        normalized: line.normalized,
        category: "DP",
      });

      continue;
    }

    if (
      matchKeyword(
        line.normalized,
        vehicleDictionary.F
      )
    ) {
      result.F++;

      result.recognizedLines.push({
        original: line.original,
        normalized: line.normalized,
        category: "F",
      });

      continue;
    }

    if (
      matchKeyword(
        line.normalized,
        vehicleDictionary.EP
      )
    ) {
      result.EP++;

      result.recognizedLines.push({
        original: line.original,
        normalized: line.normalized,
        category: "EP",
      });

      continue;
    }

    result.unknownLines.push(line.original);

    console.warn(
      "❌ Tidak dikenali:",
      line.original
    );
  }

  const totalLine =
    result.recognizedLines.length +
    result.unknownLines.length;

  if (totalLine > 0) {
    result.confidence = Math.round(
      (result.recognizedLines.length /
        totalLine) *
        100
    );
  }

  console.table({
    C1: result.C1,
    DP: result.DP,
    F: result.F,
    EP: result.EP,
    confidence: result.confidence,
  });

  return result;
}