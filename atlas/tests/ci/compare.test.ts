// The CI entry of the two-parser comparison (ci/compare.ts, `npm run ci-compare`), on an invented
// koine checkout without network access: one commit S with koine's sample tree
// (scripts/fixtures/parsers/tree/) and copies of koine's scripts/*.py, and the bundle the extractor
// writes for S. The Python side is either koine's own interpreter (`.venv/bin/python` at koine's
// top level; those tests are skipped without it) running the copied scripts/parser_facts.py, or a
// stand-in that writes a given output and exits with a given status.

import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { ciCompare, CompareUsageError, parseCompareArgs, READER } from '../../ci/compare.ts';
import { ITEMS } from '../../ci/facts.ts';
import { git, tempDir } from '../lib/temp-repo.ts';
import { expectedText, extractSample, KOINE, sampleRepo } from './parsers-fixture.ts';

const tmp = tempDir('compare');
const checkout = join(tmp.dir, 'koine');
const data = join(tmp.dir, 'data');
const VENV = join(KOINE, '.venv', 'bin', 'python');
const STAND_IN = join(tmp.dir, 'python');
let S = '';
let runs = 0;
const newWork = () => join(tmp.dir, 'work', String(++runs));

/** Lines written to the console while `fn` runs, the console kept quiet. */
async function captured<T>(fn: () => Promise<T>): Promise<{ result: T; log: string[]; error: string[] }> {
  const log: string[] = [], error: string[] = [];
  const spies = [
    vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { log.push(a.join(' ')); }),
    vi.spyOn(console, 'warn').mockImplementation(() => {}),
    vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => { error.push(a.join(' ')); }),
  ];
  try {
    return { result: await fn(), log, error };
  } finally {
    for (const s of spies) s.mockRestore();
  }
}

beforeAll(async () => {
  const scripts = Object.fromEntries(readdirSync(join(KOINE, 'scripts')).filter(n => n.endsWith('.py'))
    .map(n => [`scripts/${n}`, readFileSync(join(KOINE, 'scripts', n), 'utf8')]));
  S = sampleRepo(checkout, scripts);
  await captured(() => extractSample(checkout, S, data));
  // The stand-in for Python: writes $STAND_IN_OUTPUT (when set) to the file after --out, writes
  // $STAND_IN_STDERR to stderr and exits with $STAND_IN_EXIT (default 0).
  writeFileSync(STAND_IN, [
    '#!/bin/sh',
    'out=""',
    'while [ $# -gt 0 ]; do if [ "$1" = --out ]; then out=$2; fi; shift; done',
    'if [ -n "${STAND_IN_OUTPUT:-}" ]; then cat "$STAND_IN_OUTPUT" > "$out"; fi',
    'if [ -n "${STAND_IN_STDERR:-}" ]; then echo "$STAND_IN_STDERR" >&2; fi',
    'exit "${STAND_IN_EXIT:-0}"',
    '',
  ].join('\n'));
  chmodSync(STAND_IN, 0o755);
});

afterAll(() => tmp.remove());

/** A file holding the stand-in's output: expected.json with `edit` applied to its items. */
function output(name: string, edit: (items: Record<string, unknown[][]>) => void = () => {}): string {
  const parsed = JSON.parse(expectedText()) as { items: Record<string, unknown[][]> };
  edit(parsed.items);
  const path = join(tmp.dir, `${name}.json`);
  writeFileSync(path, JSON.stringify(parsed));
  return path;
}

const run = (argv: string[], env: NodeJS.ProcessEnv = {}, python = STAND_IN) =>
  captured(() => ciCompare(argv, { ...process.env, ...env }, { checkout, python }));

describe('npm run ci-compare options', () => {
  it('takes one --rev, one --data and one --work, the directories resolved from the cwd', () => {
    expect(parseCompareArgs(['--rev', 'abc', '--data', 'd', '--work', 'w'])).toEqual({ rev: 'abc', data: resolve('d'), work: resolve('w') });
  });

  it('rejects missing, empty and repeated values, unknown options and arguments, with exit 2 and nothing created', async () => {
    const bad: [string[], RegExp][] = [
      [[], /--rev is missing/],
      [['--rev', 'a', '--work', 'w'], /--data is missing/],
      [['--rev', 'a', '--data', 'd'], /--work is missing/],
      [['--rev', '', '--data', 'd', '--work', 'w'], /--rev is empty/],
      [['--rev', 'a', '--data', 'd', '--data', 'e', '--work', 'w'], /--data is given more than once/],
      [['--rev', 'a', '--data', 'd', '--work', 'w', '--python', 'p'], /Unknown option '--python'/],
      [['--rev', 'a', '--data', 'd', '--work', 'w', 'extra'], /Unexpected argument 'extra'/],
    ];
    for (const [argv, why] of bad) {
      expect(() => parseCompareArgs(argv), argv.join(' ')).toThrow(CompareUsageError);
      expect(() => parseCompareArgs(argv), argv.join(' ')).toThrow(why);
    }
    const work = newWork();
    const missing = await run(['--rev', S, '--data', data]);
    expect(missing.result).toBe(2);
    expect(missing.error.join('\n')).toMatch(/--work is missing\nusage: npm run -s ci-compare/);
    mkdirSync(work, { recursive: true });
    writeFileSync(join(work, 'old'), '');
    const used = await run(['--rev', S, '--data', data, '--work', work]);
    expect(used.result).toBe(2);
    expect(used.error[0]).toMatch(/exists and is not an empty directory/);
    expect(readdirSync(work)).toEqual(['old']);
  });
});

