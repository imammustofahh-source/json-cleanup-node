// JSON Cleanup Sprint — Node.js 22, standard library only.
//
// Contract: read a JSON array of objects from stdin, keep the FIRST record
// for each `id`, sort the survivors by ascending numeric id (negatives
// ordered numerically, not lexicographically), and write the resulting
// JSON array to stdout with every field of each surviving record preserved.
//
// Inputs are always valid, ids are safe integers, duplicates may carry
// different data, and the array may be empty.
//
// Complexity: one pass to deduplicate, one sort — O(n log n) time, O(n)
// extra space for the survivors. The whole input is read at once because
// JSON.parse needs the complete document anyway; streaming it in chunks
// would only add bookkeeping without saving memory.

import { readFileSync, writeFileSync } from "node:fs";

type RecordWithId = {
  id: number;
  [field: string]: unknown;
};

// Trimming first also strips a leading byte-order mark, which JSON.parse
// would otherwise reject, and makes a whitespace-only stdin mean "no
// records" instead of a parse error.
const source = readFileSync(0, "utf8").trim();
const records: RecordWithId[] = source === "" ? [] : JSON.parse(source);

// First record per id wins: a Map keyed by the numeric id, and an existing
// entry is never overwritten, so later duplicates (whatever data they carry)
// are dropped. Map keys compare numbers by value, so -0 and 0 are the same
// id, exactly as numeric equality requires.
const firstById = new Map<number, RecordWithId>();
for (const record of records) {
  if (!firstById.has(record.id)) {
    firstById.set(record.id, record);
  }
}

// Ascending numeric order. A three-way comparison is used instead of
// `a.id - b.id` so the sign is exact for every pair of safe integers,
// including extremes near Number.MAX_SAFE_INTEGER / MIN_SAFE_INTEGER.
const survivors = [...firstById.values()].sort((a, b) =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
);

// Records are written back untouched, so every field (nested objects and
// arrays included) is preserved exactly as parsed.
writeFileSync(1, JSON.stringify(survivors) + "\n");
