// Entry point for the make.fun bounty: writes the judged program's
// source code to /output/entry.txt (the text the judge compares).
// The program itself is a Node.js 22, standard-library-only JSON
// cleanup tool: first record per id wins, ascending numeric id sort,
// every field preserved.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const program = `// JSON cleanup: keep the first record per id, sort by numeric id.
import { readFileSync } from "node:fs";

// Read all of stdin (fd 0): one valid JSON array of records.
const records = JSON.parse(readFileSync(0, "utf8"));

// One Map pass: O(1) lookup per record, linear, never quadratic.
// Only unseen ids are stored: first record wins, later duplicates
// drop whatever their fields. Map keys merge -0 and 0 into one id.
const firstById = new Map();
for (const record of records) {
  if (!firstById.has(record.id)) firstById.set(record.id, record);
}

// Numeric sort, not string order (-10 < -2 < 0 < 2 < 10), so
// large safe integers are exact; < / > cannot overflow near
// +/-2^53. Records untouched: every field preserved.
const cleaned = [...firstById.values()].sort((a, b) =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0
);

// Stdout: exactly the resulting JSON array, nothing else.
process.stdout.write(JSON.stringify(cleaned));
`;

try {
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.txt", program, "utf8");
} catch {
  // Local run outside the grader sandbox: fall back to ./output/.
  const localDir = join(process.cwd(), "output");
  mkdirSync(localDir, { recursive: true });
  writeFileSync(join(localDir, "entry.txt"), program, "utf8");
}
