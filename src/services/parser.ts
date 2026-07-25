import type {
  ParserResult,
  STCKCategory,
  STCKCounter,
  STCKParserWarning,
  STCKRecord,
  VehicleDetection,
} from "../types/parser";
import { vehicleDictionary } from "./vehicleDictionary";

type OCRAlias = {
  wrong: string;
  correct: string;
};

const OCR_ALIASES: OCRAlias[] = [
  { wrong: "MOBILPENUMPANG", correct: "MOBIL PENUMPANG" },
  { wrong: "MOBILBARANG", correct: "MOBIL BARANG" },
  { wrong: "SEPEDAMOTOR", correct: "SEPEDA MOTOR" },
  { wrong: "PICKUFP", correct: "PICK UP" },
  { wrong: "MINIBUSIS", correct: "MINIBUS" },
  { wrong: "MINIBUSI", correct: "MINIBUS" },
  { wrong: "MINIBUSS", correct: "MINIBUS" },
  { wrong: "MINIBIS", correct: "MINIBUS" },
  { wrong: "MINIBVS", correct: "MINIBUS" },
  { wrong: "MICRO BUS", correct: "MICROBUS" },
  { wrong: "MINI BUS", correct: "MINIBUS" },
  { wrong: "BLINDVAN", correct: "BLIND VAN" },
  { wrong: "PICKUF", correct: "PICK UP" },
  { wrong: "PICKLP", correct: "PICK UP" },
  { wrong: "PICKUP", correct: "PICK UP" },
].sort((a, b) => b.wrong.length - a.wrong.length);

const RECORD_NUMBER_PATTERN =
  /^\s*(\d+)(?=\s|[.|]|$)\s*(?:[.|]\s*)?/;

// A gap of up to three keeps the sequence usable when OCR misses one or two
// rows, while rejecting common numeric header/footer outliers.
const MAX_REASONABLE_SEQUENCE_GAP = 3;
const VEHICLE_PHRASE_SCORE = 1_000;

const VEHICLE_KEYWORDS = (
  Object.entries(vehicleDictionary) as [
    STCKCategory,
    readonly string[],
  ][]
)
  .flatMap(([category, keywords]) =>
    keywords.map((keyword) => ({
      category,
      keyword,
    })),
  )
  .sort((a, b) => b.keyword.length - a.keyword.length);

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function phrasePattern(phrase: string): RegExp {
  const words = phrase
    .split(/\s+/)
    .map(escapeRegExp)
    .join("\\s+");

  return new RegExp(`(?<!\\S)${words}(?=\\s|$)`, "g");
}

function collapseToSingleLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Normalizes OCR characters while retaining line boundaries for record
 * construction. Digits are intentionally preserved because they are the
 * primary key of an STCK row.
 */
export function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) =>
      line
        .toUpperCase()
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .join("\n")
    .trim();
}

/**
 * Applies deterministic OCR aliases. This deliberately avoids fuzzy matching:
 * every correction is reviewable and maps to one known canonical phrase.
 */
export function correctOCR(text: string): string {
  let result = normalize(text);

  for (const alias of OCR_ALIASES) {
    result = result.replace(
      phrasePattern(alias.wrong),
      alias.correct,
    );
  }

  return result
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .join("\n")
    .trim();
}

export function extractRecordNumber(
  line: string,
): number | undefined {
  const match = line.match(RECORD_NUMBER_PATTERN);

  if (!match) return undefined;

  const nomor = Number(match[1]);

  return Number.isSafeInteger(nomor) && nomor > 0
    ? nomor
    : undefined;
}

function stripRecordNumber(line: string): string {
  return line.replace(RECORD_NUMBER_PATTERN, "");
}

function getRecordContent(rawLines: string[]): string {
  if (rawLines.length === 0) return "";

  return [
    stripRecordNumber(rawLines[0]),
    ...rawLines.slice(1),
  ].join("\n");
}

function createRecord(
  nomor: number,
  rawLines: string[],
): STCKRecord {
  const rawText = rawLines.join("\n").trim();
  const normalizedText = collapseToSingleLine(
    correctOCR(getRecordContent(rawLines)),
  );

  return {
    nomor,
    rawLines: [...rawLines],
    rawText,
    normalizedText,
    confidence: 0,
    status: "unknown",
  };
}

type RecordCandidate = {
  nomor: number;
  rawLines: string[];
};

