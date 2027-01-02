// The list of the end-to-end cases CI runs, e2e/ci.txt (koine/0.4/A05/T05 D4). Playwright (1.65) skips a line of a
// test list that names no test without a word, so a renamed case would leave CI unnoticed: every line of the list
// names a spec file that exists and, where it has a title, a test of that file; nothing is listed twice; and every
// test of every spec file is listed or named in the comment at the end of the list, never both. The list is read as
// Playwright reads it (lib/runner loadTestList: `[project] › file › title`, `#` comments, blank lines); the titles
// are read from the specs' text. In a spec file named title by title, a template (`${name} renders (${theme})`)
// stands for the titles it makes: its loops are read with it, over a table of the file with one row a line, each
// starting with a literal; one this check cannot read, or a condition around the test or before it in a loop, is an
// error, never a title that matches anything.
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
    else if (/^#\s+[\w./-]+\.(?:spec|test)\.\w+ › /.test(l)) left.push(entry(l.slice(1).trim(), i + 1));
  });
  return { listed, left };
}

interface Title { line: number; text: string }

const LITERAL = /(['"])((?:\\.|(?!\1).)*)\1/;
const unescaped = (s: string) => s.replace(/\\(.)/g, '$1');

/** The first literal of each row of the array that starts at `lines[at]` after `= ` or `of `: `['a', 'b']` on that line, or one row a line, up to `];`. */
function rows(lines: string[], at: number, from: string): string[] {
  const start = lines[at].slice(lines[at].indexOf(from) + from.length);
  const oneLine = /^\[((?:\s*(['"])(?:\\.|(?!\2).)*\2\s*,?)+)\]/.exec(start);
  if (oneLine) return [...oneLine[1].matchAll(new RegExp(LITERAL, 'g'))].map(m => unescaped(m[2]));
  if (start.trim() !== '[') throw new Error(`line ${at + 1}: a table this check does not read`);
  const out: string[] = [];
  for (let i = at + 1; ; i++) {
    if (i === lines.length) throw new Error(`line ${at + 1}: the table does not end`);
    if (/^\];?$/.test(lines[i])) return out;
    if (/^\s*(?:\/\/|$)/.test(lines[i])) continue;
    const m = /^\s*(\[|\{ name: )?(['"])((?:\\.|(?!\2).)*)\2(.*),$/.exec(lines[i]);
    if (!m) throw new Error(`line ${i + 1}: a row that does not start with a literal`);
    if (m[1] ? /[\]}]\s*,\s*[[{]/.test(m[4]) : m[4]) throw new Error(`line ${i + 1}: more than one row on a line`);
    out.push(unescaped(m[3]));
  }
}

/** What `${expr}` in a title at `lines[at]` stands for: the variable of a loop around it, over a table of literals. */
function values(lines: string[], at: number, expr: string): string[] {
  let indent = /^\s*/.exec(lines[at])![0].length;
  for (let i = at - 1; i >= 0 && indent > 0; i--) {
    const own = /^\s*/.exec(lines[i])![0].length;
    if (own === indent && /^\s*if\b/.test(lines[i])) throw new Error(`line ${i + 1}: a condition in the loop that makes a title`);
    if (!lines[i].trim() || own >= indent) continue;
    indent = own;
    // for (const theme of THEMES), for (const [name, path] of PAGES), for (const c of PAGES) with ${c.name}
    const loop = /^\s*for \(const (?:\[(\w+)[^\]]*\]|(\w+)) of (\w+|\[.*\](?: as const)?)\) \{$/.exec(lines[i]);
    if (!loop) break;
    if (expr !== (loop[1] ?? loop[2]) && expr !== `${loop[2]}.name`) continue;
    if (loop[3].startsWith('[')) return rows(lines, i, ' of ');
    const table = lines.findIndex(l => new RegExp(`^const ${loop[3]}\\b.* = \\[`).test(l));
    if (table < 0) throw new Error(`line ${at + 1}: no table ${loop[3]} in the file`);
    return rows(lines, table, ' = ');
  }
  throw new Error(`line ${at + 1}: \${${expr}} is not the variable of a loop this check reads`);
}

/** The titles of the tests a spec file declares, `test('…'` or test(`…${x}…` at the start of a line; a template gives each title it makes. */
function titles(text: string): Title[] {
  const out: Title[] = [];
  const lines = text.split('\n');
  lines.forEach((l, i) => {
    if (/(?<![.\w])test\.describe\b/.test(l)) throw new Error(`line ${i + 1}: test.describe: a title under it has a path this check does not read`);
    // test.skip(condition, reason) inside a test declares none.
    const call = /(?<![.\w])test(?:\.(?:only|fixme|skip|fail))?\((?=\s*(['"`]?))/.exec(l);
    if (!call || (!call[1] && !call[0].startsWith('test(')) || /^\s*\/\//.test(l)) return;
    const m = /^\s*test(?:\.\w+)?\((['"`])((?:\\.|(?!\1).)*)\1/.exec(l);
    if (!m) throw new Error(`line ${i + 1}: the title of a test is not a literal at the start of its line`);
    let made = [''];
    for (const [k, part] of (m[1] === '`' ? m[2].split(/\$\{([^}]*)\}/) : [m[2]]).entries()) {
      const next = k % 2 ? values(lines, i, part) : [unescaped(part)];
      made = made.flatMap(t => next.map(v => t + v));
    }
    out.push(...made.map(title => ({ line: i + 1, text: title })));
  });
  return out;
}

/** What is wrong with a list, for the spec files `specs` (name → text). */
function problems(text: string, specs: Map<string, string>): string[] {
  const out: string[] = [];
  const { listed, left } = readList(text);
  // A file listed whole needs no title read; one named title by title needs every title.
  const byTitle = new Set([...listed, ...left].filter(e => e.title !== undefined).map(e => e.file));
  const whole = new Set([...listed, ...left].filter(e => e.title === undefined).map(e => e.file));
  const declared = new Map([...specs].map(([file, source]) => {
    if (whole.has(file) && !byTitle.has(file)) return [file, []];
    try {
      return [file, titles(source)];
    } catch (e) {
      throw new Error(`atlas/e2e/${file}: ${(e as Error).message}`, { cause: e });
    }
  }));
  const projects = new Set((playwright.projects ?? []).map(p => p.name));
  for (const e of [...listed, ...left]) {
    const tests = declared.get(e.file);
    if (e.project !== undefined && !projects.has(e.project)) out.push(`${show(e)}: no such project`);
    if (!tests) out.push(`${show(e)}: no such spec file in atlas/e2e`);
    else if (e.title !== undefined && !tests.some(t => t.text === e.title)) out.push(`${show(e)}: no test of the file has this title`);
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
      if (!of.some(e => e.title === t.text)) out.push(`atlas/e2e/${file}:${t.line} "${t.text}": neither listed nor named in the comment at the end of ${LIST}`);
    }
  }
  return out;
}

// Playwright's default testMatch, in every folder under e2e/.
const specs = new Map(readdirSync(E2E, { recursive: true, encoding: 'utf8' }).filter(f => /\.(?:spec|test)\.[cm]?[jt]sx?$/.test(f)).sort()
  .map(f => [f, readFileSync(join(E2E, f), 'utf8')]));

describe('the end-to-end cases CI runs', () => {
  it('every line of e2e/ci.txt names a case once, and every test of the spec files is listed or named as left out', () => {
    expect(specs.size).toBeGreaterThan(0);
    expect(problems(readFileSync(join(ROOT, LIST), 'utf8'), specs)).toEqual([]);
  });

  it('finds what is wrong with a list', () => {
    const made = new Map([
      ['a.spec.ts', "const THEMES = ['light', 'dark'] as const;\ntest('one', async () => {});\nfor (const theme of THEMES) {\n  test(`two (${theme})`, async () => {});\n}\ntest(\"it’s \\\"three\\\"\", async () => {});\n"],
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
      'a.spec.ts:2 "one": neither listed nor named in the comment at the end of list',
      'a.spec.ts:4 "two (light)": neither listed nor named in the comment at the end of list',
      'a.spec.ts:4 "two (dark)": neither listed nor named in the comment at the end of list',
      'a.spec.ts:6 "it’s "three"": neither listed nor named in the comment at the end of list',
    ]);
  });

  it('reads the titles a template makes from the table its loop goes through', () => {
    const file = (...pages: string[]) => new Map([['p.spec.ts', [
      "const THEMES = ['light', 'dark'] as const;", 'const PAGES: [name: string, path: string][] = [', ...pages.map(p => `  ['${p}', entityPath('x')],`), '];',
      'for (const theme of THEMES) {', '  for (const [name, path] of PAGES) {', '    test(`${name} renders (${theme})`, async () => {', "      test.skip(!path, 'why');", '    });', '  }', '}',
    ].join('\n')]]);
    const check = (made: Map<string, string>, ...lines: string[]) => problems(lines.map(l => `p.spec.ts › ${l}`).join('\n'), made).map(p => p.replaceAll(LIST, 'list').replaceAll('atlas/e2e/', ''));
    expect(check(file('home'), 'home renders (light)', 'home renders (dark)')).toEqual([]);
    // A name written wrong in the list, and a page added to the table but not to the list.
    expect(check(file('home'), 'hoem renders (light)', 'home renders (dark)')).toEqual([
      'list:1 p.spec.ts › hoem renders (light): no test of the file has this title',
      'p.spec.ts:7 "home renders (light)": neither listed nor named in the comment at the end of list',
    ]);
    expect(check(file('home', 'new'), 'home renders (light)', 'home renders (dark)')).toEqual([
      'p.spec.ts:8 "new renders (light)": neither listed nor named in the comment at the end of list',
      'p.spec.ts:8 "new renders (dark)": neither listed nor named in the comment at the end of list',
    ]);
    const one = (...lines: string[]) => new Map([['p.spec.ts', lines.join('\n')]]);
    expect(check(one("for (const path of ['/a', '/b']) {", '  test(`list ${path}`, async () => {});', '}'), 'list /a', 'list /b')).toEqual([]);
    expect(check(one('const PAGES: P[] = [', "  { name: 'x', id: '1' },", '];', 'for (const c of PAGES) {', '  test(`${c.name} renders`, async () => {});', '}'), 'x renders')).toEqual([]);
    // Skipped by its title: declared all the same.
    expect(check(one("test('a', f);", "test.skip('b', f);"), 'a')).toEqual(['p.spec.ts:2 "b": neither listed nor named in the comment at the end of list']);
    // What it cannot read is an error.
    expect(() => check(one('for (const x of names()) {', '  test(`${x} renders`, f);', '}'), 'a')).toThrow('atlas/e2e/p.spec.ts: line 2: ${x} is not the variable of a loop this check reads');
    expect(() => check(one('const PAGES = [', '  ...MORE,', '];', 'for (const [name] of PAGES) {', '  test(`${name}`, f);', '}'), 'a')).toThrow('atlas/e2e/p.spec.ts: line 2: a row that does not start with a literal');
    expect(() => check(one('const PAGES = [', "  ['a', '/a'], ['b', '/b'],", '];', 'for (const [name] of PAGES) {', '  test(`${name}`, f);', '}'), 'a')).toThrow('line 2: more than one row on a line');
    expect(() => check(one('const PAGES = [', "  'a', 'b',", '];', 'for (const p of PAGES) {', '  test(`${p}`, f);', '}'), 'a')).toThrow('line 2: more than one row on a line');
    expect(() => check(one("for (const p of ['a', 'b']) {", "  if (p === 'a') continue;", '  test(`${p}`, f);', '}'), 'b')).toThrow('line 2: a condition in the loop that makes a title');
    expect(() => check(one("for (const p of ['a', 'b']) {", "  if (p === 'b') {", '    test(`${p}`, f);', '  }', '}'), 'b')).toThrow('line 3: ${p} is not the variable of a loop this check reads');
    expect(() => check(one('test(title, f);'), 'a')).toThrow('line 1: the title of a test is not a literal at the start of its line');
    expect(() => check(one("test.describe('g', () => {"), 'a')).toThrow('test.describe');
  });

  it('the workflow runs the whole list in shards, and beside them the file that they skip, and the job e2e-smoke passes only when they all do', () => {
    interface Job { name: string; needs?: string | string[]; if?: string; strategy?: { matrix: { shard: number[] } }; steps: { run?: string; env?: Record<string, string> }[] }
    const { cases, whole, smoke, ...others } = (readYaml(readFileSync(join(ROOT, WORKFLOW), 'utf8'), WORKFLOW) as { jobs: Record<string, Job> }).jobs;
    expect(others).toEqual({});
    const shards = cases.strategy!.matrix.shard;
    expect(shards).toEqual(shards.map((_, i) => i + 1));
    const runs = cases.steps.map(s => s.run ?? '').filter(r => r.includes('npm run e2e'));
    expect(runs).toHaveLength(1);
    const args = runs[0].split(' ');
    expect(runs[0].startsWith(`npm run e2e -- --test-list=e2e/ci.txt --shard=\${{ matrix.shard }}/${shards.length} `)).toBe(true);
    // Nothing else that chooses cases: the list does.
    expect(args.filter(a => /^--(?!$)/.test(a)).map(a => a.split('=')[0])).toEqual(['--test-list', '--shard', '--workers', '--reporter']);
    // Where that file is run it does not skip itself; nor does the one that is not in the list.
    const alone = whole.steps.filter(s => s.run?.includes('npm run e2e'));
    expect(alone.map(s => [s.run!.split(' --')[1].trim(), s.env])).toEqual([['e2e/whole.spec.ts e2e/push.spec.ts', { ATLAS_E2E_WHOLE: '1' }]]);
    expect([smoke.name, smoke.needs, smoke.if]).toEqual(['e2e-smoke', ['cases', 'whole'], '${{ always() }}']);
    expect(smoke.steps).toHaveLength(1);
    expect(smoke.steps[0].env).toEqual({ CASES: '${{ needs.cases.result }}', WHOLE: '${{ needs.whole.result }}' });
    expect(smoke.steps[0].run!.trim().split('\n').at(-1)).toBe('test "$CASES $WHOLE" = "success success"');
  });

  it('the fixture bundle is written before the dev server starts', () => {
    const server = playwright.webServer;
    expect(server && !Array.isArray(server) ? server.command : undefined).toMatch(/^npm run -s fixture && npx vite /);
  });
});
