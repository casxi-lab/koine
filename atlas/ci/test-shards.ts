// Which shard of `vitest run --shard=<i>/<n>` runs a test file: the two fixed rules the job `check` shards its
// unit tests by, the table rule and the hash rule (README, Unit test shards). Pure functions of the time table
// and the paths given, so the shards depend neither on the order of the input, the clock or the file system nor
// on vitest's own sharding; `test-sequencer.ts` applies them to the files vitest resolved.
import { createHash } from 'node:crypto';

/** One row of the time table: a test file (relative to `atlas/`, `/`-separated) and its time in milliseconds. */
export interface FileTime {
  file: string;
  ms: number;
}

/** The time table's file, relative to `atlas/`. */
export const TIME_TABLE = 'ci/test-shards.tsv';

const HEADER = 'file\tspan_ms';

/** Code point order of two strings (that of their UTF-8 bytes); JavaScript's `<` compares UTF-16 code units. */
export function byCodePoint(a: string, b: string): number {
  return Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function checkPath(file: string, where: string): void {
  const parts = file.split('/');
  if (file === '' || file.includes('\\') || parts.some((p) => p === '' || p === '.' || p === '..')) {
    throw new Error(`${where}: not a relative /-separated path: ${JSON.stringify(file)}`);
  }
}

function checkCount(count: number): void {
  if (!Number.isSafeInteger(count) || count < 1) throw new Error(`shard count ${count} is not a positive integer`);
}

/**
 * Reads the time table: the header `file<TAB>span_ms`, then one row per file, its path relative to `atlas/` and
 * a non-negative integer; the last line ends with a newline. A malformed table, or one that lists a file twice,
 * throws, so a broken table fails the run instead of sharding by some other rule.
 */
export function parseTimeTable(text: string, name = TIME_TABLE): FileTime[] {
  if (!text.endsWith('\n')) throw new Error(`${name}: the last line does not end with a newline`);
  const lines = text.slice(0, -1).split('\n');
  if (lines[0] !== HEADER) throw new Error(`${name}:1: the header is not ${JSON.stringify(HEADER)}`);
  const seen = new Set<string>();
  return lines.slice(1).map((line, i) => {
    const where = `${name}:${i + 2}`;
    const cells = line.split('\t');
    if (cells.length !== 2) throw new Error(`${where}: ${cells.length} cells, not 2`);
    const [file, ms] = cells as [string, string];
    checkPath(file, where);
    if (!/^(0|[1-9][0-9]*)$/.test(ms) || !Number.isSafeInteger(Number(ms))) {
      throw new Error(`${where}: span_ms ${JSON.stringify(ms)} is not a non-negative integer`);
    }
    if (seen.has(file)) throw new Error(`${where}: ${file} is listed twice`);
    seen.add(file);
    return { file, ms: Number(ms) };
  });
}

/**
 * The table rule, for the files in the table: every row, longest first and equal times by the path's code point
 * order, goes into the shard whose total so far is the smallest (equal totals: the lowest shard number). The
 * whole table is placed whether or not its files still exist, so removing a file moves no other.
 */
export function placeTable(table: readonly FileTime[], count: number): Map<string, number> {
  checkCount(count);
  const totals = new Array<number>(count).fill(0);
  const placed = new Map<string, number>();
  const rows = [...table].sort((a, b) => b.ms - a.ms || byCodePoint(a.file, b.file));
  for (const { file, ms } of rows) {
    if (placed.has(file)) throw new Error(`the time table lists ${file} twice`);
    let best = 0;
    for (let s = 1; s < count; s++) if (totals[s] < totals[best]) best = s;
    totals[best] += ms;
    placed.set(file, best + 1);
  }
  return placed;
}

/**
 * The hash rule, for a file not in the table: the SHA-1 of its path's UTF-8 bytes, the first 8 hexadecimal digits
 * read as an unsigned integer, modulo the shard count, plus 1. It depends on that path alone.
 */
export function hashShard(file: string, count: number): number {
  checkCount(count);
  const head = createHash('sha1').update(file, 'utf8').digest('hex').slice(0, 8);
  return (parseInt(head, 16) % count) + 1;
}

/** The shard (1 to `count`) of each given file: by the table rule where it is in the table, else the hash rule. */
export function shardOf(files: readonly string[], table: readonly FileTime[], count: number): Map<string, number> {
  const placed = placeTable(table, count);
  const out = new Map<string, number>();
  for (const file of files) {
    checkPath(file, 'test file');
    out.set(file, placed.get(file) ?? hashShard(file, count));
  }
  return out;
}
