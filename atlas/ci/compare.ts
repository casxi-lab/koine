// CI entry of the two-parser comparison (`npm run -s ci-compare -- --rev <commit> --data <dir>
// --work <dir>`), the step "两个解析器的比较" of the job `extractor` in the repository's
// .github/workflows/check.yml, after the step that runs ci/main.ts. It compares what koine's Python
// checks and the extractor read from one koine commit, item by item (ci/facts.ts; the items are
// listed in README.md, Use):
//
// 1. Extract the tree of `<rev>` of the checkout that holds this atlas/ into `<work>/tree`
//    (`git archive <rev>`, then tar): the commit, not the working tree.
// 2. Python side: run `<checkout>/.venv/bin/python -I -B <work>/tree/scripts/parser_facts.py
//    <work>/tree --out <work>/python.json`, the reading module of the same commit, and read its
//    output.
// 3. Extractor side: read `<data>/core.json` (the bundle ci-extract wrote for the same commit,
//    `<its work directory>/data`) and parse `<work>/tree/docs/governance/metadata.md` with
//    parseMetadataRules (ci/facts.ts extractorFacts).
// 4. Log one line per item (the two sizes and the numbers of tuples only one side gives), then
//    each tuple only one side gives, then the number of items that differ.
//
// Exit 0 when every item is the same; 1 when an item differs, when the tree cannot be extracted,
// when the Python side fails (it exits non-zero or its output cannot be read) or when there is no
// bundle; 2 on a usage error (an unknown option, `--rev`, `--data` or `--work` missing, empty or
// given twice, or a work directory that exists and is not an empty directory), before anything is
// created. The steps that can run still run and are logged when another fails, so that one run
// reports every failure. The Python interpreter and the checkout can be replaced (CompareDeps) so
// that tests run on invented repositories.

import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { Core } from '../shared/model.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { METADATA_PAGE } from '../extractor/lib/metadata.ts';
import { checkoutTop } from './main.ts';
import { allSame, compareFacts, comparisonLines, extractorFacts, ITEMS, metadataRules, parsePythonFacts, type Facts } from './facts.ts';

const USAGE = 'usage: npm run -s ci-compare -- --rev <commit> --data <bundle directory> --work <new or empty directory>';
/** The reading module of the Python side, from the top level of koine. */
export const READER = 'scripts/parser_facts.py';

/** The options of `npm run ci-compare`. */
export interface CompareOptions {
  /** `--rev <commit>`: the koine commit read, as given (any name git resolves in the checkout). */
  rev: string;
  /** `--data <dir>`: the bundle the extractor wrote for that commit, resolved from the cwd. */
  data: string;
  /** `--work <dir>`, resolved from the cwd. */
  work: string;
}

/** A command line `parseCompareArgs` rejects; the message says why. */
export class CompareUsageError extends Error {}

/** Parse the command line of `npm run ci-compare`; throws CompareUsageError. */
export function parseCompareArgs(argv: readonly string[]): CompareOptions {
  let values: Partial<Record<'rev' | 'data' | 'work', string[]>>;
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: { rev: { type: 'string', multiple: true }, data: { type: 'string', multiple: true }, work: { type: 'string', multiple: true } },
      strict: true,
      allowPositionals: false,
    }));
  } catch (e) {
    throw new CompareUsageError((e as Error).message);
  }
  const one = (name: 'rev' | 'data' | 'work'): string => {
    const given = values[name] ?? [];
    if (given.length === 0) throw new CompareUsageError(`--${name} is missing`);
    if (given.length > 1) throw new CompareUsageError(`--${name} is given more than once`);
    if (given[0] === '') throw new CompareUsageError(`--${name} is empty`);
    return given[0];
  };
  return { rev: one('rev'), data: resolve(one('data')), work: resolve(one('work')) };
}

/** What `ciCompare` uses besides its arguments; tests replace these. */
export interface CompareDeps {
  /** The koine checkout; default the top level of the checkout that holds atlas/. */
  checkout?: string;
  /** The Python interpreter; default `<checkout>/.venv/bin/python`. */
  python?: string;
}

const say = (line: string) => console.log(`ci-compare: ${line}`);

/** The last non-empty line of `text`. */
const lastLine = (text: string) => text.split('\n').map(l => l.trim()).filter(Boolean).at(-1);

