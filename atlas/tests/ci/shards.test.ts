// The unit tests' shards (ci/test-shards.ts, ci/test-sequencer.ts; README, Unit test shards), on a made-up time
// table, tests/fixtures/shards/ci/test-shards.tsv (seven files; two of equal time whose order is that of their
// paths, a file of time 0, two paths outside ASCII), made-up files not in it, and made-up test specifications
// whose root is tests/fixtures/shards/ (the files need not exist: only their paths are read).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { TestSpecification, Vitest } from 'vitest/node';
import { ShardSequencer, testPath } from '../../ci/test-sequencer.ts';
import { TIME_TABLE, byCodePoint, hashShard, parseTimeTable, placeTable, shardOf, type FileTime } from '../../ci/test-shards.ts';

const ROOT = fileURLToPath(new URL('../fixtures/shards/', import.meta.url));
const table = parseTimeTable(readFileSync(join(ROOT, TIME_TABLE), 'utf8'));
const TABLE_FILES = table.map((r) => r.file);
/** Files not in the table, one for each shard of the hash rule (SHA-1 prefixes 2fa2f0d0, d4615203, da5598c0). */
const NEW_FILES = ['tests/new/gamma.test.ts', 'tests/new/é.test.ts', 'tests/new/alpha.test.ts'];
/** The table rule's shards of the table's files, worked out by hand (totals 100, 100, 80). */
const PLACED = {
  'tests/big.test.ts': 1, // the first file: every total 0, so shard 1
  'tests/mid-a.test.ts': 2, // shards 2 and 3 both 0: the lower
  'tests/mid-b.test.ts': 3, // 60 as mid-a, after it by path
  'tests/small.test.ts': 2, // shards 2 and 3 both 60: the lower
  'tests/x/～.test.ts': 3,
  'tests/x/😀.test.ts': 3,
  'tests/zero.test.ts': 3, // time 0 still has a shard
};

const asObject = (m: Map<string, number>): Record<string, number> => Object.fromEntries([...m].sort(([a], [b]) => byCodePoint(a, b)));
const shardsOf = (files: string[], rows: FileTime[] = table) => asObject(shardOf(files, rows, 3));

/** A made-up vitest whose config has the fixture root and the given shard. */
const sequencer = (shard?: { index: number; count: number }) =>
  new ShardSequencer({ config: { root: ROOT, shard } } as unknown as Vitest);
const spec = (file: string) => ({ moduleId: join(ROOT, ...file.split('/')) }) as TestSpecification;

describe('the time table', () => {
  it('reads the header and one file and time per row', () => {
    expect(TIME_TABLE).toBe('ci/test-shards.tsv');
    expect(table).toHaveLength(7);
    expect(table[0]).toEqual({ file: 'tests/big.test.ts', ms: 100 });
    expect(table.at(-1)).toEqual({ file: 'tests/zero.test.ts', ms: 0 });
  });

  it('refuses a malformed table instead of sharding by another rule', () => {
    const bad = (text: string) => () => parseTimeTable(text, 't.tsv');
    expect(bad('file\tspan_ms')).toThrow('t.tsv: the last line does not end with a newline');
    expect(bad('file\tms\n')).toThrow('t.tsv:1: the header is not "file\\tspan_ms"');
    expect(bad('file\tspan_ms\ntests/a.test.ts\n')).toThrow('t.tsv:2: 1 cells, not 2');
    for (const ms of ['', '1.5', '-1', '01', '1e3', '9007199254740993']) {
      expect(bad(`file\tspan_ms\ntests/a.test.ts\t${ms}\n`)).toThrow('t.tsv:2: span_ms');
    }
    for (const file of ['', '/tests/a.test.ts', '../a.test.ts', 'tests//a.test.ts', 'tests/./a.test.ts', 'tests\\a.test.ts']) {
      expect(bad(`file\tspan_ms\n${file}\t1\n`)).toThrow('t.tsv:2: not a relative /-separated path');
    }
    expect(bad('file\tspan_ms\ntests/a.test.ts\t1\ntests/a.test.ts\t2\n')).toThrow('t.tsv:3: tests/a.test.ts is listed twice');
    expect(parseTimeTable('file\tspan_ms\n', 't.tsv')).toEqual([]);
  });

  it('reads the checked-in table', () => {
    const real = parseTimeTable(readFileSync(fileURLToPath(new URL(`../../${TIME_TABLE}`, import.meta.url)), 'utf8'));
    expect(real.length).toBeGreaterThan(0);
    expect(real.every((r) => r.file.startsWith('tests/') && r.file.endsWith('.test.ts'))).toBe(true);
  });
});

