// The list of the end-to-end cases CI runs, e2e/ci.txt (koine/0.4/A05/T05 D4). Playwright (1.65) skips a line of a
// test list that names no test without a word, so a renamed case would leave CI unnoticed: every line of the list
// names a spec file that exists and, where it has a title, a test of that file; nothing is listed twice; and every
// test of every spec file is listed or named in the comment at the end of the list, never both. The list is read as
// Playwright reads it (lib/runner loadTestList: `[project] › file › title`, `#` comments, blank lines); the titles
// are read from the specs' text, a template by its literal parts.
// Also: the workflow e2e runs that list, and the command that starts the dev server writes the fixture bundle first
// (DD-309: a file written once vite is up may be answered with 404).

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { readYaml } from '../../parse/yaml.ts';
import playwright from '../../playwright.config.ts';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const E2E = join(ROOT, 'atlas/e2e');
const LIST = 'atlas/e2e/ci.txt';
const WORKFLOW = '.github/workflows/e2e.yml';

interface Entry { line: number; project?: string; file: string; title?: string }

const show = (e: Entry) => `${LIST}:${e.line} ${[...(e.project ? [`[${e.project}]`] : []), e.file, ...(e.title ? [e.title] : [])].join(' › ')}`;

/** One line of a test list as Playwright splits it. */
function entry(text: string, line: number): Entry {
  const tokens = text.split(text.includes('›') ? '›' : '>').map(t => t.trim());
  const project = /^\[(.*)\]$/.exec(tokens[0])?.[1];
  if (project !== undefined) tokens.shift();
  if (tokens.length > 2) throw new Error(`${LIST}:${line}: more than a file and a title: ${text}`);
  return { line, ...(project === undefined ? {} : { project }), file: tokens[0], ...(tokens.length > 1 ? { title: tokens[1] } : {}) };
}

