// Tests for the judged program text that main.ts writes to entry.txt.
// Run: node test.mjs   (from the repository root)
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

// Produce entry.txt exactly as the grader does, then run that text.
execFileSync(process.execPath, ["main.ts"], { stdio: "inherit" });
let entryText;
try {
  entryText = readFileSync("/output/entry.txt", "utf8");
} catch {
  entryText = readFileSync(join(process.cwd(), "output", "entry.txt"), "utf8");
}
assert.ok(entryText.length >= 1 && entryText.length <= 1000,
  `entry.txt must be 1..1000 chars, got ${entryText.length}`);
assert.ok(entryText.trim().length > 0, "entry.txt must not be only whitespace");
console.log(`entry.txt: ${entryText.length} chars (cap 1000)`);

const dir = mkdtempSync(join(tmpdir(), "json-cleanup-"));
const programPath = join(dir, "program.mjs");
writeFileSync(programPath, entryText, "utf8");

function runProgram(inputText) {
  const result = spawnSync(process.execPath, [programPath], {
    input: inputText,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  assert.equal(result.status, 0, `program exited ${result.status}: ${result.stderr}`);
  assert.equal(result.stderr, "", "program must not write to stderr");
  return result.stdout;
}

// Independent reference: first occurrence per id, ascending numeric id.
function reference(records) {
  const seen = new Set();
  const kept = [];
  for (const record of records) {
    if (!seen.has(record.id)) {
      seen.add(record.id);
      kept.push(record);
    }
  }
  kept.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return kept;
}

function check(name, records, rawInput) {
  const stdout = runProgram(rawInput ?? JSON.stringify(records));
  const actual = JSON.parse(stdout);
  // Compare after a JSON round-trip: -0 serializes as 0, by JSON rules.
  const expected = JSON.parse(JSON.stringify(reference(records)));
  assert.deepEqual(actual, expected, name);
  // Stdout must be exactly one JSON array, no extra noise.
  assert.equal(stdout.trim(), JSON.stringify(actual), `${name}: stdout discipline`);
  console.log(`ok - ${name}`);
}

const MAX = Number.MAX_SAFE_INTEGER; // 2^53 - 1

check("empty array", []);
check("single record", [{ id: 42, name: "only" }]);
check("all duplicates, first wins with its own data", [
  { id: 7, v: "first" }, { id: 7, v: "second" }, { id: 7, v: "third" },
]);
check("negatives sort numerically, not as strings", [
  { id: 10 }, { id: -2 }, { id: 2 }, { id: -10 }, { id: 0 }, { id: -1 },
]);
check("-0 and 0 are the same id (0 first)", [
  { id: 0, v: "zero" }, { id: -0, v: "negzero" }, { id: -1 }, { id: 1 },
]);
check("-0 and 0 are the same id (-0 first)", [
  { id: -0, v: "negzero" }, { id: 0, v: "zero" }, { id: 5 },
]);
check("large safe integers near 2^53", [
  { id: MAX }, { id: -MAX }, { id: MAX - 1 }, { id: 0 },
  { id: -MAX + 1 }, { id: MAX, v: "dup" },
]);
check("nested, unicode and extra fields preserved", [
  { id: 3, name: "龚淼明 🎉", tags: ["a", { deep: [1, null, true] }], meta: { x: 1.5 } },
  { id: 1, empty: {}, list: [], flag: false, nothing: null },
  { id: 3, name: "duplicate must vanish" },
  { id: 2, "weird key": "v", "": "empty key" },
]);
check("pretty-printed input with whitespace", [{ id: 2 }, { id: 1 }],
  '[\n  { "id": 2 },\n  { "id": 1 }\n]\n');

// Large random case with many duplicates, checked against the reference.
let seed = 123456789;
const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const big = [];
for (let i = 0; i < 200_000; i++) {
  const id = Math.floor(rand() * 20_000) - 10_000; // ~10 records per id
  big.push({ id, seq: i, payload: `record-${i}` });
}
const bigInput = JSON.stringify(big);
const start = performance.now();
const bigStdout = runProgram(bigInput);
const elapsedMs = performance.now() - start;
assert.deepEqual(JSON.parse(bigStdout), reference(big), "200k random records");
console.log(`ok - 200k random records (${(bigInput.length / 1e6).toFixed(1)} MB input)`);
console.log(`benchmark: 200k records end-to-end in ${elapsedMs.toFixed(0)} ms`);

console.log("all tests passed");
