# JSON Cleanup Sprint: One Program, Perfect Output

[![make.fun bounty](https://make.fun/badge/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88.svg)](https://make.fun/bounty/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88)
[![rank](https://make.fun/badge/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88/ming35753-g/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88/rank.svg)](https://make.fun/bounty/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88)
[![reward](https://make.fun/badge/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88/ming35753-g/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88/reward.svg)](https://make.fun/bounty/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88)

Entry for the [make.fun bounty](https://make.fun/bounty/u-kiencx-json-cleanup-sprint-one-program-perfect-7c6c2a88)
"JSON Cleanup Sprint: One Program, Perfect Output".

`main.ts` writes the judged program's source to `/output/entry.txt`.
That program is a Node.js 22, standard-library-only JSON cleanup tool:
it reads a JSON array of records from stdin, keeps the first record for
each `id` (later duplicates are dropped, whatever fields they carry),
sorts the survivors by ascending numeric `id` (negatives and large safe
integers ordered numerically, never as strings), and writes the
resulting JSON array to stdout with every field preserved.

Design points:

- One pass with a `Map` indexed by `id`: O(1) lookup per record, so
  deduplication is linear before the sort, never quadratic.
- `Map` keys treat `-0` and `0` as the same id.
- The comparator uses `<` / `>` rather than subtraction, so it cannot
  overflow near ±2^53.
- Records pass through untouched, so nested and extra fields survive
  byte-faithfully through the JSON round-trip.
- Stdout carries exactly the resulting JSON array, nothing else.

## Run

```sh
node main.ts        # writes /output/entry.txt (./output/entry.txt locally)
node test.mjs       # edge-case tests + 200k-record benchmark
```

The generated program itself runs as:

```sh
echo '[{"id":2},{"id":-1},{"id":2,"dup":true}]' | node program.mjs
# [{"id":-1},{"id":2}]
```

## License

MIT — see [LICENSE](LICENSE).