/** The entries of a list, and the cases its comments name (`#   <file>.spec.ts › <title>`). */
function readList(text: string): { listed: Entry[]; left: Entry[] } {
  const listed: Entry[] = [], left: Entry[] = [];
  text.split('\n').map(l => l.trim()).forEach((l, i) => {
    if (!l) return;
    if (!l.startsWith('#')) listed.push(entry(l, i + 1));
    else if (/^#\s+[\w-]+\.spec\.ts › /.test(l)) left.push(entry(l.slice(1).trim(), i + 1));
  });
  return { listed, left };
}

interface Title { line: number; text: string; matches: (title: string) => boolean }

/** The titles of the tests a spec file declares: `test('…'` or test(`…${x}…` at the start of a line. */
function titles(text: string): Title[] {
  const out: Title[] = [];
  text.split('\n').forEach((l, i) => {
    if (/^\s*test\.describe\b/.test(l)) throw new Error(`line ${i + 1}: test.describe: a title under it has a path this check does not read`);
    if (!/^\s*test(?:\.only|\.fixme)?\(/.test(l)) return;
    const m = /^\s*test(?:\.only|\.fixme)?\((['"`])((?:\\.|(?!\1).)*)\1/.exec(l);
    if (!m) throw new Error(`line ${i + 1}: the title of a test is not a literal on its line`);
    const literal = (s: string) => s.replace(/\\(.)/g, '$1');
    if (m[1] !== '`') {
      const title = literal(m[2]);
      out.push({ line: i + 1, text: title, matches: t => t === title });
      return;
    }
    const parts = m[2].split(/\$\{[^}]*\}/).map(literal);
    const pattern = new RegExp(`^${parts.map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`, 'u');
    out.push({ line: i + 1, text: m[2], matches: t => pattern.test(t) });
  });
  return out;
}

/** What is wrong with a list, for the spec files `specs` (name → text). */
function problems(text: string, specs: Map<string, string>): string[] {
  const out: string[] = [];
  const { listed, left } = readList(text);
  const declared = new Map([...specs].map(([file, source]) => [file, titles(source)]));
  const projects = new Set((playwright.projects ?? []).map(p => p.name));
  for (const e of [...listed, ...left]) {
    const tests = declared.get(e.file);
    if (e.project !== undefined && !projects.has(e.project)) out.push(`${show(e)}: no such project`);
    if (!tests) out.push(`${show(e)}: no such spec file in atlas/e2e`);
    else if (e.title !== undefined && !tests.some(t => t.matches(e.title!))) out.push(`${show(e)}: no test of the file has this title`);
  }
  // Twice: the same case on two lines, at one size where the other line has both, or in a file listed whole.
  const all = [...listed, ...left];
  all.forEach((b, i) => {
    const a = all.slice(0, i).find(x => x.file === b.file && (x.title === undefined || b.title === undefined || x.title === b.title)
      && (x.project === undefined || b.project === undefined || x.project === b.project));
    if (a) out.push(`${show(b)}: already on line ${a.line}`);
  });
  for (const [file, tests] of declared) {
    const of = all.filter(e => e.file === file);
    if (of.some(e => e.title === undefined)) continue;
    for (const t of tests) {
      if (!of.some(e => t.matches(e.title!))) out.push(`atlas/e2e/${file}:${t.line} "${t.text}": neither listed nor named in the comment at the end of ${LIST}`);
    }
  }
  return out;
}

const specs = new Map(readdirSync(E2E).filter(f => f.endsWith('.spec.ts')).sort().map(f => [f, readFileSync(join(E2E, f), 'utf8')]));

describe('the end-to-end cases CI runs', () => {
  it('every line of e2e/ci.txt names a case once, and every test of the spec files is listed or named as left out', () => {
    expect(specs.size).toBeGreaterThan(0);
    expect(problems(readFileSync(join(ROOT, LIST), 'utf8'), specs)).toEqual([]);
  });

  it('finds what is wrong with a list', () => {
    const made = new Map([
      ['a.spec.ts', "test('one', async () => {});\n  test(`two (${theme})`, async () => {});\ntest(\"it’s \\\"three\\\"\", async () => {});\n"],
      ['b.spec.ts', "test('only', async () => {});\n"],
    ]);
    const check = (...lines: string[]) => problems(lines.join('\n'), made).map(p => p.replaceAll(LIST, 'list').replaceAll('atlas/e2e/', ''));
    // Listed by title, whole, at one size each, and left out by the comment.
    expect(check('# head', 'a.spec.ts › one', 'a.spec.ts › two (light)', '[mobile] › a.spec.ts › two (dark)', '', '[desktop] › b.spec.ts', '#   a.spec.ts › it’s "three"')).toEqual([]);
    expect(check('a.spec.ts', '[desktop] › b.spec.ts › only', '[mobile] › b.spec.ts › only')).toEqual([]);
    expect(check('a.spec.ts', 'b.spec.ts › Only')).toEqual([
      'list:2 b.spec.ts › Only: no test of the file has this title',
      'b.spec.ts:1 "only": neither listed nor named in the comment at the end of list',
    ]);
    expect(check('a.spec.ts', 'b.spec.ts', 'c.spec.ts')).toEqual(['list:3 c.spec.ts: no such spec file in atlas/e2e']);
    expect(check('a.spec.ts', '[tablet] › b.spec.ts')).toEqual(['list:2 [tablet] › b.spec.ts: no such project']);
    expect(check('a.spec.ts', 'b.spec.ts', '#   b.spec.ts › only')).toEqual(['list:3 b.spec.ts › only: already on line 2']);
    expect(check('a.spec.ts', 'b.spec.ts › only', '[mobile] › b.spec.ts › only')).toEqual(['list:3 [mobile] › b.spec.ts › only: already on line 2']);
    expect(check('b.spec.ts')).toEqual([
      'a.spec.ts:1 "one": neither listed nor named in the comment at the end of list',
      'a.spec.ts:2 "two (${theme})": neither listed nor named in the comment at the end of list',
      'a.spec.ts:3 "it’s "three"": neither listed nor named in the comment at the end of list',
    ]);
  });

  it('the workflow runs the whole list in shards, and the job e2e-smoke passes only when they all do', () => {
    interface Job { name: string; needs?: string; if?: string; strategy?: { matrix: { shard: number[] } }; steps: { run?: string; env?: Record<string, string> }[] }
    const { cases, smoke, ...others } = (readYaml(readFileSync(join(ROOT, WORKFLOW), 'utf8'), WORKFLOW) as { jobs: Record<string, Job> }).jobs;
    expect(others).toEqual({});
    const shards = cases.strategy!.matrix.shard;
    expect(shards).toEqual(shards.map((_, i) => i + 1));
    const runs = cases.steps.map(s => s.run ?? '').filter(r => r.includes('npm run e2e'));
    expect(runs).toHaveLength(1);
    const args = runs[0].split(' ');
    expect(runs[0].startsWith(`npm run e2e -- --test-list=e2e/ci.txt --shard=\${{ matrix.shard }}/${shards.length} `)).toBe(true);
    // Nothing else that chooses cases: the list does.
    expect(args.filter(a => /^--(?!$)/.test(a)).map(a => a.split('=')[0])).toEqual(['--test-list', '--shard', '--workers', '--reporter']);
    expect([smoke.name, smoke.needs, smoke.if]).toEqual(['e2e-smoke', 'cases', '${{ always() }}']);
    expect(smoke.steps).toHaveLength(1);
    expect(smoke.steps[0].env).toEqual({ CASES: '${{ needs.cases.result }}' });
    expect(smoke.steps[0].run!.trim().split('\n').at(-1)).toBe('test "$CASES" = success');
  });

  it('the fixture bundle is written before the dev server starts', () => {
    const server = playwright.webServer;
    expect(server && !Array.isArray(server) ? server.command : undefined).toMatch(/^npm run -s fixture && npx vite /);
  });
});