/** Extract the tree of `rev` of `checkout` into `dir`; undefined on success, else why it failed. */
function extractTree(checkout: string, rev: string, dir: string, env: NodeJS.ProcessEnv): string | undefined {
  const tar = join(dir, '..', 'tree.tar');
  try {
    execFileSync('git', ['archive', '--format=tar', '-o', tar, rev], { cwd: checkout, env: { ...env, GIT_OPTIONAL_LOCKS: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    return `git archive ${rev} failed${lastLine(String((e as { stderr?: unknown }).stderr ?? '')) ? ` (${lastLine(String((e as { stderr?: unknown }).stderr))})` : ''}`;
  }
  try {
    mkdirSync(dir, { recursive: true });
    execFileSync('tar', ['-x', '-f', tar, '-C', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    return `tar could not extract ${tar}${lastLine(String((e as { stderr?: unknown }).stderr ?? '')) ? ` (${lastLine(String((e as { stderr?: unknown }).stderr))})` : ''}`;
  }
  return undefined;
}

/** Run the Python side; resolves to its facts, or to why there are none. */
function runPython(python: string, tree: string, out: string, env: NodeJS.ProcessEnv): Promise<Facts | { problem: string }> {
  return new Promise(done => {
    execFile(python, ['-I', '-B', join(tree, READER), tree, '--out', out], { env, encoding: 'utf8', maxBuffer: 1 << 24 }, (err, _stdout, stderr) => {
      if (err) {
        for (const line of stderr.split('\n').filter(l => l.trim() !== '').slice(-20)) say(`python: ${line}`);
        const code = typeof err.code === 'number' ? `exited ${err.code}` : String(err.code ?? err.message);
        return done({ problem: `${python} ${READER} ${code}` });
      }
      let text: string;
      try {
        text = readFileSync(out, 'utf8');
      } catch {
        return done({ problem: `${READER} wrote no ${out}` });
      }
      const facts = parsePythonFacts(text);
      done('problem' in facts ? { problem: `${out}: ${facts.problem}` } : facts);
    });
  });
}

/** `npm run ci-compare` with `argv` (the arguments after the script) and `env`; returns the exit code. */
export async function ciCompare(argv: readonly string[], env: NodeJS.ProcessEnv = process.env, deps: CompareDeps = {}): Promise<number> {
  let opts: CompareOptions;
  try {
    opts = parseCompareArgs(argv);
    if (existsSync(opts.work) && (!statSync(opts.work).isDirectory() || readdirSync(opts.work).length > 0)) {
      throw new CompareUsageError(`--work ${opts.work}: exists and is not an empty directory; give a new one`);
    }
  } catch (e) {
    if (!(e instanceof CompareUsageError)) throw e;
    console.error(`${e.message}\n${USAGE}`);
    return 2;
  }
  const checkout = deps.checkout ?? checkoutTop();
  if (checkout === undefined) {
    say('atlas/ is not in a git checkout; koine cannot be read');
    return 1;
  }
  const python = deps.python ?? join(checkout, '.venv', 'bin', 'python');
  const tree = join(opts.work, 'tree');
  mkdirSync(opts.work, { recursive: true });
  const failures: string[] = [];

  const started = performance.now();
  const extracted = extractTree(checkout, opts.rev, tree, env);
  say(extracted === undefined ? `the tree of ${opts.rev} of ${checkout} is in ${tree}` : `${extracted}; neither side can read the commit`);
  if (extracted !== undefined) failures.push('the tree cannot be extracted');

  let pythonFacts: Facts | undefined;
  if (extracted === undefined) {
    say(`python side: ${python} -I -B ${READER} (from the tree)`);
    const read = await runPython(python, tree, join(opts.work, 'python.json'), env);
    if ('problem' in read) {
      say(`python side: ${read.problem}`);
      failures.push('the Python side failed');
    } else {
      pythonFacts = read;
    }
  }

  let core: Pick<Core, 'entities' | 'diagnostics'> | undefined;
  try {
    core = JSON.parse(readFileSync(join(opts.data, 'core.json'), 'utf8')) as Core;
  } catch {
    say(`extractor side: no bundle at ${opts.data} (core.json cannot be read)`);
    failures.push('there is no bundle');
  }
  let extractorSide: Facts | undefined;
  if (core && extracted === undefined) {
    let text: string | undefined;
    try {
      text = readFileSync(join(tree, METADATA_PAGE), 'utf8');
    } catch {
      say(`extractor side: ${METADATA_PAGE} is not at ${opts.rev}; the metadata items are empty`);
    }
    const { rules, diagnostics } = text === undefined ? { rules: {}, diagnostics: [] } : metadataRules(text, opts.rev);
    for (const d of diagnostics) say(`extractor side: ${d.code}: ${d.message}`);
    extractorSide = extractorFacts(core.entities, core.diagnostics, rules);
  }
  say(`read in ${((performance.now() - started) / 1000).toFixed(2)} s`);

  if (pythonFacts && extractorSide) {
    const comparison = compareFacts(pythonFacts, extractorSide);
    for (const line of comparisonLines(comparison)) console.log(`ci-compare: ${line}`);
    if (!allSame(comparison)) failures.push('an item differs');
  } else {
    say(`the ${ITEMS.length} items are not compared`);
  }
  if (failures.length > 0) {
    say(`${failures.join('; ')}; exit 1`);
    return 1;
  }
  say(`all ${ITEMS.length} items are the same on both sides`);
  return 0;
}

// Run only as the entry point (tests import ciCompare).
if (isEntryPoint(import.meta.url)) {
  process.exitCode = await ciCompare(process.argv.slice(2));
}