type RecordBuildResult = {
  records: STCKRecord[];
  warnings: STCKParserWarning[];
};

function collectRecordCandidates(text: string): RecordCandidate[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const candidates: RecordCandidate[] = [];
  let current: RecordCandidate | undefined;

  const flushCurrent = () => {
    if (current) {
      candidates.push(current);
    }
  };

  for (const line of lines) {
    const nomor = extractRecordNumber(line);

    if (nomor !== undefined) {
      flushCurrent();
      current = {
        nomor,
        rawLines: [line],
      };
      continue;
    }

    if (current && line.trim()) {
      current.rawLines.push(line);
    }
  }

  flushCurrent();

  return candidates;
}

function isReasonableSequenceStep(
  previous: number,
  current: number,
): boolean {
  const gap = current - previous;

  return (
    gap === 0 ||
    (gap > 0 && gap <= MAX_REASONABLE_SEQUENCE_GAP)
  );
}

function scoreRecordCandidate(candidate: RecordCandidate): number {
  const content = getRecordContent(candidate.rawLines);
  const normalizedContent = collapseToSingleLine(normalize(content));

  // A number without record content is header/footer noise, not a record.
  if (!normalizedContent) return 0;

  const tokenCount = normalizedContent.split(" ").length;
  const columnSignals =
    content.match(/[[\]|]/g)?.length ?? 0;
  const vehicleScore = detectVehicle(content)
    ? VEHICLE_PHRASE_SCORE
    : 0;

  return (
    vehicleScore +
    Math.min(normalizedContent.length, 200) +
    Math.min(tokenCount, 20) * 5 +
    Math.min(columnSignals, 10) * 10
  );
}

/**
 * Selects a plausible STCK sequence only after each candidate is scored from
 * its record content. Vehicle phrases are stronger than standalone numeric
 * header/footer lines, regardless of the first record number.
 */
function selectPlausibleSequence(
  candidates: RecordCandidate[],
): RecordCandidate[] {
  const scoredCandidates = candidates
    .map((candidate) => ({
      candidate,
      score: scoreRecordCandidate(candidate),
    }))
    .filter((item) => item.score > 0);

  if (scoredCandidates.length <= 1) {
    return scoredCandidates.map((item) => item.candidate);
  }

  const meaningfulCandidates = scoredCandidates.map(
    (item) => item.candidate,
  );
  const candidateScores = scoredCandidates.map(
    (item) => item.score,
  );

  let currentStart = 0;
  let currentScore = candidateScores[0];
  let bestStart = 0;
  let bestEnd = 1;
  let bestScore = currentScore;

  const considerCurrentSequence = (end: number) => {
    const currentLength = end - currentStart;
    const bestLength = bestEnd - bestStart;
    const isStronger = currentScore > bestScore;
    const isLonger =
      currentScore === bestScore &&
      currentLength > bestLength;

    if (isStronger || isLonger) {
      bestStart = currentStart;
      bestEnd = end;
      bestScore = currentScore;
    }
  };

  for (
    let index = 1;
    index < meaningfulCandidates.length;
    index += 1
  ) {
    if (
      !isReasonableSequenceStep(
        meaningfulCandidates[index - 1].nomor,
        meaningfulCandidates[index].nomor,
      )
    ) {
      considerCurrentSequence(index);
      currentStart = index;
      currentScore = candidateScores[index];
      continue;
    }

    currentScore += candidateScores[index];
  }

  considerCurrentSequence(meaningfulCandidates.length);

  return meaningfulCandidates.slice(bestStart, bestEnd);
}

