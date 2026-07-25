# STCK PRO Parser V4 Architecture

## Overview

Parser V4 segments full-image OCR text into numbered STCK records, classifies
vehicle phrases per complete record, discards segments without a vehicle
keyword as noise, and prevents duplicate counting within a batch session.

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
6. Numeric segments without a vehicle phrase are discarded as OCR noise.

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
  -> collect content until the next numbered candidate
  -> merge repeated numbers within the same OCR
  -> normalize record text
  -> apply declared OCR aliases
  -> detect the longest vehicle phrase per record
  -> discard records without a vehicle phrase
  -> filter session duplicates
  -> count new recognized records
  -> return recognized, duplicate, and warnings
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

### Segmentation rule

The parser starts a candidate when a line begins with:

- a positive integer, such as `120`
- an OCR delimiter followed by an integer, such as `[96`
- an integer followed by an OCR delimiter, such as `12 |`

Every following line belongs to that candidate until another numbered
candidate begins. Candidate numbers do not need to be ordered or close
together. Vehicle detection runs against the complete accumulated record.

Candidates without a vehicle phrase are discarded. This removes numeric
headers and footers such as a standalone `5`, while allowing records `96`,
`98`, `93`, and `120` to remain separate records.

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

Segments without a vehicle phrase are not returned and are never added to
`processedNumbers`. The existing review and Save workflow remains unchanged.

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
- Record numbers do not need to be consecutive or increasing.
- A segment without a vehicle phrase is discarded as noise.
- One number can be counted at most once in an OCR and batch session.
- Overlapping screenshots reuse the same session duplicate state.
- Full-image OCR is required to retain the sequence-number column.
- Longest phrase matching runs before shorter phrase matching.
- `MOBIL BARANG` is always category F.
- `MOBIL PENUMPANG` is always category DP.
- `MOBIL BUS`, `MICROBUS`, and `BUS` are category EP.
- `SEPEDA MOTOR` is category C1.
- Duplicate records never increment automatic counters.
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
