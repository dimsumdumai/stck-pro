# STCK PRO Parser V3 Architecture

## Overview

Parser V3 converts full-image OCR text into numbered STCK records, classifies
recognized vehicle phrases, prevents duplicate counting within a batch
session, and preserves unknown records for operator review.

The parser is deterministic. It relies on normalization, declared OCR aliases,
record-number boundaries, and exact phrase matching. It does not use fuzzy or
Levenshtein matching as its primary detection mechanism.

## OCR Flow

### Single image

1. `ImageUploader` sends the original `File` to `bacaGambar`.
2. Tesseract reads the full image so the sequence-number column remains
   available.
3. `parseJenisKendaraan` receives the raw OCR text and the current session's
   `processedNumbers`.
4. Recognized numbers are added to the session immediately.
5. The complete parser result and raw text are sent to `OCRReview`.
6. Unknown numbers remain unprocessed until the operator presses **Save**.

### Batch upload

1. Selecting a new group of files calls `startBatchSession`.
2. The new session starts with an empty `processedNumbers` array.
3. Files in that selection are processed sequentially by `processSTCK`.
4. Every file reads the latest `processedNumbers`, so overlaps between files
   are detected.
5. Starting another batch clears the duplicate state from the previous batch.

No crop operation is required or performed before OCR.

## Parser Pipeline

```text
Full-image OCR
  -> preserve raw lines
  -> extract numbered record candidates
  -> select a plausible STCK number sequence
  -> merge repeated numbers within the same OCR
  -> normalize record text
  -> apply declared OCR aliases
  -> detect the longest vehicle phrase
  -> filter session duplicates
  -> count new recognized records
  -> return recognized, duplicate, unknown, and warnings
  -> operator review
```

Raw OCR is retained independently of normalized text so results can be audited
and corrected.

## Record Builder

A record boundary is created by a positive safe integer at the beginning of an
OCR line. Supported examples include:

- `12`
- `12.`
- `12 |`
- `12 PEMILIK SEPEDA MOTOR`

Line breaks after the number are content, not new vehicle boundaries. All
content is accumulated until another valid number candidate is found.

### Reasonable sequence rule

Numeric headers and footers are filtered by scoring record content before
selecting a plausible STCK sequence:

- A number without record content is ignored.
- A detected vehicle phrase is the strongest candidate signal.
- Content length, token count, and OCR column delimiters are supporting signals.
- The next number may repeat the current number.
- The next number may increase by at most three.
- A gap of three tolerates up to two missed OCR row numbers.
- Decreasing numbers or larger jumps start a separate candidate sequence.
- The strongest sequence is built as STCK records; sequence length breaks equal
  scores.

This keeps common year, page-number, and numeric footer outliers outside the
record list while allowing a screenshot to begin at any valid record number.

### Repeated number in one OCR

One number produces only one `STCKRecord`. If the same number appears more than
once:

- Its OCR lines are combined into the same record.
- The record is classified and counted at most once.
- The parser returns a `DUPLICATE_RECORD_NUMBER` warning with the number and
  occurrence count.

## Duplicate Engine

`nomor` is the STCK primary key. Duplicate state has two scopes.

### Current OCR

Repeated numbers are consolidated by the record builder before classification,
so a single OCR result cannot count the same number twice.

### Batch session

The Zustand OCR store keeps `processedNumbers` as `number[]`. The parser
converts it to a `Set<number>` while processing for constant-time membership
checks.

- A recognized number is added to `processedNumbers`.
- A number already in the session is returned with status `duplicate`.
- Duplicate records never change counters.
- A new batch session resets `processedNumbers`.
- The array representation remains serializable if persistence is added later.

Unknown records are not added during parsing. Pressing **Save** in
`OCRReview` completes the review and marks all non-duplicate records, including
reviewed unknown records, as processed for the current session.

## Vehicle Detection

Vehicle keywords are sorted from longest to shortest before matching. Matching
uses complete normalized phrases, which prevents `BUS` from matching inside
`MINIBUS`.

| Category | Canonical phrases |
| --- | --- |
| C1 | `SEPEDA MOTOR`, `MOTOR` |
| DP | `MOBIL PENUMPANG`, `MINIBUS`, `MINI BUS`, `JEEP`, `SEDAN` |
| F | `MOBIL BARANG`, `PICK UP`, `PICKUP`, `DOUBLE CABIN`, `PICK UP DOUBLE CABIN`, `BLIND VAN`, `TRUCK`, `TRUK` |
| EP | `MICROBUS`, `MICRO BUS`, `MOBIL BUS`, `BUS` |

Exact canonical phrases have confidence `100`. Matches that require a declared
OCR alias correction have confidence `95`. Unknown records have confidence
`0`.

## Business Rules

- One vehicle is represented by one numbered STCK record.
- OCR line breaks are never treated as vehicle boundaries.
- The record number is the primary key.
- One number can be counted at most once in an OCR and batch session.
- Overlapping screenshots reuse the same session duplicate state.
- Full-image OCR is required to retain the sequence-number column.
- Longest phrase matching runs before shorter phrase matching.
- `MOBIL BARANG` is always category F.
- `MOBIL PENUMPANG` is always category DP.
- `MOBIL BUS`, `MICROBUS`, and `BUS` are category EP.
- `SEPEDA MOTOR` is category C1.
- Unknown and duplicate records never increment automatic counters.
- Counters include only new records with status `recognized`.
- Raw OCR and raw record lines are preserved for review.

## Main Responsibilities

| File | Responsibility |
| --- | --- |
| `src/services/ocrService.ts` | Full-image OCR |
| `src/services/parser.ts` | Normalization, record building, detection, duplicate filtering, and counters |
| `src/services/processSTCK.ts` | Batch OCR/parser/tariff orchestration |
| `src/store/ocrStore.ts` | Batch-session duplicate state and review completion |
| `src/pages/OCRReview.tsx` | Record review, parser warnings, and Save transition |
| `src/services/parser.test.ts` | Parser unit coverage |
| `src/services/parser.integration.test.ts` | Session and review integration coverage |
