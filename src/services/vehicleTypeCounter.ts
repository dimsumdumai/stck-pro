import type { STCKCategory } from "../types/parser";
import type {
  VehicleTypeCounterResult,
  VehicleTypeRecognizedLine,
} from "../types/vehicleTypeCounter";

type VehicleKeyword = {
  category: STCKCategory;
  keyword: string;
};

type ExplicitAlias = {
  wrong: string;
  correct: string;
};

const EXPLICIT_ALIASES: ExplicitAlias[] = [
  {
    wrong: "IMOBILPENUMPANG",
    correct: "MOBIL PENUMPANG",
  },
  {
    wrong: "IMOBILBARANG",
    correct: "MOBIL BARANG",
  },
  {
    wrong: "WOBIL BARANG",
    correct: "MOBIL BARANG",
  },
  {
    wrong: "MOBILPENUMPANG",
    correct: "MOBIL PENUMPANG",
  },
  {
    wrong: "MOBILBARANG",
    correct: "MOBIL BARANG",
  },
  {
    wrong: "PENDMPANG",
    correct: "PENUMPANG",
  },
  {
    wrong: "TRUCKBOX",
    correct: "TRUCK BOX",
  },
  {
    wrong: "TRUKBOX",
    correct: "TRUK BOX",
  },
  {
    wrong: "PICKUP",
    correct: "PICK UP",
  },
].sort((a, b) => b.wrong.length - a.wrong.length);

const VEHICLE_KEYWORDS = ([
  {
    category: "C1",
    keyword: "SEPEDA MOTOR",
  },
  {
    category: "C1",
    keyword: "MOTOR",
  },
  {
    category: "DP",
    keyword: "MOBIL PENUMPANG",
  },
  {
    category: "DP",
    keyword: "MINIBUS",
  },
  {
    category: "DP",
    keyword: "MINI BUS",
  },
  {
    category: "DP",
    keyword: "JEEP",
  },
  {
    category: "DP",
    keyword: "SEDAN",
  },
  {
    category: "F",
    keyword: "PICK UP DOUBLE CABIN",
  },
  {
    category: "F",
    keyword: "DOUBLE CABIN",
  },
  {
    category: "F",
    keyword: "MOBIL BARANG",
  },
  {
    category: "F",
    keyword: "BLIND VAN",
  },
  {
    category: "F",
    keyword: "TRUCK BOX",
  },
  {
    category: "F",
    keyword: "TRUK BOX",
  },
  {
    category: "F",
    keyword: "PICK UP",
  },
  {
    category: "F",
    keyword: "PICKUP",
  },
  {
    category: "F",
    keyword: "TRUCK",
  },
  {
    category: "F",
    keyword: "TRUK",
  },
  {
    category: "EP",
    keyword: "MOBIL BUS",
  },
  {
    category: "EP",
    keyword: "MICROBUS",
  },
  {
    category: "EP",
    keyword: "MICRO BUS",
  },
  {
    category: "EP",
    keyword: "BUS",
  },
] satisfies VehicleKeyword[]).sort(
  (a, b) => b.keyword.length - a.keyword.length,
);

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function phrasePattern(phrase: string): RegExp {
  const words = phrase
    .split(/\s+/)
    .map(escapeRegExp)
    .join("\\s+");

  return new RegExp(`(?<!\\S)${words}(?=\\s|$)`);
}

function replaceExplicitAlias(
  text: string,
  alias: ExplicitAlias,
): string {
  return text.replace(
    phrasePattern(alias.wrong),
    alias.correct,
  );
}

export function normalizeVehicleTypeLine(
  line: string,
): string {
  let normalized = line
    .normalize("NFKC")
    .toUpperCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  for (const alias of EXPLICIT_ALIASES) {
    normalized = replaceExplicitAlias(
      normalized,
      alias,
    );
  }

  return normalized.replace(/\s+/g, " ").trim();
}

export function detectVehicleTypeLine(
  normalizedLine: string,
): Pick<
  VehicleTypeRecognizedLine,
  "category" | "matchedKeyword"
> | null {
  for (const item of VEHICLE_KEYWORDS) {
    if (phrasePattern(item.keyword).test(normalizedLine)) {
      return {
        category: item.category,
        matchedKeyword: item.keyword,
      };
    }
  }

  return null;
}

export function countVehicleTypes(
  rawText: string,
): VehicleTypeCounterResult {
  const result: VehicleTypeCounterResult = {
    C1: 0,
    DP: 0,
    F: 0,
    EP: 0,
    total: 0,
    rawText,
    normalizedText: "",
    recognizedLines: [],
    unknownLines: [],
  };
  const normalizedLines: string[] = [];

  for (const rawLine of rawText
    .replace(/\r\n?/g, "\n")
    .split("\n")) {
    if (!rawLine.trim()) continue;

    const normalizedLine =
      normalizeVehicleTypeLine(rawLine);

    if (!normalizedLine) continue;

    normalizedLines.push(normalizedLine);
    const detection =
      detectVehicleTypeLine(normalizedLine);

    if (!detection) {
      result.unknownLines.push(rawLine);
      continue;
    }

    result[detection.category] += 1;
    result.total += 1;
    result.recognizedLines.push({
      rawLine,
      normalizedLine,
      category: detection.category,
      matchedKeyword: detection.matchedKeyword,
    });
  }

  result.normalizedText = normalizedLines.join("\n");

  return result;
}
