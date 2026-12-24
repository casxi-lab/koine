// Which tests read the checkout's progress/ and plans/ (koine/0.3/A04/T04 D2 (c); ADR-0101 decision 13, line of defence
// (1); design row 11 of the task's start record): ci/checkout-readers.ts on this atlas/, on the list without a row, on
// the checked-in sample tests/fixtures/ci/reconcile-without-seed.txt, on the module list without a row, on small
// invented trees, and the two lists' readers. The invented sources below spell `new URL`, `..` and the like through
// `code()` so that the scan of this very file (it is a test of the real tree too) does not take them for its own.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { checkCheckoutReaders, parseCheckoutAnchors, parseRule, npmScripts, Tree, CHECKOUT_ANCHORS, type Anchor } from '../../ci/checkout-readers.ts';
import { checkoutTests, parseCheckoutTests, CHECKOUT_TESTS } from '../../ci/checkout-tests.ts';
import { byCodePoint } from '../../ci/test-shards.ts';

const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const SAMPLE = readFileSync(new URL('../fixtures/ci/reconcile-without-seed.txt', import.meta.url), 'utf8');
const SAMPLE_AT = 'atlas/tests/ledger/reconcile-without-seed.test.ts';

const listed = checkoutTests(ATLAS);
const anchors = parseCheckoutAnchors(readFileSync(path.join(ATLAS, CHECKOUT_ANCHORS), 'utf8'));
const scripts = npmScripts(readFileSync(path.join(ATLAS, 'package.json'), 'utf8'));
const real = Tree.ofDisk(path.resolve(ATLAS));

/** An invented tree of `files`. */
function invented(files: Record<string, string>): Tree {
  return new Tree(Object.keys(files).sort(byCodePoint), p => files[p]);
}

/** `s` with `NEW_URL(` for `new URL(`, `‹URL›` for `URL`, `‹..›` for `..` and `‹cwd›` for `cwd`. */
function code(s: string): string {
  return s.replaceAll('NEW_URL(', 'new URL(').replaceAll('‹URL›', 'URL').replaceAll('‹..›', '..').replaceAll('‹cwd›', 'cwd');
}

describe('the readers of the checkout (koine/0.3/A04/T04 D2 (c))', () => {
  it('on this atlas/: no problem; the reported test files are the list, the anchored modules the module list', () => {
    const r = checkCheckoutReaders(real, listed, anchors, scripts);
    expect(r.problems).toEqual([]);
    expect([...r.reported.keys()].sort(byCodePoint)).toEqual(listed.map(f => `atlas/${f}`));
    expect([...r.anchored.keys()]).toEqual(anchors.map(a => a.module));
    // the starts of the test service with --reconcile pass --seed (design row 12)
    const reconcile = r.calls.filter(c => c.module === 'ledger/test-service.ts' && c.why.startsWith('--reconcile'));
    expect(reconcile.length).toBeGreaterThanOrEqual(2);
    expect(reconcile.every(c => c.ok && c.why === '--reconcile with --seed')).toBe(true);
  });

  it('the list without one row reports exactly that file', () => {
    for (const f of listed) {
      const r = checkCheckoutReaders(real, listed.filter(x => x !== f), anchors, scripts);
      expect(r.problems, f).toHaveLength(1);
      expect(r.problems[0].startsWith(`${f} reads the checkout's progress/ or plans/`), r.problems[0]).toBe(true);
      expect(r.problems[0]).toContain(`is not in ${CHECKOUT_TESTS}`);
    }
  });

  it('the sample starting the test service with --reconcile and without --seed is reported once; with --seed it is not', () => {
    const line = SAMPLE.slice(0, SAMPLE.indexOf('spawn(TSX')).split('\n').length;
    const without = checkCheckoutReaders(real.with({ [SAMPLE_AT]: SAMPLE }), listed, anchors, scripts);
    expect(without.problems).toEqual([
      `tests/ledger/reconcile-without-seed.test.ts:${line} calls ledger/test-service.ts (cli) against its rule: --reconcile without --seed`,
    ]);
    const seeded = SAMPLE.replace(`'--reconcile']`, `'--reconcile', '--seed', SEED]`);
    expect(seeded).not.toBe(SAMPLE);
    expect(checkCheckoutReaders(real.with({ [SAMPLE_AT]: seeded }), listed, anchors, scripts).problems).toEqual([]);
  });

  it('the module list without one row reports that module; a row for a module not anchored is reported', () => {
    for (const a of anchors) {
      const r = checkCheckoutReaders(real, listed, anchors.filter(x => x !== a), scripts);
      expect(r.problems, a.module).toHaveLength(1);
      expect(r.problems[0]).toMatch(new RegExp(`^${a.module.replaceAll('.', '\\.')} is anchored at the checkout's top level \\(:\\d+(?:, :\\d+)*\\) and is not in ci/checkout-anchors\\.tsv$`));
    }
    const extra: Anchor = { module: 'lib/invented.ts', defaultReads: false, rule: 'invented' };
    expect(checkCheckoutReaders(real, listed, [...anchors, extra], scripts).problems).toEqual([
      'lib/invented.ts is in ci/checkout-anchors.tsv and is not anchored at the checkout\'s top level',
    ]);
  });
});