function buildRecordsWithWarnings(text: string): RecordBuildResult {
  const candidates = collectRecordCandidates(text);
  const selected = selectPlausibleSequence(candidates);
  const selectedNumbers = new Set(
    selected.map((candidate) => candidate.nomor),
  );
  const candidatesByNumber = new Map<number, RecordCandidate[]>();

  for (const candidate of candidates) {
    if (!selectedNumbers.has(candidate.nomor)) continue;

    const matchingCandidates =
      candidatesByNumber.get(candidate.nomor) ?? [];
    matchingCandidates.push(candidate);
    candidatesByNumber.set(candidate.nomor, matchingCandidates);
  }

  const warnings: STCKParserWarning[] = [];
  const records: STCKRecord[] = [];
  const addedNumbers = new Set<number>();

  for (const candidate of selected) {
    if (addedNumbers.has(candidate.nomor)) continue;

    addedNumbers.add(candidate.nomor);

    const matchingCandidates =
      candidatesByNumber.get(candidate.nomor) ?? [candidate];

    if (matchingCandidates.length > 1) {
      warnings.push({
        code: "DUPLICATE_RECORD_NUMBER",
        nomor: candidate.nomor,
        occurrences: matchingCandidates.length,
        message:
          `Nomor ${candidate.nomor} muncul ` +
          `${matchingCandidates.length} kali dalam satu OCR.`,
      });
    }

    records.push(
      createRecord(
        candidate.nomor,
        matchingCandidates.flatMap(
          (matchingCandidate) => matchingCandidate.rawLines,
        ),
      ),
    );
  }

  return {
    records,
    warnings,
  };
}

/**
 * Builds records from sequence numbers rather than OCR line breaks. Lines
 * before the first sequence number are treated as page/header noise.
 */
export function buildRecords(text: string): STCKRecord[] {
  return buildRecordsWithWarnings(text).records;
}

function findVehiclePhrase(
  text: string,
): Omit<VehicleDetection, "confidence"> | undefined {
  const singleLine = collapseToSingleLine(text);

  for (const item of VEHICLE_KEYWORDS) {
    if (phrasePattern(item.keyword).test(singleLine)) {
      return {
        category: item.category,
        matchedKeyword: item.keyword,
      };
    }
  }

  return undefined;
}

/**
 * Exact normalized phrases score 100. A match available only after a declared
 * OCR alias correction scores 95. Unknown text scores 0 at record level.
 */
export function detectVehicle(
  text: string,
): VehicleDetection | undefined {
  const normalizedText = collapseToSingleLine(normalize(text));
  const exactMatch = findVehiclePhrase(normalizedText);

  if (exactMatch) {
    return {
      ...exactMatch,
      confidence: 100,
    };
  }

  const correctedText = collapseToSingleLine(
    correctOCR(normalizedText),
  );
  const correctedMatch = findVehiclePhrase(correctedText);

  if (!correctedMatch) return undefined;

  return {
    ...correctedMatch,
    confidence: 95,
  };
}

function createCounter(): STCKCounter {
  return {
    C1: 0,
    DP: 0,
    F: 0,
    EP: 0,
    total: 0,
  };
}

export function parseJenisKendaraan(
  text: string,
  processedNumbers: Iterable<number> = [],
): ParserResult {
  const processed = new Set(processedNumbers);
  const newlyProcessedNumbers: number[] = [];
  const counter = createCounter();
  const buildResult = buildRecordsWithWarnings(text);

  const records = buildResult.records.map((record): STCKRecord => {
    const detection = detectVehicle(
      getRecordContent(record.rawLines),
    );

    const detectedRecord: STCKRecord = detection
      ? {
          ...record,
          category: detection.category,
          matchedKeyword: detection.matchedKeyword,
          confidence: detection.confidence,
        }
      : record;

    if (processed.has(record.nomor)) {
      return {
        ...detectedRecord,
        status: "duplicate",
      };
    }

    if (!detection) {
      return detectedRecord;
    }

    processed.add(record.nomor);
    newlyProcessedNumbers.push(record.nomor);
    counter[detection.category] += 1;
    counter.total += 1;

    return {
      ...detectedRecord,
      status: "recognized",
    };
  });

  const recognizedRecords = records.filter(
    (record) => record.status === "recognized",
  );
  const duplicateRecords = records.filter(
    (record) => record.status === "duplicate",
  );
  const unknownRecords = records.filter(
    (record) => record.status === "unknown",
  );
  const confidence =
    records.length === 0
      ? 0
      : Math.round(
          records.reduce(
            (total, record) => total + record.confidence,
            0,
          ) / records.length,
        );

  return {
    ...counter,
    rawText: text,
    normalizedText: correctOCR(text),
    records,
    recognizedRecords,
    duplicateRecords,
    unknownRecords,
    newlyProcessedNumbers,
    processedNumbers: [...processed].sort((a, b) => a - b),
    warnings: buildResult.warnings,
    confidence,
  };
}

export type {
  ParserResult,
  STCKCategory,
  STCKCounter,
  STCKParserWarning,
  STCKRecord,
  VehicleDetection,
};