describe('the table rule', () => {
  it('places the files longest first into the shard with the smallest total, the lowest of equal totals', () => {
    expect(asObject(placeTable(table, 3))).toEqual(PLACED);
  });

  it('orders equal times by code point, not by UTF-16 code unit', () => {
    // U+FF5E is below U+1F600 as a code point; as UTF-16 the surrogate 0xD83D sorts first.
    expect(byCodePoint('tests/x/～.test.ts', 'tests/x/😀.test.ts')).toBeLessThan(0);
    expect('tests/x/😀.test.ts' < 'tests/x/～.test.ts').toBe(true);
    const tie = [{ file: 'tests/x/😀.test.ts', ms: 10 }, { file: 'tests/x/～.test.ts', ms: 10 }];
    expect(asObject(placeTable(tie, 3))).toEqual({ 'tests/x/～.test.ts': 1, 'tests/x/😀.test.ts': 2 });
  });
});

describe('the hash rule', () => {
  it('places a file not in the table by the SHA-1 of its path, modulo 3, plus 1', () => {
    expect(NEW_FILES.map((f) => hashShard(f, 3))).toEqual([1, 2, 3]);
    // The UTF-8 bytes of the path as given: é (c3 a9) and e with a combining acute (65 cc 81) differ (a1603bf4).
    expect(hashShard('tests/new/e\u0301.test.ts', 3)).toBe(3);
  });

  it('moves none of the table files', () => {
    const all = shardsOf([...TABLE_FILES, ...NEW_FILES]);
    expect(all).toEqual(asObject(new Map([...Object.entries(PLACED), ...NEW_FILES.map((f, i) => [f, i + 1] as const)])));
    expect(shardsOf(TABLE_FILES)).toEqual(PLACED);
  });

  it('uses the hash rule for a file that is in a table only when the table lists it', () => {
    const without = table.filter((r) => r.file !== 'tests/mid-b.test.ts');
    expect(shardsOf(['tests/mid-b.test.ts'], without)).toEqual({ 'tests/mid-b.test.ts': hashShard('tests/mid-b.test.ts', 3) });
  });
});

describe('the shards', () => {
  it('hold every file in exactly one shard, and together the input', () => {
    const files = [...TABLE_FILES, ...NEW_FILES];
    const shards = shardOf(files, table, 3);
    expect([...shards.keys()].sort()).toEqual([...files].sort());
    expect([...shards.values()].every((s) => s === 1 || s === 2 || s === 3)).toBe(true);
  });

  it('move no other file when a file of the table is removed', () => {
    // The whole table is placed before the files that exist are taken: big's removal frees shard 1, but the
    // others stay where the full table put them.
    for (const gone of ['tests/big.test.ts', 'tests/mid-a.test.ts']) {
      const files = [...TABLE_FILES, ...NEW_FILES].filter((f) => f !== gone);
      const expected = { ...shardsOf([...TABLE_FILES, ...NEW_FILES]) };
      delete expected[gone];
      expect(shardsOf(files)).toEqual(expected);
    }
  });

  it('do not depend on the order of the table or of the files', () => {
    const files = [...TABLE_FILES, ...NEW_FILES];
    const expected = shardsOf(files);
    const orders = [(xs: unknown[]) => [...xs].reverse(), (xs: unknown[]) => [...xs.slice(3), ...xs.slice(0, 3)],
      (xs: unknown[]) => [...xs.filter((_, i) => i % 2), ...xs.filter((_, i) => !(i % 2))]];
    for (const a of orders) {
      for (const b of orders) expect(shardsOf(b(files) as string[], a(table) as FileTime[])).toEqual(expected);
    }
  });
});

describe('the sequencer', () => {
  const files = [...TABLE_FILES, ...NEW_FILES];
  const specs = files.map(spec);

  it('keeps the files of shard i of --shard=i/3, in the given order', async () => {
    const got: string[][] = [];
    for (const index of [1, 2, 3]) {
      const kept = await sequencer({ index, count: 3 }).shard(specs);
      got.push(kept.map((s) => testPath(ROOT, s.moduleId)));
    }
    const expected = shardsOf(files);
    expect(got).toEqual([1, 2, 3].map((i) => files.filter((f) => expected[f] === i)));
    expect(got.flat().sort()).toEqual([...files].sort());
  });

  it('keeps every file without --shard', async () => {
    expect(await sequencer().shard(specs)).toEqual(specs);
  });

  it('reads paths relative to the root, /-separated, and refuses one outside it', () => {
    expect(testPath(ROOT, join(ROOT, 'tests', 'x', 'a.test.ts'))).toBe('tests/x/a.test.ts');
    expect(testPath(ROOT.slice(0, -1), join(ROOT, 'tests', 'a.test.ts'))).toBe('tests/a.test.ts');
    expect(() => testPath(ROOT, join(ROOT, '..', 'a.test.ts'))).toThrow('is not under');
  });
});