describe('the test side on invented trees', () => {
  const top = code(`import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPEC } from '../../lib/pages.ts';
const ROOT = fileURLToPath(NEW_URL('‹..›/‹..›/‹..›', import.meta.url));
const ATLAS = fileURLToPath(NEW_URL('‹..›/‹..›', import.meta.url));
`);
  // the reviewer's probe (koine#1308 review 1): the 15 ways that were missed, then its controls; one Python way, from
  // the working directory with `.parent`, reaches the top level with `.parent.parent` (atlas/deploy's tests run there)
  const cases: [string, string, string[]][] = [
    ['a literal suffix under progress/', `readFileSync(path.join(ROOT, 'progress', 'README.md'), 'utf8');`, ['w']],
    ['a literal suffix elsewhere', `readFileSync(path.join(ROOT, 'docs', 'a.md'), 'utf8');`, []],
    ['a constant of the file', `const PAGE = 'plans/koine.md';\nreadFileSync(path.join(ROOT, PAGE), 'utf8');`, ['w']],
    ['a constant imported from atlas/', `readFileSync(path.join(ROOT, SPEC), 'utf8');`, ['w']],
    ['a suffix that does not resolve', `readFileSync(path.join(ROOT, process.env.PAGE ?? ''), 'utf8');`, ['n']],
    ['the top level listed', `readdirSync(ROOT);`, ['d']],
    ['a helper called with values that resolve', `const page = (p: string) => readFileSync(path.join(ROOT, p), 'utf8');\npage('docs/a.md');\npage('plans/x.md');`, ['w']],
    ['a ../ literal leaving atlas/', code(`const p = '‹..›/progress/a.md';`), ['w']],
    ['a ../ literal elsewhere', code(`const p = '‹..›/docs/a.md';`), []],
    ['a child process at the top level running a script of atlas/ without the working directory',
      code(`spawnSync(process.execPath, ['atlas/scripts/run.ts', '--out', '/x'], { ‹cwd›: '‹..›' });`), []],
    ['a child process at the top level running a script that reads the working directory',
      code(`spawnSync(process.execPath, ['atlas/scripts/cwd.ts'], { ‹cwd›: '‹..›' });`), ['c']],
    ['missed before: a template of a location other than the top level', code('readFileSync(`${ATLAS}/‹..›/progress/README.md`, "utf8");'), ['w']],
    ['missed before: a concatenation of a location other than the top level', code("readFileSync(ATLAS + '/‹..›/progress/README.md', 'utf8');"), ['w']],
    ['missed before: path.join from __dirname', code(`readFileSync(path.join(__dirname, '‹..›/‹..›/‹..›/progress/README.md'), 'utf8');`), ['w']],
    ['missed before: path.resolve of relative literals, from atlas/', code(`readFileSync(path.resolve('‹..›', 'progress', 'README.md'), 'utf8');`), ['w']],
    ['missed before: resolve of one relative literal, from atlas/', code(`readFileSync(resolve('‹..›/progress/README.md'), 'utf8');`), ['w']],
    ['missed before: a ../ literal in backticks', code('readFileSync(`‹..›/progress/README.md`, "utf8");'), ['w']],
    ['missed before: a child process whose cwd is the top level written inline', code(`execFileSync('git', ['ls-files', 'progress'], { ‹cwd›: join(ATLAS, '‹..›') });`), ['c']],
    ['missed before: a spread literal array among the arguments', code(`readFileSync(join(ATLAS, ...['‹..›', 'progress', 'README.md']), 'utf8');`), ['w']],
    ['missed before: a static import from plans/', code(`import page from '‹..›/‹..›/‹..›/plans/koine.md?raw';\nvoid page;`), ['w']],
    ['missed before: a dynamic import from progress/', code(`await import('‹..›/‹..›/‹..›/progress/data/x.json');`), ['w']],
    ['missed before: join with a base that does not resolve, then ‹..› and progress', code(`const base = process.env.X ?? ATLAS;\nreadFileSync(join(base, '‹..›', 'progress', 'README.md'), 'utf8');`), ['w']],
    ['control: join from atlas/ up into progress/', code(`readFileSync(path.join(ATLAS, '‹..›', 'progress', 'README.md'), 'utf8');`), ['w']],
    ['control: new URL into progress/', code(`readFileSync(NEW_URL('‹..›/‹..›/‹..›/progress/README.md', import.meta.url), 'utf8');`), ['w']],
    ['control: a template of the top level', 'readFileSync(`${ROOT}/progress/README.md`, "utf8");', ['w']],
    ['control: a concatenation of the top level', `readFileSync(ROOT + '/plans/x.md', 'utf8');`, ['bare', 'w']],
    ['control: join from the working directory up into progress/', code(`readFileSync(path.join(process.cwd(), '‹..›', 'progress', 'README.md'), 'utf8');`), ['w']],
    ['control: a child process of git whose cwd is ‹..›', code(`spawnSync('git', ['ls-files', 'progress'], { ‹cwd›: '‹..›' });`), ['c']],
    ['control: readdirSync of plans/', code(`readdirSync(path.join(ATLAS, '‹..›', 'plans'));`), ['w']],
    ['control: a constant ../ literal joined to atlas/', code(`const rel = Math.random() > 2 ? '‹..›/progress' : 'x';\nreadFileSync(path.join(ATLAS, rel, 'README.md'), 'utf8');`), ['w']],
    ['control: join from atlas/ up into docs/, not the white list', code(`readFileSync(path.join(ATLAS, '‹..›', 'docs', 'a.md'), 'utf8');`), []],
    // the verifier's probe (koine#1308 verify 1): the ways of row 11 still missed, each written so that the reading of
    // a base that does not resolve (below) would not report it on its own
    ['missed before verify 1: dirname(url.fileURLToPath(import.meta.url)), then a concatenation',
      code(`import * as url from 'node:url';\nconst HERE = path.dirname(url.fileURLToPath(import.meta.url));\nreadFileSync(HERE + '/‹..›/‹..›/‹..›/plans/koine.md', 'utf8');`), ['w']],
    ['missed before verify 1: url.fileURLToPath of a new URL, then a template',
      code(`import * as url from 'node:url';\nconst HERE = url.fileURLToPath(NEW_URL('.', import.meta.url));\nreadFileSync(\`\${HERE}/‹..›/‹..›/‹..›/progress/README.md\`, 'utf8');`), ['w']],
    ['missed before verify 1: a template of import.meta.dirname', code('readFileSync(`${import.meta.dirname}/‹..›/‹..›/‹..›/progress/README.md`, "utf8");'), ['w']],
    ['missed before verify 1: a template of __dirname', code('readFileSync(`${__dirname}/‹..›/‹..›/‹..›/progress/README.md`, "utf8");'), ['w']],
    ['missed before verify 1: a template of dirname(fileURLToPath(import.meta.url))',
      code('readFileSync(`${path.dirname(fileURLToPath(import.meta.url))}/‹..›/‹..›/‹..›/plans/koine.md`, "utf8");'), ['w']],
    ['control: a template of import.meta.dirname that stays in atlas/', code('readFileSync(`${import.meta.dirname}/‹..›/‹..›/progress/README.md`, "utf8");'), []],
    // a base that does not resolve: one or more ‹..› followed by progress/ or plans/ is the white list at any depth
    ['a base that does not resolve, one ‹..› then plans/ (one literal)', code(`readFileSync(resolve(here(), '‹..›/plans/x.md'), 'utf8');`), ['w']],
    ['a base that does not resolve, two ‹..› then plans/', code(`readFileSync(join(here(), '‹..›', '‹..›', 'plans', 'x.md'), 'utf8');`), ['w']],
    ['a base that does not resolve, three ‹..› then progress/', code(`readFileSync(join(here(), '‹..›', '‹..›', '‹..›', 'progress', 'a.md'), 'utf8');`), ['w']],
    ['control: a base that does not resolve, ‹..› then docs/', code(`readFileSync(join(here(), '‹..›', '‹..›', 'docs', 'a.md'), 'utf8');`), []],
    ['control: a base that does not resolve, a/‹..›/progress stays below it', code(`readFileSync(join(here(), 'a', '‹..›', 'progress', 'a.md'), 'utf8');`), []],
    // the verifier's probe (koine#1308 verify 2): (a) a template whose value is the top level, then used as a base
    ['missed before verify 2: a constant holding a template of a name at the top level, then join',
      code('const TOP = `${ATLAS}/‹..›`;\nreadFileSync(join(TOP, "progress", "a.md"), "utf8");'), ['w']],
    ['missed before verify 2: readdirSync of a template of a name at the top level', code('readdirSync(`${ATLAS}/‹..›`);'), ['d']],
    ['missed before verify 2: join from a template of a name at the top level', code('readdirSync(join(`${ATLAS}/‹..›`, "plans"));'), ['w']],
    ['missed before verify 2: a child process whose cwd is a template of a name at the top level',
      code('spawnSync("git", ["ls-files", "progress"], { ‹cwd›: `${ATLAS}/‹..›` });'), ['c']],
    ['missed before verify 2: a constant holding a template of import.meta.dirname at the top level, then join',
      code('const TOP = `${import.meta.dirname}/‹..›/‹..›/‹..›`;\nreadFileSync(join(TOP, "progress", "a.md"), "utf8");'), ['w']],
    ['missed before verify 2: join from a template of import.meta.dirname at the top level',
      code('readFileSync(join(`${import.meta.dirname}/‹..›/‹..›/‹..›`, "progress", "a.md"), "utf8");'), ['w']],
    ['control: join from a template of a name that stays in atlas/', code('readFileSync(join(`${ATLAS}/fixtures`, "progress.json"), "utf8");'), []],
    ['control: join from a template of a name above the checkout', code('readFileSync(join(`${ATLAS}/‹..›/‹..›`, "progress", "a.md"), "utf8");'), []],
    // (c) a base in atlas/ and a template suffix that leaves it with ‹..›/; and a ‹..›/ template read from atlas/
    ['missed before verify 2: a template suffix leaving atlas/ for progress/',
      code('const f = (): string => (Math.random() > 2 ? "a" : "b");\nreadFileSync(join(ATLAS, `‹..›/progress/${f()}.md`), "utf8");'), ['w']],
    ['missed before verify 2: a template suffix leaving atlas/ for the top level, the rest unresolved',
      code('const f = (): string => (Math.random() > 2 ? "a" : "b");\nreadFileSync(join(ATLAS, `‹..›/${f()}`), "utf8");'), ['n']],
    ['missed before verify 2: a template suffix after import.meta.dirname with a literal substitution',
      code('readFileSync(join(import.meta.dirname, `‹..›/‹..›/‹..›/${"progress"}/a.md`), "utf8");'), ['w']],
    ['missed before verify 2: a ‹..›/ template with a substitution, read from atlas/',
      code('const f = (): string => (Math.random() > 2 ? "a" : "b");\nreadFileSync(`‹..›/plans/${f()}.md`, "utf8");'), ['w']],
    ['missed before verify 2: a dynamic import of a ‹..›/ template into progress/',
      code('const f = (): string => (Math.random() > 2 ? "a" : "b");\nawait import(`‹..›/‹..›/‹..›/progress/data/${f()}.json`);'), ['w']],
    ['control: a template suffix that stays in atlas/',
      code('const f = (): string => (Math.random() > 2 ? "a" : "b");\nreadFileSync(join(ATLAS, `fixtures/${f()}.json`), "utf8");'), []],
    ['control: a template suffix that leaves the checkout',
      code('const f = (): string => (Math.random() > 2 ? "a" : "b");\nreadFileSync(join(ATLAS, `‹..›/‹..›/progress/${f()}.md`), "utf8");'), []],
    ['control: a ‹..›/ template with a substitution into docs/, read from atlas/',
      code('const f = (): string => (Math.random() > 2 ? "a" : "b");\nreadFileSync(`‹..›/docs/${f()}.md`, "utf8");'), []],
    // found while fixing verify 2 (koine#1308): calls written as members; a listing first
    ['missed before verify 3: fs.readdirSync of the top level', `import * as fs from 'node:fs';\nfs.readdirSync(ROOT);`, ['d']],
    ['missed before verify 3: fs.readdirSync of join(ATLAS, ‹..›)', code(`import * as fs from 'node:fs';\nfs.readdirSync(path.join(ATLAS, '‹..›'));`), ['d']],
    ['missed before verify 3: fs.readdirSync of a template of a name at the top level', code('import * as fs from "node:fs";\nfs.readdirSync(`${ATLAS}/‹..›`);'), ['d']],
    ['missed before verify 3: require(\'node:fs\').readdirSync of the top level', `require('node:fs').readdirSync(ROOT);`, ['d']],
    ['missed before verify 3: fsp.readdir of the top level', `import * as fsp from 'node:fs/promises';\nawait fsp.readdir(ROOT);`, ['d']],
    ['missed before verify 3: fs.promises.readdir of the top level', `import * as fs from 'node:fs';\nawait fs.promises.readdir(ROOT);`, ['d']],
    ['missed before verify 3: readdir of node:fs/promises of the top level', `import { readdir } from 'node:fs/promises';\nawait readdir(ROOT);`, ['d']],
    ['control: fs.readdirSync that stays in atlas/', `import * as fs from 'node:fs';\nfs.readdirSync(path.join(ATLAS, 'fixtures'));`, []],
    // a child process started as a member: the call around the cwd is judged, not the bare one before it
    ['missed before verify 3: cp.spawnSync of git at the top level after a bare spawnSync of a script of atlas/',
      code(`import * as cp from 'node:child_process';\nspawnSync(process.execPath, ['atlas/scripts/run.ts', '--out', '/x'], { ‹cwd›: '‹..›' });\ncp.spawnSync('git', ['ls-files', 'progress'], { ‹cwd›: '‹..›' });`), ['c']],
    ['missed before verify 3: cp.spawnSync of a script of atlas/ at the top level is judged by its arguments',
      code(`import * as cp from 'node:child_process';\ncp.spawnSync(process.execPath, ['atlas/scripts/run.ts', '--out', '/x'], { ‹cwd›: '‹..›' });`), []],
    // a location through fs.realpathSync, another name of node:url, new url.URL
    ['missed before verify 3: fs.realpathSync of a new URL at the top level, then join',
      code(`import * as fs from 'node:fs';\nconst REAL = fs.realpathSync(NEW_URL('‹..›/‹..›/‹..›', import.meta.url));\nreadFileSync(path.join(REAL, 'progress', 'a.md'), 'utf8');`), ['w']],
    ['missed before verify 3: fs.realpathSync.native of a new URL at the top level, then join',
      code(`import * as fs from 'node:fs';\nconst REAL = fs.realpathSync.native(NEW_URL('‹..›/‹..›/‹..›', import.meta.url));\nreadFileSync(path.join(REAL, 'plans', 'x.md'), 'utf8');`), ['w']],
    ['missed before verify 3: dirname of fileURLToPath of node:url under another name, then a concatenation',
      code(`import * as nodeUrl from 'node:url';\nconst HERE = path.dirname(nodeUrl.fileURLToPath(import.meta.url));\nreadFileSync(HERE + '/‹..›/‹..›/‹..›/plans/x.md', 'utf8');`), ['w']],
    ['missed before verify 3: new url.URL into progress/',
      code(`import * as url from 'node:url';\nreadFileSync(new url.‹URL›('‹..›/‹..›/‹..›/progress/a.md', import.meta.url), 'utf8');`), ['w']],
    // join of the path module under another name; the top level given to any other call is used otherwise
    ['missed before verify 3: join of the path module imported under another name',
      code(`import * as nodePath from 'node:path';\nreadFileSync(nodePath.join(ATLAS, '‹..›', 'progress', 'a.md'), 'utf8');`), ['w']],
    ['missed before verify 3: join of the path module required under another name',
      `const pth = require('node:path');\nreadFileSync(pth.join(ROOT, 'plans', 'x.md'), 'utf8');`, ['w']],
    ['missed before verify 3: join of posix imported under another name',
      `import { posix as pp } from 'node:path';\nreadFileSync(pp.join(ROOT, 'progress', 'a.md'), 'utf8');`, ['w']],
    ['missed before verify 3: join of require(\'node:path\')',
      code(`readFileSync(require('node:path').join(ATLAS, '‹..›', 'plans', 'x.md'), 'utf8');`), ['w']],
    ['missed before verify 3: the top level given to a join of another library is used otherwise',
      `import * as pathe from 'pathe';\nreadFileSync(pathe.join(ROOT, 'progress', 'a.md'), 'utf8');`, ['bare']],
    ['control: an array join is not the path module', `const s = ['a', 'b'].join('/');\nreadFileSync(path.join(ATLAS, s), 'utf8');`, []],
    ['control: join of the path module under another name that stays in atlas/',
      `import * as nodePath from 'node:path';\nreadFileSync(nodePath.join(ATLAS, 'fixtures', 'a.json'), 'utf8');`, []],
    // the verifier's probe (koine#1308 verify 3): (a) an expression, not a name, holding a location, then + '…'
    ['missed before verify 4: import.meta.dirname + a ‹..›/ literal into progress/', code(`readFileSync(import.meta.dirname + '/‹..›/‹..›/‹..›/progress/a.md', 'utf8');`), ['w']],
    ['missed before verify 4: __dirname + a ‹..›/ literal into plans/', code(`readFileSync(__dirname + '/‹..›/‹..›/‹..›/plans/x.md', 'utf8');`), ['w']],
    ['missed before verify 4: dirname(fileURLToPath(import.meta.url)) + a ‹..›/ literal',
      code(`readFileSync(path.dirname(fileURLToPath(import.meta.url)) + '/‹..›/‹..›/‹..›/progress/a.md', 'utf8');`), ['w']],
    ['missed before verify 4: process.cwd() + a ‹..›/ literal into progress/', code(`readFileSync(process.cwd() + '/‹..›/progress/a.md', 'utf8');`), ['w']],
    ['missed before verify 4: fs.readdirSync of process.cwd() + ‹..›', code(`import * as fs from 'node:fs';\nfs.readdirSync(process.cwd() + '/‹..›');`), ['d']],
    ['missed before verify 4: a constant holding import.meta.dirname + ‹..› at the top level, then join',
      code(`const TOP = import.meta.dirname + '/‹..›/‹..›/‹..›';\nreadFileSync(join(TOP, 'progress', 'a.md'), 'utf8');`), ['w']],
    ['missed before verify 4: a name holding a location + two literals, read as one suffix', code(`readFileSync(ATLAS + '/‹..›' + '/progress/a.md', 'utf8');`), ['w']],
    ['control: import.meta.dirname + a ‹..›/ literal that stays in atlas/', code(`readFileSync(import.meta.dirname + '/‹..›/fixtures/a.json', 'utf8');`), []],
    // (b) a new URL whose base is a URL holding a location (inside it when it ends with /, else next to it) or a path
    ['missed before verify 4: new URL of a ‹..›/ literal and a URL constant into progress/',
      code(`const ATLAS_URL = NEW_URL('‹..›/‹..›/', import.meta.url);\nreadFileSync(NEW_URL('‹..›/progress/a.md', ATLAS_URL), 'utf8');`), ['w']],
    ['missed before verify 4: new URL of a ‹..›/ literal and a nested new URL into plans/',
      code(`readFileSync(NEW_URL('‹..›/plans/x.md', NEW_URL('‹..›/‹..›/', import.meta.url)), 'utf8');`), ['w']],
    ['missed before verify 4: new URL of URL constants in a chain into progress/',
      code(`const ATLAS_URL = NEW_URL('‹..›/‹..›/', import.meta.url);\nconst P = NEW_URL('‹..›/progress/', ATLAS_URL);\nreadFileSync(NEW_URL('a.md', P), 'utf8');`), ['w']],
    ['missed before verify 4: new URL next to a URL constant of a file (no trailing /), with .href',
      code(`const PKG = NEW_URL('‹..›/‹..›/package.json', import.meta.url);\nreadFileSync(NEW_URL('‹..›/plans/x.md', PKG.href), 'utf8');`), ['w']],
    ['missed before verify 4: new URL of a ‹..›/ literal and a path holding a location, read both ways',
      code(`readFileSync(NEW_URL('‹..›/progress/a.md', ATLAS), 'utf8');`), ['w']],
    ['missed before verify 4: new URL of a ‹..›/ literal and a base that does not resolve, read from atlas/',
      code(`readFileSync(NEW_URL('‹..›/progress/a.md', process.env.BASE), 'utf8');`), ['w']],
    ['control: new URL of a URL constant that stays in atlas/',
      code(`const ATLAS_URL = NEW_URL('‹..›/‹..›/', import.meta.url);\nreadFileSync(NEW_URL('fixtures/a.json', ATLAS_URL), 'utf8');`), []],
    ['control: new URL next to a URL constant of a file, into docs/',
      code(`const PKG = NEW_URL('‹..›/‹..›/package.json', import.meta.url);\nreadFileSync(NEW_URL('‹..›/docs/x.md', PKG), 'utf8');`), []],
    // (c) functions under another name: imported, destructured or assigned
    ['missed before verify 4: join imported under another name',
      code(`import { join as pjoin } from 'node:path';\nreadFileSync(pjoin(ATLAS, '‹..›', 'progress', 'a.md'), 'utf8');`), ['w']],
    ['missed before verify 4: a constant of join under another name at the top level, then the same join',
      code(`import { join as pjoin } from 'node:path';\nconst TOP = pjoin(import.meta.dirname, '‹..›', '‹..›', '‹..›');\nreadFileSync(pjoin(TOP, 'plans', 'x.md'), 'utf8');`), ['w']],
    ['missed before verify 4: resolve imported under another name, then a concatenation of the top level',
      code(`import { resolve as r } from 'node:path';\nconst TOP = r(ATLAS, '‹..›');\nreadFileSync(TOP + '/plans/x.md', 'utf8');`), ['bare', 'w']],
    ['missed before verify 4: fileURLToPath imported under another name',
      code(`import { fileURLToPath as toPath } from 'node:url';\nconst TOP = toPath(NEW_URL('‹..›/‹..›/‹..›', import.meta.url));\nreadFileSync(path.join(TOP, 'progress', 'a.md'), 'utf8');`), ['w']],
    ['missed before verify 4: realpathSync imported under another name',
      code(`import { realpathSync as real } from 'node:fs';\nconst TOP = real(NEW_URL('‹..›/‹..›/‹..›', import.meta.url));\nreadFileSync(path.join(TOP, 'plans', 'x.md'), 'utf8');`), ['w']],
    ['missed before verify 4: join destructured from path under another name',
      code(`const { join: pj } = path;\nreadFileSync(pj(ATLAS, '‹..›', 'plans', 'x.md'), 'utf8');`), ['w']],
    ['missed before verify 4: join destructured from await import(\'node:path\') under another name',
      code(`const { join: pj } = await import('node:path');\nreadFileSync(pj(ATLAS, '‹..›', 'progress', 'a.md'), 'utf8');`), ['w']],
    ['missed before verify 4: join assigned to another name',
      code(`const pj = path.join;\nreadFileSync(pj(ATLAS, '‹..›', 'progress', 'a.md'), 'utf8');`), ['w']],
    ['missed before verify 4: join of await import(\'node:path\') held by a name',
      code(`const p2 = await import('node:path');\nreadFileSync(p2.join(ATLAS, '‹..›', 'progress', 'a.md'), 'utf8');`), ['w']],
    ['missed before verify 4: readdirSync destructured from fs under another name',
      code(`import * as fs from 'node:fs';\nconst { readdirSync: ls } = fs;\nls(path.join(ATLAS, '‹..›'));`), ['d']],
    ['missed before verify 4: readdir of node:fs/promises imported under another name',
      code(`import { readdir as rd } from 'node:fs/promises';\nawait rd(path.join(ATLAS, '‹..›'));`), ['d']],
    ['control: join imported under another name that stays in atlas/',
      `import { join as pjoin } from 'node:path';\nreadFileSync(pjoin(ATLAS, 'fixtures', 'a.json'), 'utf8');`, []],
    ['control: join of another library under another name is not the path module',
      code(`import { join as pjoin } from 'pathe';\nreadFileSync(pjoin(ATLAS, '‹..›', 'progress', 'a.md'), 'utf8');`), []],
    // verify 3, low 1: opendirSync and opendir list a directory
    ['missed before verify 4: opendirSync of join(ATLAS, ‹..›)', code(`import { opendirSync } from 'node:fs';\nopendirSync(path.join(ATLAS, '‹..›'));`), ['d']],
    ['missed before verify 4: opendir of a template of a name at the top level', code('import { opendir } from "node:fs/promises";\nawait opendir(`${ATLAS}/‹..›`);'), ['d']],
    ['control: fs.opendirSync that stays in atlas/', `import * as fs from 'node:fs';\nfs.opendirSync(path.join(ATLAS, 'fixtures'));`, []],
    // the verifier's probe (koine#1308 verify 4): (b) a listing of a relative literal, read from atlas/
    ['missed before verify 5: readdirSync of the relative literal ‹..›, read from atlas/', code(`readdirSync('‹..›');`), ['d']],
    ['missed before verify 5: fs.readdirSync of the relative literal ‹..› with options', code(`import * as fs from 'node:fs';\nfs.readdirSync('‹..›', { withFileTypes: true });`), ['d']],
    ['control: readdirSync of a relative literal that stays in atlas/', `readdirSync('fixtures');`, []],
    // (c) a URL base of pathToFileURL, and a template or a group holding a location before +
    ['missed before verify 5: a URL base of pathToFileURL of a location whose literal tail is /',
      code(`import { pathToFileURL } from 'node:url';\nconst R = pathToFileURL(path.join(ATLAS, '‹..›') + '/');\nreadFileSync(NEW_URL('progress/a.md', R), 'utf8');`), ['bare', 'w']],
    ['missed before verify 5: a URL base of pathToFileURL of a template ending with /',
      code('import { pathToFileURL } from "node:url";\nreadFileSync(NEW_URL("progress/a.md", pathToFileURL(`${ATLAS}/‹..›/`)), "utf8");'), ['w']],
    ['missed before verify 5: a URL base of pathToFileURL whose tail is not a literal, read both ways',
      code(`import { pathToFileURL } from 'node:url';\nreadFileSync(NEW_URL('plans/x.md', pathToFileURL(path.join(ATLAS, '‹..›'))), 'utf8');`), ['w']],
    ['missed before verify 5: a template of a name at the top level, then + a literal', code("readFileSync(`${ATLAS}/‹..›` + '/progress/a.md', 'utf8');"), ['w']],
    ['missed before verify 5: a group of a name at the top level, then + a literal', code(`readFileSync((ATLAS + '/‹..›') + '/plans/x.md', 'utf8');`), ['w']],
    ['control: a URL base of pathToFileURL that stays in atlas/',
      code(`import { pathToFileURL } from 'node:url';\nreadFileSync(NEW_URL('a.json', pathToFileURL(path.join(ATLAS, 'fixtures') + '/')), 'utf8');`), []],
    ['control: a group of a name that stays in atlas/, then + a literal', `readFileSync((ATLAS + '/fixtures') + '/a.json', 'utf8');`, []],
    // (e) string constants and + of literals in a suffix and in a URL's place
    ['missed before verify 5: a URL base new URL(<string constant>, import.meta.url), then a suffix',
      code(`const UP = '‹..›/‹..›/‹..›/';\nconst ROOT_URL = NEW_URL(UP, import.meta.url);\nreadFileSync(NEW_URL('progress/a.md', ROOT_URL), 'utf8');`), ['bare', 'w']],
    ['missed before verify 5: fileURLToPath of new URL(<string constant>, import.meta.url), then join',
      code(`const UP = '‹..›/‹..›/‹..›/';\nconst TOP = fileURLToPath(NEW_URL(UP, import.meta.url));\nreadFileSync(path.join(TOP, 'plans', 'x.md'), 'utf8');`), ['w']],
    ['missed before verify 5: new URL of a string constant + a literal, from import.meta.url',
      code(`const UP = '‹..›/‹..›/‹..›/';\nreadFileSync(NEW_URL(UP + 'progress/a.md', import.meta.url), 'utf8');`), ['w']],
    ['missed before verify 5: join with a concatenation of literals among its arguments', code(`readFileSync(path.join(ATLAS, '‹..›' + '/progress', 'a.md'), 'utf8');`), ['w']],
    ['control: new URL of a string constant + a literal that stays in atlas/', code(`const UP = '‹..›/fixtures/';\nreadFileSync(NEW_URL(UP + 'a.json', import.meta.url), 'utf8');`), []],
  ];
  for (const [name, body, want] of cases) {
    it(name, () => {
      const tree = invented({
        'atlas/lib/pages.ts': `export const SPEC = 'progress/spec.md';\n`,
        'atlas/scripts/run.ts': `import { readFileSync } from 'node:fs';\nreadFileSync(process.argv[2], 'utf8');\n`,
        'atlas/scripts/cwd.ts': `import { readFileSync } from 'node:fs';\nreadFileSync(process.cwd() + '/progress/a.md', 'utf8');\n`,
        'atlas/tests/x/a.test.ts': `import { spawnSync } from 'node:child_process';\n${top}${body}\n`,
      });
      const r = checkCheckoutReaders(tree, [], [], new Map());
      expect([...(r.reported.get('atlas/tests/x/a.test.ts') ?? [])].sort(), JSON.stringify(r.locations)).toEqual(want);
      expect(r.problems).toHaveLength(want.length ? 1 : 0);
      expect(checkCheckoutReaders(tree, ['tests/x/a.test.ts'], [], new Map()).problems).toEqual([]);
    });
  }

  const py: [string, string, string[]][] = [
    ['a Python test of atlas/deploy at the top level from __file__', 'from pathlib import Path\nROOT = Path(__file__).resolve().parents[3]\n', ['n']],
    ['missed before: a Python chain from __file__ with / segments', 'from pathlib import Path\nREADME = Path(__file__).resolve().parents[3] / "progress" / "README.md"\nprint(README.read_text())\n', ['n']],
    ['missed before: os.path.join of os.path.dirname(__file__) and segments', 'import os\nP = os.path.join(os.path.dirname(__file__), "..", "..", "..", "progress")\nprint(os.listdir(P))\n', ['n']],
    ['missed before: a Python chain from __file__ used without an assignment', 'from pathlib import Path\nprint(open(Path(__file__).parents[3] / "plans" / "x.md").read())\n', ['n']],
    ['missed before: Path.cwd() with .parent up to the top level', 'from pathlib import Path\nP = Path.cwd().parent.parent / "progress"\nprint(list(P.iterdir()))\n', ['n']],
    ['Path.cwd().parent is atlas/, where atlas/deploy\'s tests run: atlas/progress is not the white list', 'from pathlib import Path\nP = Path.cwd().parent / "progress"\nprint(list(P.iterdir()))\n', []],
    ['control: a constant of the top level with / segments', 'from pathlib import Path\nROOT = Path(__file__).resolve().parents[3]\nprint((ROOT / "plans" / "x.md").read_text())\n', ['n']],
    ['control: a chain from __file__ that stays in atlas/', 'from pathlib import Path\nHERE = Path(__file__).resolve().parent / "fixtures"\nprint(open(HERE / "a.json").read())\n', []],
    // the verifier's probe (koine#1308 verify 1)
    ['missed before verify 1: pathlib.Path(__file__) with / segments', 'import pathlib\nP = pathlib.Path(__file__).parents[3] / "progress"\nprint(list(P.iterdir()))\n', ['n']],
    ['missed before verify 1: pathlib.Path(__file__) used without an assignment', 'import pathlib\nprint(open(pathlib.Path(__file__).resolve().parents[3] / "plans" / "x.md").read())\n', ['n']],
    ['missed before verify 1: PurePath(__file__)', 'from pathlib import PurePath\nP = PurePath(__file__).parents[3] / "progress"\nprint(open(P / "README.md").read())\n', ['n']],
    ['missed before verify 1: PurePosixPath(__file__) used without an assignment', 'from pathlib import PurePosixPath\nprint(open(PurePosixPath(__file__).parents[3] / "plans" / "x.md").read())\n', ['n']],
    ['missed before verify 1: Path(os.path.abspath(__file__))', 'import os\nfrom pathlib import Path\nROOT = Path(os.path.abspath(__file__)).parents[3]\nprint((ROOT / "progress" / "README.md").read_text())\n', ['n']],
    ['missed before verify 1: Path(os.path.realpath(__file__)) with .parent', 'import os\nfrom pathlib import Path\nP = Path(os.path.realpath(__file__)).parent.parent.parent.parent / "plans"\nprint(list(P.iterdir()))\n', ['n']],
    ['missed before verify 1: Path(os.getcwd()) with .parent', 'import os\nfrom pathlib import Path\nP = Path(os.getcwd()).parent.parent / "progress"\nprint(list(P.iterdir()))\n', ['n']],
    ['missed before verify 1: pathlib.Path(os.getcwd()) with .parents[n]', 'import os, pathlib\nP = pathlib.Path(os.getcwd()).parents[1] / "plans"\nprint(list(P.iterdir()))\n', ['n']],
    ['control: pathlib.Path(__file__) that stays in atlas/', 'import pathlib\nP = pathlib.Path(__file__).parents[1] / "fixtures"\nprint(list(P.iterdir()))\n', []],
    // the verifier's probe (koine#1308 verify 2): (b) .absolute(), .resolve(…), Path(os.path.dirname(__file__)) and
    // Path(os.path.abspath(os.getcwd())); a chain above the checkout's top level is out of bounds (verify 2, low 2)
    ['missed before verify 2: Path(__file__).absolute()', 'from pathlib import Path\nP = Path(__file__).absolute().parents[3] / "progress"\nprint(list(P.iterdir()))\n', ['n']],
    ['missed before verify 2: Path(__file__).resolve(strict=True) used without an assignment', 'from pathlib import Path\nprint(open(Path(__file__).resolve(strict=True).parents[3] / "plans" / "x.md").read())\n', ['n']],
    ['missed before verify 2: Path(os.path.dirname(__file__))', 'import os\nfrom pathlib import Path\nP = Path(os.path.dirname(__file__)).parents[2] / "progress"\nprint(list(P.iterdir()))\n', ['n']],
    ['missed before verify 2: Path(os.path.abspath(os.getcwd()))', 'import os\nfrom pathlib import Path\nP = Path(os.path.abspath(os.getcwd())).parent.parent / "plans"\nprint(list(P.iterdir()))\n', ['n']],
    ['missed before verify 2: Path(os.path.realpath(os.getcwd())) used without an assignment', 'import os\nfrom pathlib import Path\nprint(open(Path(os.path.realpath(os.getcwd())).parents[1] / "progress" / "a.md").read())\n', ['n']],
    ['control: Path(os.path.dirname(__file__)) that stays in atlas/', 'import os\nfrom pathlib import Path\nP = Path(os.path.dirname(__file__)).parents[1] / "progress"\nprint(list(P.iterdir()))\n', []],
    ['above the checkout: Path(__file__).resolve().parents[4] / "progress" is not reported', 'from pathlib import Path\nP = Path(__file__).resolve().parents[4] / "progress"\nprint(list(P.iterdir()))\n', []],
    ['above the checkout: Path(__file__) with .parent five times / "progress" is not reported', 'from pathlib import Path\nP = Path(__file__).parent.parent.parent.parent.parent / "progress"\nprint(list(P.iterdir()))\n', []],
    // the verifier's probe (koine#1308 verify 3): (d) .resolve(…) and .absolute() anywhere in a chain
    ['missed before verify 4: .resolve() after .parent', 'from pathlib import Path\nP = Path(__file__).parent.resolve().parents[2] / "progress"\nprint(list(P.iterdir()))\n', ['n']],
    ['missed before verify 4: .resolve() after .parent used without an assignment', 'from pathlib import Path\nprint(list((Path(__file__).parent.resolve().parents[2] / "progress").iterdir()))\n', ['n']],
    ['missed before verify 4: .absolute() between .parent', 'from pathlib import Path\nP = Path(__file__).parent.absolute().parent.parent.parent / "plans"\nprint(list(P.iterdir()))\n', ['n']],
    ['missed before verify 4: Path.cwd() with .resolve() between .parent', 'from pathlib import Path\nP = Path.cwd().parent.resolve().parent / "progress"\nprint(list(P.iterdir()))\n', ['n']],
    ['control: .resolve() after .parent that stays in atlas/', 'from pathlib import Path\nP = Path(__file__).resolve().parent.resolve() / "fixtures"\nprint(list(P.iterdir()))\n', []],
    // the verifier's probe (koine#1308 verify 4): (d) .parent and .parents[n] in any order, .joinpath of literals
    ['missed before verify 5: .parent after .parents[n]', 'from pathlib import Path\nP = Path(__file__).parents[2].parent / "progress"\nprint(list(P.iterdir()))\n', ['n']],
    ['missed before verify 5: .parent after .parents[n] used without an assignment', 'from pathlib import Path\nprint(list((Path(__file__).parents[1].parent.parent / "plans").iterdir()))\n', ['n']],
    ['missed before verify 5: .joinpath of literals used without an assignment', 'from pathlib import Path\nprint(list(Path(__file__).parents[2].joinpath("..", "progress").iterdir()))\n', ['n']],
    ['missed before verify 5: .joinpath of literals, then .parent', 'from pathlib import Path\nP = Path(__file__).parents[2].joinpath("..", "plans", "x").parent\nprint(list(P.iterdir()))\n', ['n']],
    ['control: .joinpath after .parents[n] and .parent that stays in atlas/', 'from pathlib import Path\nP = Path(__file__).parents[1].parent.joinpath("fixtures")\nprint(list(P.iterdir()))\n', []],
  ];
  for (const [name, source, want] of py) {
    it(name, () => {
      const tree = invented({ 'atlas/deploy/tests/test_x.py': source });
      const r = checkCheckoutReaders(tree, [], [], new Map());
      expect([...(r.reported.get('atlas/deploy/tests/test_x.py') ?? [])].sort(), JSON.stringify(r.locations)).toEqual(want);
      expect(r.problems).toHaveLength(want.length ? 1 : 0);
      expect(checkCheckoutReaders(tree, ['deploy/tests/test_x.py'], [], new Map()).problems).toEqual([]);
    });
  }

  // found while fixing verify 2 (koine#1308): a listed module called through a namespace import, or by a child process
  // started as a member (after a bare one, which the call around the module's name is not)
  const listedModule = code(`import { fileURLToPath } from 'node:url';\nexport const ROOT = fileURLToPath(NEW_URL('‹..›/‹..›/‹..›', import.meta.url));\nexport function run(argv: string[]): void {\n  void argv;\n}\n`);
  const calls: [string, string, string[]][] = [
    ['control: a named import of a listed module, its export called without the flag', `import { run } from '../../ledger/x/main.ts';\nrun(['--out', 'd']);`, ['tests/x/b.test.ts:2 calls ledger/x/main.ts (run) against its rule: does not pass --koine']],
    ['missed before verify 3: a namespace import of a listed module, its export called as a member without the flag', `import * as x from '../../ledger/x/main.ts';\nx.run(['--out', 'd']);`, ['tests/x/b.test.ts:2 calls ledger/x/main.ts (run) against its rule: does not pass --koine']],
    ['control: a namespace import of a listed module, its export called as a member with the flag', `import * as x from '../../ledger/x/main.ts';\nx.run(['--koine', 'k']);`, []],
    ['missed before verify 3: a child process started as a member running a listed module without the flag, after a bare one',
      `import * as cp from 'node:child_process';\nimport { execFileSync } from 'node:child_process';\nexecFileSync('git', ['status']);\ncp.execFileSync(process.execPath, ['ledger/x/main.ts', '--out', 'd']);`,
      ['tests/x/b.test.ts:4 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['control: a child process started as a member running a listed module with the flag', `import * as cp from 'node:child_process';\ncp.execFileSync(process.execPath, ['ledger/x/main.ts', '--koine', 'k']);`, []],
    // the verifier's probe (koine#1308 verify 3): (e) a listed module through await import(), or its path in a constant
    ['missed before verify 4: an export destructured from await import() called without the flag', `const { run } = await import('../../ledger/x/main.ts');\nrun(['--out', 'd']);`, ['tests/x/b.test.ts:2 calls ledger/x/main.ts (run) against its rule: does not pass --koine']],
    ['missed before verify 4: an export destructured from await import() under another name called without the flag', `const { run: go } = await import('../../ledger/x/main.ts');\ngo(['--out', 'd']);`, ['tests/x/b.test.ts:2 calls ledger/x/main.ts (run) against its rule: does not pass --koine']],
    ['missed before verify 4: await import() held by a name, its export called as a member without the flag', `const x = await import('../../ledger/x/main.ts');\nx.run(['--out', 'd']);`, ['tests/x/b.test.ts:2 calls ledger/x/main.ts (run) against its rule: does not pass --koine']],
    ['missed before verify 4: a child process given an array constant holding the module\'s path, without the flag',
      `import { execFileSync } from 'node:child_process';\nconst args = ['ledger/x/main.ts', '--out', 'd'];\nexecFileSync(process.execPath, args);`,
      ['tests/x/b.test.ts:3 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['missed before verify 4: a child process given a string constant holding the module\'s path, without the flag',
      `import { execFileSync } from 'node:child_process';\nconst SCRIPT = 'ledger/x/main.ts';\nexecFileSync(process.execPath, [SCRIPT, '--out', 'd']);`,
      ['tests/x/b.test.ts:3 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['missed before verify 4: a child process given a spread of an array constant holding the module\'s path, without the flag',
      `import { execFileSync } from 'node:child_process';\nconst args = ['ledger/x/main.ts', '--out', 'd'];\nexecFileSync(process.execPath, ['--import', 'tsx', ...args]);`,
      ['tests/x/b.test.ts:3 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['control: an export destructured from await import() called with the flag', `const { run } = await import('../../ledger/x/main.ts');\nrun(['--koine', 'k']);`, []],
    ['control: a child process given an array constant holding the module\'s path, with the flag',
      `import { execFileSync } from 'node:child_process';\nconst args = ['ledger/x/main.ts', '--koine', 'k'];\nexecFileSync(process.execPath, args);`, []],
    // the verifier's probe (koine#1308 verify 4): (a) a mention of a listed module no rule judges (the fallback), and a
    // constant of a constant
    ['missed before verify 5: (await import()).run of a listed module', `await (await import('../../ledger/x/main.ts')).run(['--out', 'd']);`,
      [`tests/x/b.test.ts:1 calls ledger/x/main.ts in a way no rule judges: await (await import('../../ledger/x/main.ts')).run(['--out', 'd']);`]],
    ['missed before verify 5: import().then() of a listed module', `await import('../../ledger/x/main.ts').then(m => m.run(['--out', 'd']));`,
      [`tests/x/b.test.ts:1 calls ledger/x/main.ts in a way no rule judges: await import('../../ledger/x/main.ts').then(m => m.run(['--out', 'd']));`]],
    ['missed before verify 5: require() of a listed module', `const { run } = require('../../ledger/x/main.ts');\nrun(['--out', 'd']);`,
      [`tests/x/b.test.ts:1 calls ledger/x/main.ts in a way no rule judges: const { run } = require('../../ledger/x/main.ts');`]],
    ['missed before verify 5: an import of a URL of a listed module', `const { run } = await import(new URL('../../ledger/x/main.ts', import.meta.url).pathname);\nrun(['--out', 'd']);`,
      [`tests/x/b.test.ts:1 calls ledger/x/main.ts in a way no rule judges: const { run } = await import(new URL('../../ledger/x/main.ts', import.meta.url).pathname);`]],
    ['missed before verify 5: an import of a constant holding a URL of a listed module',
      `const M = new URL('../../ledger/x/main.ts', import.meta.url).pathname;\nconst w = await import(M);\nw.run(['--out', 'd']);`,
      ['tests/x/b.test.ts:2 calls ledger/x/main.ts in a way no rule judges: const w = await import(M);']],
    ['missed before verify 5: a child process running a listed module by a URL relative to the file, without the flag',
      `import { execFileSync } from 'node:child_process';\nimport { fileURLToPath } from 'node:url';\nexecFileSync(process.execPath, [fileURLToPath(new URL('../../ledger/x/main.ts', import.meta.url)), '--out', 'd']);`,
      ['tests/x/b.test.ts:3 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['missed before verify 5: a child process running a listed module by join(import.meta.dirname, …), without the flag',
      `import { execFileSync } from 'node:child_process';\nimport path from 'node:path';\nexecFileSync(process.execPath, [path.join(import.meta.dirname, '../../ledger/x/main.ts'), '--out', 'd']);`,
      ['tests/x/b.test.ts:3 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['missed before verify 5: a constant of a constant holding the module\'s path, given to a child process without the flag',
      `import { execFileSync } from 'node:child_process';\nconst S = 'ledger/x/main.ts';\nconst args = [S, '--out', 'd'];\nexecFileSync(process.execPath, args);`,
      ['tests/x/b.test.ts:4 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['missed before verify 5: the module\'s path named from atlas/ in an array given to a helper',
      `import { execFileSync } from 'node:child_process';\nconst go = (args: string[]) => execFileSync(process.execPath, args);\ngo(['ledger/x/main.ts', '--out', 'd']);`,
      [`tests/x/b.test.ts:3 calls ledger/x/main.ts in a way no rule judges: go(['ledger/x/main.ts', '--out', 'd']);`]],
    ['control: a child process running a listed module by a URL relative to the file, with the flag',
      `import { execFileSync } from 'node:child_process';\nimport { fileURLToPath } from 'node:url';\nexecFileSync(process.execPath, [fileURLToPath(new URL('../../ledger/x/main.ts', import.meta.url)), '--koine', 'k']);`, []],
    ['control: a module not listed, imported by a URL', `const { y } = await import(new URL('../../lib/y.ts', import.meta.url).pathname);\ny();`, []],
    ['control: a fixture named like the listed module, read', `import { readFileSync } from 'node:fs';\nreadFileSync(new URL('../fixtures/ledger/x/main.ts', import.meta.url), 'utf8');`, []],
    ['control: the listed module\'s path compared and printed, not run',
      `const p = { module: 'x' };\nconsole.log(p.module === 'ledger/x/main.ts' ? 'calls ledger/x/main.ts' : 'ledger/x/main.ts');`, []],
    ['control: a relative import of another module of atlas/', `import { helper } from '../../ledger/x/util.ts';\nhelper();`, []],
    // the four ways the fallback did not see (DD-392): a shell command, a path split over literals, a specifier with a
    // query, a constant imported from another file
    ['missed before DD-392: a shell command string running a listed module without the flag',
      `import { execSync } from 'node:child_process';\nexecSync('tsx ledger/x/main.ts --out d');`,
      ['tests/x/b.test.ts:2 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['missed before DD-392: a shell command (shell: true) running a listed module\'s npm script, in a constant, without the flag',
      `import { spawnSync } from 'node:child_process';\nconst CMD = 'npm run -s x:run -- --out d';\nspawnSync(CMD, { shell: true });`,
      ['tests/x/b.test.ts:3 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['missed before DD-392: a shell command running a listed module given to a helper',
      `import { execSync } from 'node:child_process';\nconst sh = (cmd: string) => execSync(cmd);\nsh('npx tsx ledger/x/main.ts --out d');`,
      [`tests/x/b.test.ts:3 calls ledger/x/main.ts in a way no rule judges: sh('npx tsx ledger/x/main.ts --out d');`]],
    ['missed before DD-392: a shell command in a template that starts with a substitution, without the flag',
      `import { execSync } from 'node:child_process';\nexecSync(\`\${TSX} \${ATLAS}/ledger/x/main.ts --out d\`);`,
      ['tests/x/b.test.ts:2 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['control: a shell command string running a listed module with the flag', `import { execSync } from 'node:child_process';\nexecSync('tsx ledger/x/main.ts --koine k');`, []],
    ['control: a shell command in a template that starts with a substitution, with the flag',
      `import { execSync } from 'node:child_process';\nexecSync(\`\${TSX} ledger/x/main.ts --koine k\`);`, []],
    ['control: a message naming the listed module, given to a call', `console.log('see ledger/x/main.ts and npm run x:run');`, []],
    ['missed before DD-392: an import of a listed module\'s path joined by + from two literals', `const { run } = await import('../../ledger/x/' + 'main.ts');\nrun(['--out', 'd']);`,
      [`tests/x/b.test.ts:1 calls ledger/x/main.ts in a way no rule judges: const { run } = await import('../../ledger/x/' + 'main.ts');`]],
    ['missed before DD-392: a child process running a listed module by a path split over two literals of a join, without the flag',
      `import { execFileSync } from 'node:child_process';\nimport { join } from 'node:path';\nexecFileSync(process.execPath, [join(here(), '../../ledger/x', 'main.ts'), '--out', 'd']);`,
      ['tests/x/b.test.ts:3 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['control: a path split over literals that names another file', `import { join } from 'node:path';\nreadFileSync(join(here(), '../fixtures/ledger/y', 'main.ts'), 'utf8');`, []],
    ['missed before DD-392: an export destructured from await import() with a query, called without the flag', `const { run } = await import('../../ledger/x/main.ts?t=1');\nrun(['--out', 'd']);`,
      ['tests/x/b.test.ts:2 calls ledger/x/main.ts (run) against its rule: does not pass --koine']],
    ['missed before DD-392: import().then() of a listed module with a query', `await import('../../ledger/x/main.ts?t=1').then(m => m.run(['--out', 'd']));`,
      [`tests/x/b.test.ts:1 calls ledger/x/main.ts in a way no rule judges: await import('../../ledger/x/main.ts?t=1').then(m => m.run(['--out', 'd']));`]],
    ['missed before DD-392: import().then() of a listed module with a query in a template', `await import(\`../../ledger/x/main.ts?t=\${Date.now()}\`).then(m => m.run(['--out', 'd']));`,
      [`tests/x/b.test.ts:1 calls ledger/x/main.ts in a way no rule judges: await import(\`../../ledger/x/main.ts?t=\${Date.now()}\`).then(m => m.run(['--out', 'd']));`]],
    ['missed before DD-392: a shell command with punctuation right after the module\'s path, without the flag',
      `import { execSync } from 'node:child_process';\nexecSync('(cd ../atlas && tsx ledger/x/main.ts); echo done');`,
      ['tests/x/b.test.ts:2 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['control: a template with a query that names another file', `await import(\`../../ledger/y/main.ts?t=\${Date.now()}\`);`, []],
    ['missed before DD-392: a child process given a constant of another file holding the module\'s path, without the flag',
      `import { execFileSync } from 'node:child_process';\nimport { SCRIPT } from './paths.ts';\nexecFileSync(process.execPath, [SCRIPT, '--out', 'd']);`,
      ['tests/x/b.test.ts:3 calls ledger/x/main.ts (cli) against its rule: does not pass --koine']],
    ['missed before DD-392: an import of a constant of another file locating the module, under another name',
      `import { FILE as M } from './paths.ts';\nconst w = await import(M);\nw.run(['--out', 'd']);`,
      ['tests/x/b.test.ts:2 calls ledger/x/main.ts in a way no rule judges: const w = await import(M);']],
    ['control: a constant of another file holding the module\'s path, printed', `import { SCRIPT } from './paths.ts';\nconsole.log(SCRIPT);`, []],
    ['control: a child process given a constant of another file holding the module\'s path, with the flag',
      `import { execFileSync } from 'node:child_process';\nimport { SCRIPT } from './paths.ts';\nexecFileSync(process.execPath, [SCRIPT, '--koine', 'k']);`, []],
  ];
  const paths = `import { fileURLToPath } from 'node:url';\nexport const SCRIPT = 'ledger/x/main.ts';\nexport const FILE = fileURLToPath(new URL('../../ledger/x/main.ts', import.meta.url));\n`;
  for (const [name, body, want] of calls) {
    it(name, () => {
      const tree = invented({ 'atlas/ledger/x/main.ts': listedModule, 'atlas/tests/x/b.test.ts': `${body}\n`, 'atlas/tests/x/paths.ts': paths });
      const rows: Anchor[] = [{ module: 'ledger/x/main.ts', defaultReads: true, rule: 'run --koine; cli --koine' }];
      expect(checkCheckoutReaders(tree, [], rows, new Map([['x:run', 'ledger/x/main.ts']])).problems).toEqual(want);
    });
  }

  it('a module anchored at the top level outside the module list is reported', () => {
    const tree = invented({ 'atlas/lib/root.ts': code(`import { fileURLToPath } from 'node:url';\nexport const ROOT = fileURLToPath(NEW_URL('‹..›/‹..›', import.meta.url));\n`) });
    expect(checkCheckoutReaders(tree, [], [], new Map()).problems).toEqual([
      'lib/root.ts is anchored at the checkout\'s top level (:2) and is not in ci/checkout-anchors.tsv',
    ]);
  });
});

describe('the two lists', () => {
  it('ci/checkout-tests.tsv: the header, two cells, relative paths, reads, no repeat, code point order, a final newline', () => {
    const bad: [string, RegExp][] = [
      ['file\treads\ntests/a.test.ts\tprogress/a.md', /the last line does not end with a newline/],
      ['file\twhat\ntests/a.test.ts\tprogress/a.md\n', /:1: the header is not/],
      ['file\treads\n', /the list has no row/],
      ['file\treads\ntests/a.test.ts\n', /:2: 1 cells, not 2/],
      ['file\treads\n../a.test.ts\tprogress/a.md\n', /:2: not a relative \/-separated path/],
      ['file\treads\ntests/a.test.ts\t \n', /:2: reads is empty/],
      ['file\treads\ntests/a.test.ts\tx\ntests/a.test.ts\tx\n', /:3: tests\/a\.test\.ts is listed twice/],
      ['file\treads\ntests/b.test.ts\tx\ntests/a.test.ts\tx\n', /:3: tests\/a\.test\.ts is not in code point order/],
    ];
    for (const [text, want] of bad) expect(() => parseCheckoutTests(text), text).toThrow(want);
    expect(parseCheckoutTests('file\treads\ntests/a.test.ts\tprogress/a.md\n')).toEqual([{ file: 'tests/a.test.ts', reads: 'progress/a.md' }]);
  });

  it('ci/checkout-anchors.tsv: the header, three cells, yes or no, a rule that reads, no repeat, code point order', () => {
    const head = 'module\tdefault_reads\trule\n';
    const bad: [string, RegExp][] = [
      ['module\treads\trule\na.ts\tno\twhy\n', /:1: the header is not/],
      [head, /the list has no row/],
      [`${head}a.ts\tno\n`, /:2: 2 cells, not 3/],
      [`${head}/a.ts\tno\twhy\n`, /:2: not a relative/],
      [`${head}a.ts\tmaybe\twhy\n`, /:2: default_reads "maybe" is not yes or no/],
      [`${head}a.ts\tno\t \n`, /:2: the rule is empty/],
      [`${head}a.ts\tyes\tcli passes --seed\n`, /:2: the clause "cli passes --seed" is not/],
      [`${head}b.ts\tno\twhy\na.ts\tno\twhy\n`, /:3: a\.ts is listed twice or out of code point order/],
    ];
    for (const [text, want] of bad) expect(() => parseCheckoutAnchors(text), text).toThrow(want);
    expect(parseRule('cli --seed if --reconcile; run --koine; ciExtract {checkout}; cli never if --rev; submit never')).toEqual([
      { entry: 'cli', kind: 'flag-if', value: '--seed', if: '--reconcile' },
      { entry: 'run', kind: 'flag', value: '--koine' },
      { entry: 'ciExtract', kind: 'key', value: 'checkout' },
      { entry: 'cli', kind: 'never-if', value: '', if: '--rev' },
      { entry: 'submit', kind: 'never', value: '' },
    ]);
  });
});