describe('npm run ci-compare', () => {
  it.skipIf(!existsSync(VENV))('compares the 13 items of the commit, not of the working tree, and exits 0 when all are the same', async () => {
    // A change in the working tree that the commit does not have: the commit is read.
    writeFileSync(join(checkout, 'plans', 'kyto-0.1.md'), '# 别的\n');
    try {
      const work = newWork();
      const r = await run(['--rev', S, '--data', data, '--work', work], {}, VENV);
      expect(r.result, r.log.join('\n')).toBe(0);
      for (const item of ITEMS) expect(r.log.some(l => l.startsWith(`ci-compare: ${item}: python `) && l.endsWith('only python 0, only extractor 0'))).toBe(true);
      expect(r.log).toContain('ci-compare: items that differ: 0 of 13');
      expect(r.log.at(-1)).toBe('ci-compare: all 13 items are the same on both sides');
      expect(existsSync(join(work, 'tree', READER))).toBe(true);
      expect(readFileSync(join(work, 'tree', 'plans', 'kyto-0.1.md'), 'utf8')).toMatch(/^# kyto 0\.1 阶段里程碑/);
    } finally {
      git(checkout, 'checkout', '--', 'plans/kyto-0.1.md');
    }
  });

  it('exits 0 with the stand-in giving the expected tuples', async () => {
    const r = await run(['--rev', S, '--data', data, '--work', newWork()], { STAND_IN_OUTPUT: output('same') });
    expect(r.result, r.log.join('\n')).toBe(0);
    expect(r.log).toContain('ci-compare: deps: python 5, extractor 5, only python 0, only extractor 0');
  });

  it('exits 1 when an item differs, listing the tuples only one side gives', async () => {
    const changed = output('one-item', items => {
      items.deps = items.deps.slice(1);
      items.overview.push([99, 'record-link']);
    });
    const r = await run(['--rev', S, '--data', data, '--work', newWork()], { STAND_IN_OUTPUT: changed });
    expect(r.result).toBe(1);
    expect(r.log).toContain('ci-compare: deps: python 4, extractor 5, only python 0, only extractor 1');
    expect(r.log).toContain('ci-compare: overview: python 5, extractor 4, only python 1, only extractor 0');
    expect(r.log).toContain('ci-compare:   deps: only extractor: ["krepi/0.1/F00/T01","krepi/0.1/V00/T00"]');
    expect(r.log).toContain('ci-compare:   overview: only python: [99,"record-link"]');
    expect(r.log).toContain('ci-compare: items that differ: 2 of 13');
    expect(r.log.at(-1)).toBe('ci-compare: an item differs; exit 1');
  });

  it('exits 1 when the Python side fails or its output cannot be read', async () => {
    const failed = await run(['--rev', S, '--data', data, '--work', newWork()], { STAND_IN_EXIT: '1', STAND_IN_STDERR: 'Traceback: something' });
    expect(failed.result).toBe(1);
    expect(failed.log).toContain('ci-compare: python: Traceback: something');
    expect(failed.log.some(l => /^ci-compare: python side: .* scripts\/parser_facts\.py exited 1$/.test(l))).toBe(true);
    expect(failed.log).toContain(`ci-compare: the ${ITEMS.length} items are not compared`);
    expect(failed.log.at(-1)).toBe('ci-compare: the Python side failed; exit 1');
    const broken = join(tmp.dir, 'broken.json');
    writeFileSync(broken, '{"items": {}}');
    const unread = await run(['--rev', S, '--data', data, '--work', newWork()], { STAND_IN_OUTPUT: broken });
    expect(unread.result).toBe(1);
    expect(unread.log.some(l => l.includes('python.json: items missing or not lists of tuples: stage-milestones'))).toBe(true);
    const silent = await run(['--rev', S, '--data', data, '--work', newWork()]);
    expect(silent.result).toBe(1);
    expect(silent.log.some(l => l.endsWith('python.json'))).toBe(true);
  });

  it('exits 1 without a bundle, and when the commit cannot be read, still running what can run', async () => {
    const empty = join(tmp.dir, 'no-bundle');
    mkdirSync(empty, { recursive: true });
    const none = await run(['--rev', S, '--data', empty, '--work', newWork()], { STAND_IN_OUTPUT: output('same-2') });
    expect(none.result).toBe(1);
    expect(none.log).toContain(`ci-compare: extractor side: no bundle at ${empty} (core.json cannot be read)`);
    expect(none.log.at(-1)).toBe('ci-compare: there is no bundle; exit 1');
    const bad = await run(['--rev', 'no-such-commit', '--data', empty, '--work', newWork()], { STAND_IN_OUTPUT: output('same-3') });
    expect(bad.result).toBe(1);
    expect(bad.log.some(l => /^ci-compare: git archive no-such-commit failed/.test(l))).toBe(true);
    expect(bad.log.at(-1)).toBe('ci-compare: the tree cannot be extracted; there is no bundle; exit 1');
  });
});
