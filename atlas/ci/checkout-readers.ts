// Which code reads the checkout's progress/ and plans/ outside the list of ci/checkout-tests.tsv (koine/0.3/A04/T04 D2;
// ADR-0101 decision 13, line of defence (1); design row 11 of the task's start record). A static check of two sides,
// run by tests/ci/checkout-readers.test.ts on this atlas/ and on checked-in samples:
//
// - The test side scans atlas/tests/**/*.ts and atlas/deploy/tests/**/*.py for paths located from the file (`new URL(…,
//   import.meta.url)`, `import.meta.dirname`, `__dirname`, `__file__`, with `resolve(<atlas>, '..')`-like roots, spread
//   literal arrays among the arguments, a template `${NAME}…` or a concatenation `NAME + '…'` (with every string and
//   name joined by `+` after it) of any name holding a location, and a template `${<expression>}…` or a concatenation
//   `<expression> + '…'` of any expression holding one (also a group `(…)` or a template before the `+`), itself a
//   location when the rest is literal: held in a constant, a base, listed or a `cwd`; a `new URL(…, <base>)` whose base
//   is a URL holding a location, read inside it when its path ends with `/` and next to it otherwise (a
//   `pathToFileURL(<expression>)` ends with `/` as the expression's literal tail does, and is read both ways when the
//   tail is not a literal), or a path holding one, read both ways), from the working directory (`process.cwd()`,
//   `Path.cwd()`, `os.getcwd()` with `..` or `.parent`, `resolve('<relative path>', …)` and a listing of a relative
//   path (`readdirSync('..')`) read from atlas/ where vitest runs, a child process whose `cwd` is `..` or any
//   expression at the top level), and for `../` literals that leave atlas/: quoted or in backticks (with substitutions,
//   by their literal leading segments; the suffix of a `new URL` whose base does not resolve too), the literal
//   arguments of a `join`/`resolve` whose base does not resolve (read from atlas/; one or more `..` followed by
//   progress/ or plans/ count as the white list at any depth), a suffix that is not a literal after a base in atlas/ (a
//   template leaving it with `../`), and import specifiers (read from the file's directory). A Python path is a chain
//   from `Path(__file__)` (also `pathlib.Path`, `PurePath` and `PurePosixPath`, of `os.path.abspath(__file__)`,
//   `os.path.realpath(__file__)` or `os.path.dirname(…)` of these), `os.path.dirname(__file__)`, `Path.cwd()`,
//   `Path(os.getcwd())` (also of `os.path.abspath(os.getcwd())` or `realpath`) or a constant holding one, with
//   `.parent` (one up) and `.parents[n]` (n + 1 up) in any order and number, `.resolve(…)` and `.absolute()` anywhere,
//   `.joinpath('<literal>', …)` read as `/ '<segment>'…`, `/ '<segment>'` and `os.path.join(<chain>, '<segment>'…)`,
//   wherever it stands in the text; a chain going above the top level is out of bounds. A location under progress/ or
//   plans/, one at the checkout's top level with a suffix that does not resolve, and one that lists the top level
//   itself are allowed only in the listed files; locations elsewhere are not limited. A suffix is resolved, in this
//   order, as a literal, a string constant of the same file, a string constant imported from an atlas/ module (and a
//   template or a concatenation `+` of these, also as the suffix of a `new URL`, in a URL base and among the arguments
//   of `join`/`resolve`), its literal leading segments, and the parameter of a helper of the same file called only with
//   such values or a loop variable over them. A child process with the top level as `cwd` that runs a script of atlas/
//   given by a literal path, a script (and the atlas/ modules it imports) that has no `process.cwd()`, is judged by its
//   arguments; a temporary directory is not the top level. A call is read bare or as a member (`fs.readdirSync`,
//   `fs.promises.readdir`, `fs.opendirSync`, `fs.realpathSync`, `url.fileURLToPath`, `url.pathToFileURL`,
//   `cp.spawnSync`, `new url.URL`), a function of the path module as a member of the module only (`path.`, `posix.` or
//   the name the file imports, requires or `await import`s it under), and under another name the file gives it (`import
//   { join as pjoin }`, `const { readdirSync: ls } = fs`, `const pj = path.join`); a listing is `readdirSync`,
//   `readdir`, `opendirSync` or `opendir`. The reading is textual (a small lexer, not a parser): what it cannot resolve
//   counts as unresolved; it does not see a change of the working directory (`process.chdir`, `os.chdir`) before a
//   relative path, what git reads of the whole repository when run with a working directory inside atlas/ or with `-C`
//   (git reads the whole repository from any directory of the checkout), `import.meta.filename`, the path module or a
//   function reached otherwise (`(await import('node:path')).join`, its `default`, `import { default as p }`, `.bind`),
//   a suffix whose leading part is not a literal (`ATLAS + path.sep + '..'`, where the location stays in atlas/ and the
//   unknown rest is dropped) and a URL made a string by `.toString()`.
// - The module side: the non-test modules of atlas/ anchored at the top level (`checkoutAnchors`) are exactly the rows
//   of ci/checkout-anchors.tsv; a module whose default reads the white list (`default_reads` yes) is called by the
//   tests (an import, also a namespace import with the export called as its member and the two through `await import()`
//   (`const { run } = await import(…)`, `const w = await import(…)`), a child process, also with the module's path in a
//   constant given to it (or in a constant of a constant), an npm script) only as its `rule` gives, which names, per
//   entry, what the call passes: `<entry> <flag>` (the call's arguments hold the flag), `<entry> <flag> if <other>`
//   (when they hold the other), `<entry> {<key>}` (an object argument with that key), `<entry> never` or `<entry> never
//   if <flag>` (a call holding the flag reads the checkout); the entry `cli` is a child process or an npm script
//   running the module, any other entry an export of it. A call asserted to end in the usage error (`toBe(2)`) reads
//   nothing and is not judged: this rests on the convention that a `yes` module checks its usage and ends in the usage
//   error (2) before it reads a default path, which holds for the listed modules; a new `yes` module must report its
//   usage errors first and only then read its default paths. The flags a call holds are its literal arguments, with a
//   helper's parameter followed to the helper's callers in the same file, a constant to its value and a helper of the
//   same file to its body. Any other mention of a `yes` module is reported as a call no rule judges (the fallback,
//   `judgeCalls`): a string or template that, read from the file's directory (`./…`, `../…`) or else from atlas/ (from
//   the top level when it starts with `atlas/`), is exactly the module's path (also with `.js` for `.ts` or without the
//   extension), or an expression locating it (`ATLAS + '/ledger/…'`, `fileURLToPath(new URL('../../ledger/…',
//   import.meta.url))`), when no call the rules read holds it: not a child process around it, an import the rules read,
//   or a constant holding it whose uses are judged so in turn. It covers `(await import(…)).run(…)`,
//   `import(…).then(…)`, `require(…)` and an import of a URL or of a constant without listing them; a path named from
//   atlas/ (`'ledger/x/main.ts'`) is reported so only where it stands as an item of an array (an argument list) or,
//   from a constant holding it so, as an argument of a call, since such a path compared or printed (`c.module ===
//   'ledger/x/main.ts'`, a message) runs nothing.
//   A mention located from the file is reported even when it only reads, checks, prints or resolves the module
//   (`readFileSync(new URL('../../ledger/…', import.meta.url))`, `existsSync`, `require.resolve`), as are its segments
//   joined from an array: conservative. The path is read without its query or hash (`?t=1`; `?t=${n}` in a template
//   that starts with the path itself, which is reported whether or not the call passes the flag), split over literals
//   in a row (`'../../ledger/x/' + 'main.ts'`, `join(dir, '../../ledger/x', 'main.ts')`), in a constant imported by
//   name from another file of atlas/ (`export const`), and as a word of a shell command (`execSync('tsx ledger/…')`,
//   `shell: true`; an npm script's name too), whose words count as the call's arguments; such a command given to a
//   helper as one string or template is reported when it runs `tsx` or `node`, and so is any other string that reads
//   as such a command in a call's arguments, a test's title or a message among them: word it otherwise.
//   In a shell command the flag is seen when it stands in the same one-line string, as a word of its own
//   (`'tsx ledger/x/main.ts --koine k'`), and `tsx`, `node`, `npm` or `npx` follows a space or `/` or begins the string;
//   joined on (`+ ' --koine k'`), in a constant, in a string of several lines, as `--koine=k`, after `(tsx` or with
//   another runner (`yarn x:run`), it is not, and the call is reported.
//   The fallback does not see a path of which a part is not a literal (`'../../ledger/x/' + name`), one another file
//   gives in an array, in an object, as a function's result, by `export { X }` or from a third file, the first word of
//   a shell command (the module run by its own `#!` line), a split path whose `../..` is a literal of its own, a
//   template that starts with a substitution and has another in its query (`${ATLAS}/ledger/x/main.ts?t=${n}`), nor a
//   command given to a helper with more joined to it (`sh('tsx ledger/x/main.ts ' + args)`).

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { byCodePoint } from './test-shards.ts';

/** The module list's file, relative to `atlas/`. */
export const CHECKOUT_ANCHORS = 'ci/checkout-anchors.tsv';
/** The white list of decision 13, relative to the checkout's top level. */
export const WHITE_LIST = ['progress', 'plans'] as const;

// ---------------------------------------------------------------------------------------------------------------
// A small lexer over TypeScript text: comments blanked, strings and brackets skipped.

/**
 * `text` with its comments replaced by spaces (newlines kept), strings, templates and regular expressions untouched; with
 * `strings`, the insides of strings, of the literal parts of templates and of regular expressions blanked too.
 */
export function blankComments(text: string, strings = false): string {
  const out = text.split('');
  const braces: number[] = []; // for each open `${`, the brace depth at which it closes
  let depth = 0;
  let i = 0;
  let prev = '';
  const blank = (a: number, b: number) => {
    for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' ';
  };
  const skipTemplate = (from: number): number => {
    // from: just after a backtick or a closing `}` of a substitution; returns the index after the closing backtick, or
    // the index of a `${` (with the brace pushed)
    let k = from;
    while (k < text.length) {
      const c = text[k];
      if (c === '\\') { k += 2; continue; }
      if (c === '`') { if (strings) blank(from, k); return k + 1; }
      if (c === '$' && text[k + 1] === '{') { if (strings) blank(from, k); braces.push(depth); depth++; return -(k + 2); }
      k++;
    }
    if (strings) blank(from, Math.min(k, text.length));
    return k;
  };
  while (i < text.length) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '/') {
      const e = text.indexOf('\n', i);
      const end = e === -1 ? text.length : e;
      blank(i, end);
      i = end;
      continue;
    }
    if (c === '/' && text[i + 1] === '*') {
      const e = text.indexOf('*/', i + 2);
      const end = e === -1 ? text.length : e + 2;
      blank(i, end);
      i = end;
      continue;
    }
    if (c === "'" || c === '"') {
      let k = i + 1;
      while (k < text.length && text[k] !== c && text[k] !== '\n') k += text[k] === '\\' ? 2 : 1;
      if (strings) blank(i + 1, Math.min(k, text.length));
      i = k + 1;
      prev = 'a';
      continue;
    }
    if (c === '`') {
      const r = skipTemplate(i + 1);
      if (r < 0) { i = -r; prev = '('; continue; }
      i = r;
      prev = 'a';
      continue;
    }
    if (c === '/' && (prev === '' || '(,=:[!&|?{};+-*%<>~^'.includes(prev))) {
      // a regular expression literal
      let k = i + 1;
      let cls = false;
      while (k < text.length && text[k] !== '\n') {
        const d = text[k];
        if (d === '\\') { k += 2; continue; }
        if (d === '[') cls = true;
        else if (d === ']') cls = false;
        else if (d === '/' && !cls) break;
        k++;
      }
      if (strings) blank(i + 1, Math.min(k, text.length));
      i = k + 1;
      prev = 'a';
      continue;
    }
    if (c === '{') depth++;
    if (c === '}') {
      depth--;
      if (braces.length > 0 && braces[braces.length - 1] === depth) {
        braces.pop();
        const r = skipTemplate(i + 1);
        if (r < 0) { i = -r; prev = '('; continue; }
        i = r;
        prev = 'a';
        continue;
      }
    }
    if (!/\s/.test(c)) prev = /[A-Za-z0-9_$)\]]/.test(c) ? 'a' : c;
    if (/[A-Za-z_$]/.test(c)) {
      // a keyword after which a slash starts a regular expression
      const w = /^[A-Za-z_$][\w$]*/.exec(text.slice(i, i + 12))![0];
      if (w === 'return' || w === 'typeof' || w === 'case') prev = '(';
      i += w.length;
      continue;
    }
    i++;
  }
  return out.join('');
}

/** The index after the string or template literal that starts at `i`. */
function skipString(t: string, i: number): number {
  const q = t[i];
  let k = i + 1;
  while (k < t.length) {
    const c = t[k];
    if (c === '\\') { k += 2; continue; }
    if (q === '`' && c === '$' && t[k + 1] === '{') { k = closeOf(t, k + 1) + 1; continue; }
    if (c === q) return k + 1;
    k++;
  }
  return k;
}

/** The index of the bracket that closes the one at `i` (`(`, `[` or `{`). */
function closeOf(t: string, i: number): number {
  const open = t[i];
  const close = open === '(' ? ')' : open === '[' ? ']' : '}';
  let depth = 0;
  for (let k = i; k < t.length; k++) {
    const c = t[k];
    if (c === "'" || c === '"' || c === '`') { k = skipString(t, k) - 1; continue; }
    if (c === open) depth++;
    else if (c === close && --depth === 0) return k;
  }
  return t.length - 1;
}

/** The operands of a concatenation `a + b + …` at the top level of `s`, trimmed; `[s]` when there is none. */
function splitPlus(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (c === "'" || c === '"' || c === '`') { k = skipString(s, k) - 1; continue; }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (c === '+' && depth === 0) {
      if (s[k + 1] === '+' || s[k + 1] === '=' || s[k - 1] === '+') return [s.trim()];
      out.push(s.slice(from, k).trim());
      from = k + 1;
    }
  }
  out.push(s.slice(from).trim());
  return out;
}

/** The top-level comma-separated parts of `s`, trimmed. */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (let k = 0; k < s.length; k++) {
    const c = s[k];
    if (c === "'" || c === '"' || c === '`') {
      const e = skipString(s, k);
      cur += s.slice(k, e);
      k = e - 1;
      continue;
    }
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    if (c === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** The arguments `args` with each spread of an array literal (`...['..', 'progress']`) put in place of its items. */
function expandSpreads(args: string[]): string[] {
  return args.flatMap(a => (/^\.\.\.\s*\[[\s\S]*\]$/.test(a) && closeOf(a, a.indexOf('[')) === a.length - 1 ? splitTop(a.slice(a.indexOf('[') + 1, -1)) : [a]));
}

/** Where the expression that starts at `i` ends: the first `,`, `;`, closing bracket or line end outside brackets and strings. */
function exprEnd(t: string, i: number): number {
  let k = i;
  while (k < t.length) {
    const c = t[k];
    if (c === "'" || c === '"' || c === '`') { k = skipString(t, k); continue; }
    if (c === '(' || c === '[' || c === '{') { k = closeOf(t, k) + 1; continue; }
    if (c === ',' || c === ';' || c === ')' || c === ']' || c === '}' || c === '\n') break;
    k++;
  }
  return k;
}

/** The expression that starts at `i` (`exprEnd`), trimmed. */
function exprAt(t: string, i: number): string {
  return t.slice(i, exprEnd(t, i)).trim();
}

/** The value of a string literal without substitutions, else undefined. */
function literal(tok: string): string | undefined {
  const m = /^(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`$\\]*)`)$/s.exec(tok.trim());
  if (!m) return undefined;
  return (m[1] ?? m[2] ?? m[3]).replace(/\\(.)/g, '$1');
}

/** The parts of a template literal: strings and substituted expressions; undefined when `tok` is not one. */
function templateParts(tok: string): { s?: string; e?: string }[] | undefined {
  const t = tok.trim();
  if (!t.startsWith('`') || !t.endsWith('`') || skipString(t, 0) !== t.length) return undefined;
  const body = t.slice(1, -1);
  const parts: { s?: string; e?: string }[] = [];
  let cur = '';
  for (let k = 0; k < body.length; k++) {
    if (body[k] === '\\') { cur += body[k + 1] ?? ''; k++; continue; }
    if (body[k] === '$' && body[k + 1] === '{') {
      const e = closeOf(body, k + 1);
      parts.push({ s: cur }, { e: body.slice(k + 2, e) });
      cur = '';
      k = e;
      continue;
    }
    cur += body[k];
  }
  parts.push({ s: cur });
  return parts;
}

/**
 * The literal tail of an expression: the value of its last operand of `+` when that is a literal, or the last literal
 * part of a template; undefined when it is not a literal or the template ends with a substitution.
 */
function literalTail(expr: string): string | undefined {
  const ops = splitPlus(expr.trim());
  const last = ops[ops.length - 1];
  const v = literal(last);
  if (v !== undefined) return v;
  const parts = templateParts(last);
  const s = parts?.[parts.length - 1].s;
  return parts && (s !== '' || parts.length === 1) ? s : undefined;
}

function lineOf(t: string, i: number): number {
  let n = 1;
  for (let k = t.indexOf('\n'); k !== -1 && k < i; k = t.indexOf('\n', k + 1)) n++;
  return n;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The forms of a call. A function whose name says what it does (`readdirSync`, `realpathSync`, `fileURLToPath`, the
// child processes, the URL constructor) is read bare or as a member of anything (`fs.readdirSync(`,
// `fs.promises.readdir(`, `require('node:fs').readdirSync(`, `cp.spawnSync(`, `new url.URL(`); one of the path module
// (`join`, `resolve`, `dirname`, `normalize`, whose names other objects use too) bare or as a member of the module only
// (`pathCall`).
/** The receivers before a member call: `a.`, `a.b.`, `require('…').`; written into a pattern, it captures nothing. */
const RECEIVER = String.raw`(?:(?:[A-Za-z_$][\w$]*|require\(\s*['"][^'"\n]+['"]\s*\))\.)*`;
/** The URL constructor, bare or as a member (`new url.URL(`). */
const NEW_URL = String.raw`new\s+${RECEIVER}URL\(`;
const NEW_URL_ALL = new RegExp(String.raw`^${NEW_URL}([\s\S]*)\)$`);

/** The path module's specifier (`'node:path'`, `"path/posix"`) in a pattern. */
const PATH_MODULE = String.raw`['"\`](?:node:)?path(?:/posix)?['"\`]`;
/** The path module as an expression: its specifier, `require(…)` or `await import(…)` of it. */
const PATH_VALUE = String.raw`(?:require|await\s+import)\(\s*${PATH_MODULE}\s*\)`;

/**
 * The names the text `t` gives the path module: `path`, a name it imports or requires the module under
 * (`import * as p from 'node:path'`, `const p = require('path')`, `const p = await import('node:path')`) and `posix`
 * under another name (`import { posix as pp } from 'node:path'`, `const { posix: pp } = path`).
 */
function pathModules(t: string): Set<string> {
  const names = new Set(['path']);
  for (const m of t.matchAll(new RegExp(String.raw`import\s+(?:\*\s*as\s+)?([\w$]+)\s*(?:,\s*\{[^}]*\}\s*)?from\s*${PATH_MODULE}`, 'g'))) names.add(m[1]);
  for (const m of t.matchAll(new RegExp(String.raw`(?:const|let|var)\s+([\w$]+)\s*=\s*${PATH_VALUE}`, 'g'))) names.add(m[1]);
  for (const m of t.matchAll(new RegExp(String.raw`import\s*(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*${PATH_MODULE}`, 'g'))) {
    for (const item of m[1].split(',')) {
      const x = /^\s*posix\s+as\s+([\w$]+)\s*$/.exec(item);
      if (x) names.add(x[1]);
    }
  }
  const modules = [...names].map(esc).join('|');
  for (const m of t.matchAll(new RegExp(String.raw`(?:const|let|var)\s*\{([^}]*)\}\s*=\s*(?:${PATH_VALUE}|(?:${modules})(?![\w$]))`, 'g'))) {
    for (const item of m[1].split(',')) {
      const x = /^\s*posix\s*:\s*([\w$]+)\s*$/.exec(item);
      if (x) names.add(x[1]);
    }
  }
  return names;
}

/**
 * The prefix of a call of the path module's functions in the text `t`: none, `path.`, a name `t` gives the module
 * (`pathModules`) or `require('node:path').`, each optionally followed by `posix.`, or `posix.` under another name.
 */
function pathCall(t: string): string {
  const modules = [...pathModules(t)].map(esc).join('|');
  return String.raw`(?:(?:${modules}|require\(\s*['"](?:node:)?path(?:/posix)?['"]\s*\))\.)?(?:posix\.)?`;
}

/** The functions of the path module read under another name (`aliasesOf`). */
const PATH_FNS = ['join', 'resolve', 'dirname', 'normalize'];
/** The functions whose name says what they do, read under another name (`aliasesOf`). */
const NAMED_FNS = ['fileURLToPath', 'pathToFileURL', 'realpathSync', 'readdirSync', 'readdir', 'opendirSync', 'opendir'];

/**
 * The other names the text `t` gives the functions of `PATH_FNS` and `NAMED_FNS` (other name -> function): imported
 * (`import { join as pjoin } from 'node:path'`), destructured (`const { join: pj } = path`, `= require('node:path')`,
 * `= await import('node:path')`) or assigned (`const pj = path.join`); a function of `PATH_FNS` from the path module
 * only (a name of `pathModules`), one of `NAMED_FNS` from anything.
 */
function aliasesOf(t: string): Map<string, string> {
  const out = new Map<string, string>();
  const modules = [...pathModules(t)].map(esc).join('|');
  const fromPath = new RegExp(String.raw`^(?:${PATH_MODULE}|${PATH_VALUE}|(?:${modules}|require\(\s*${PATH_MODULE}\s*\))(?:\.posix)?)$`);
  const take = (fn: string, alias: string, isPath: boolean) => {
    if (fn !== alias && (NAMED_FNS.includes(fn) || (isPath && PATH_FNS.includes(fn)))) out.set(alias, fn);
  };
  for (const m of t.matchAll(/import\s*(?:[\w$]+\s*,\s*)?\{([^}]*)\}\s*from\s*(['"][^'"\n]+['"])/g)) {
    for (const item of m[1].split(',')) {
      const x = /^\s*([\w$]+)\s+as\s+([\w$]+)\s*$/.exec(item);
      if (x) take(x[1], x[2], fromPath.test(m[2]));
    }
  }
  for (const m of t.matchAll(/(?:const|let|var)\s*\{([^}]*)\}\s*=\s*([^;\n]+)/g)) {
    for (const item of m[1].split(',')) {
      const x = /^\s*([\w$]+)\s*:\s*([\w$]+)\s*(?:=[^,]*)?$/.exec(item);
      if (x) take(x[1], x[2], fromPath.test(m[2].trim()));
    }
  }
  for (const m of t.matchAll(new RegExp(String.raw`(?:const|let|var)\s+([\w$]+)\s*=\s*(${RECEIVER})([\w$]+)\s*(?:;|$)`, 'gm'))) {
    take(m[3], m[1], m[2] !== '' && fromPath.test(m[2].slice(0, -1)));
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Paths: relative to the checkout's top level, `/`-separated; '' is the top level, undefined above it.

function norm(base: string, rel: string): string | undefined {
  const p = path.posix.normalize(base ? path.posix.join(base, rel) : rel);
  if (p === '.' || p === './') return '';
  if (p === '..' || p.startsWith('../')) return undefined;
  return p.replace(/\/$/, '');
}

const inAtlas = (p: string | undefined) => p !== undefined && (p === 'atlas' || p.startsWith('atlas/'));
const inWhiteList = (p: string) => (WHITE_LIST as readonly string[]).includes(p.split('/')[0]);

/** The source of one file: its path from the top level and its text with comments blanked. */
interface Source {
  path: string;
  text: string;
}

/** Reads files of the tree on demand: by path from the top level; undefined when there is no such file. */
export type Reader = (p: string) => string | undefined;

interface Value {
  text: string;
  /** false: `text` is a known start, followed by something unknown. */
  complete: boolean;
}

/** What one file of TypeScript gives the evaluator: its imports, constants and the locations its names hold. */
class Context {
  readonly dir: string;
  /** The working directory a relative path of the file is read from: atlas/ for a test (vitest runs there), else unknown. */
  readonly cwd: string | undefined;
  readonly imports = new Map<string, { module: string; name: string }>();
  readonly strings = new Map<string, string>();
  readonly arrays = new Map<string, string>();
  readonly defs = new Map<string, string>();
  readonly locs = new Map<string, string>();
  /** The prefix of a call of the path module's functions in this file (`pathCall`). */
  readonly pathFn: string;
  /** The other names this file gives functions (`aliasesOf`): other name -> function. */
  readonly alias: Map<string, string>;
  private readonly wrapped: RegExp;
  private readonly here: RegExp;
  private readonly pathOf: RegExp;
  private readonly toUrl: RegExp;

  constructor(readonly src: Source, private readonly tree: Tree) {
    this.dir = path.posix.dirname(src.path);
    this.cwd = src.path.startsWith('atlas/tests/') ? 'atlas' : undefined;
    const t = src.text;
    this.pathFn = pathCall(t);
    this.alias = aliasesOf(t);
    const toPath = String.raw`(?:${RECEIVER}fileURLToPath|${this.aliasOf('fileURLToPath')})`;
    const toUrl = String.raw`(?:${RECEIVER}pathToFileURL|${this.aliasOf('pathToFileURL')})`;
    this.toUrl = new RegExp(String.raw`^${toUrl}\(([\s\S]*)\)$`);
    this.wrapped = new RegExp(String.raw`^(?:${toPath}|${toUrl}|(?:${RECEIVER}realpathSync|${this.aliasOf('realpathSync')})(?:\.native)?|${this.pathFn}normalize|${this.aliasOf('normalize')}|String)\(([\s\S]*)\)$`);
    this.here = new RegExp(String.raw`^(?:${this.pathFn}dirname|${this.aliasOf('dirname')})\(\s*${toPath}\(\s*import\.meta\.url\s*\)\s*\)$`);
    this.pathOf = new RegExp(String.raw`^(?:${this.pathFn}(resolve|join|dirname)|(${this.aliasOf('resolve', 'join', 'dirname')}))\(([\s\S]*)\)$`);
    for (const m of t.matchAll(/import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
      if (!m[2].startsWith('.')) continue;
      const module = norm(this.dir, m[2]);
      if (module === undefined) continue;
      for (const item of m[1].split(',').map(x => x.trim())) {
        const a = /^(?:type\s+)?([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(item);
        if (a && !item.startsWith('type ')) this.imports.set(a[2] ?? a[1], { module, name: a[1] });
      }
    }
    for (const m of t.matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;\n]+)?=\s*/g)) {
      const start = m.index! + m[0].length;
      const name = m[1];
      const c = t[start];
      if (c === "'" || c === '"' || c === '`') {
        const end = skipString(t, start);
        const v = literal(t.slice(start, end));
        if (v !== undefined && !this.strings.has(name)) this.strings.set(name, v);
        if (!this.defs.has(name)) this.defs.set(name, t.slice(start, end));
      } else if (c === '[') {
        const end = closeOf(t, start);
        if (!this.arrays.has(name)) this.arrays.set(name, t.slice(start + 1, end));
        if (!this.defs.has(name)) this.defs.set(name, t.slice(start, end + 1));
      } else {
        let stop = t.length;
        for (const x of [t.indexOf(';\n', start), t.indexOf('\n', start)]) if (x >= 0 && x < stop) stop = x;
        let expr = t.slice(start, stop);
        if ((expr.match(/\(/g) ?? []).length > (expr.match(/\)/g) ?? []).length) {
          const k = t.indexOf('(', start);
          expr = t.slice(start, closeOf(t, k) + 1);
        }
        if (!this.defs.has(name)) this.defs.set(name, expr.trim());
      }
    }
    for (let round = 0; round < 4; round++) {
      for (const [name, expr] of this.defs) {
        if (this.locs.has(name)) continue;
        const d = this.evalDir(expr);
        if (d !== undefined) this.locs.set(name, d);
      }
    }
  }

  /** A pattern of the other names of the functions `fns` called bare (`aliasesOf`); one that matches nothing when there is none. */
  aliasOf(...fns: string[]): string {
    const names = [...this.alias].filter(([, f]) => fns.includes(f)).map(([a]) => esc(a));
    return names.length ? String.raw`(?<![\w$.])(?:${names.join('|')})` : '(?!)';
  }

  /**
   * The value of a suffix expression when it is known whole: a literal, else the one complete value `values` gives it
   * (a string constant of the file or imported from atlas/, a template or a concatenation `+` of these); else undefined.
   */
  text(expr: string): string | undefined {
    const v = literal(expr);
    if (v !== undefined) return v;
    const vs = this.values(expr, -1);
    return vs.length > 0 && vs.every(x => x.complete && x.text === vs[0].text) ? vs[0].text : undefined;
  }

  /** A location an expression holds (a directory or file from the top level), else undefined. */
  evalDir(expr: string): string | undefined {
    let e = expr.trim().replace(/;$/, '').trim().replace(/!$/, '');
    e = e.replace(/\.(pathname|href)$/, '');
    // a group `(<expression>)`
    if (e.startsWith('(') && closeOf(e, 0) === e.length - 1) return this.evalDir(e.slice(1, -1));
    // a concatenation `<expression> + '<literal>'…` (or a string constant, or a `+` of these) of an expression holding a
    // location: that location with the literals, as a template of it is (`process.cwd() + '/..'`,
    // `import.meta.dirname + '/../../..'`)
    const plus = splitPlus(e);
    if (plus.length > 1) {
      let rest = '';
      for (const x of plus.slice(1)) {
        const v = this.text(x);
        if (v === undefined) return undefined;
        rest += v;
      }
      const loc = this.evalDir(plus[0]);
      return loc === undefined ? undefined : norm(loc, rest.replace(/^\//, ''));
    }
    // the call's own parenthesis opens before its arguments (a receiver `require('…').` holds one of its own)
    const whole = (args: string) => closeOf(e, e.length - args.length - 2) === e.length - 1;
    let m = this.wrapped.exec(e);
    if (m && whole(m[1])) return this.evalDir(m[1]);
    m = NEW_URL_ALL.exec(e);
    if (m) {
      const a = splitTop(m[1]);
      if (a.length === 2 && a[1] === 'import.meta.url') {
        const v = this.text(a[0]);
        if (v !== undefined) return norm(this.dir, v.replace(/[?#].*$/, ''));
      }
      // another base: a URL (`urlOf`; where it may stand for two locations, the first); a base that is a path, not a URL
      // (`new URL` throws on it), holds no location here (where such a URL is used, the test side reads it both ways)
      return a.length === 2 && a[1] !== 'import.meta.url' ? this.urlOf(e)?.[0]?.loc : undefined;
    }
    // a template `${<expression>}<literal suffix>` of an expression holding a location: that location with the suffix
    // (`${ATLAS}/..`, `${import.meta.dirname}/../../..`), so that it is judged as a constant, a base, a listing or a cwd
    const parts = templateParts(e);
    if (parts && parts.length === 3 && parts[0].s === '' && parts[1].e !== undefined) {
      const loc = this.evalDir(parts[1].e);
      return loc === undefined ? undefined : norm(loc, parts[2].s!.replace(/^\//, ''));
    }
    if (this.here.test(e) || e === 'import.meta.dirname' || e === '__dirname') return this.dir;
    if (e === 'process.cwd()') return 'atlas'; // vitest and the tests run in atlas/
    if (/^[A-Za-z_$][\w$]*$/.test(e) && this.locs.has(e)) return this.locs.get(e);
    m = this.pathOf.exec(e);
    if (m && whole(m[3])) {
      const fn = m[1] ?? this.alias.get(m[2])!;
      const a = expandSpreads(splitTop(m[3]));
      const base = a.length ? this.baseOf(fn, a[0]) : undefined;
      if (base === undefined) return undefined;
      if (fn === 'dirname') return a.length === 1 ? norm(base, '..') : undefined;
      let p: string | undefined = base;
      for (const x of a.slice(1)) {
        const v = this.text(x);
        if (v === undefined || p === undefined) return undefined;
        p = norm(p, v);
      }
      return p;
    }
    return undefined;
  }

  /**
   * The locations a URL expression stands for, each with whether its path ends with `/` (`dir`: a relative reference
   * resolves inside it, else next to it, as `new URL` resolves one): `import.meta.url` (the file itself),
   * `pathToFileURL(<expression>)` of an expression holding a location (`evalDir`; its path ends with `/` as the
   * expression's literal tail does, and where the tail is not a literal both are taken), `new URL(<suffix>, <one of
   * these>)` with a suffix known whole (`text`), a name holding one, each also with `.href`; undefined for anything else
   * (a path is not a URL).
   */
  urlOf(expr: string, depth = 0): { loc: string; dir: boolean }[] | undefined {
    const e = expr.trim().replace(/;$/, '').trim().replace(/!$/, '').replace(/\.href$/, '');
    if (e === 'import.meta.url') return [{ loc: this.src.path, dir: false }];
    if (depth > 4) return undefined;
    if (/^[A-Za-z_$][\w$]*$/.test(e)) {
      const d = this.defs.get(e);
      return d === undefined ? undefined : this.urlOf(d, depth + 1);
    }
    if (e.startsWith('(') && closeOf(e, 0) === e.length - 1) return this.urlOf(e.slice(1, -1), depth + 1);
    let m = this.toUrl.exec(e);
    if (m && closeOf(e, e.length - m[1].length - 2) === e.length - 1) {
      const loc = this.evalDir(m[1]);
      if (loc === undefined) return undefined;
      const tail = literalTail(m[1]);
      return tail === undefined ? [{ loc, dir: true }, { loc, dir: false }] : [{ loc, dir: tail.endsWith('/') }];
    }
    m = NEW_URL_ALL.exec(e);
    if (!m || closeOf(e, e.length - m[1].length - 2) !== e.length - 1) return undefined;
    const a = splitTop(m[1]);
    const v = a.length === 2 ? this.text(a[0])?.replace(/[?#].*$/, '') : undefined;
    const bases = v === undefined ? undefined : this.urlOf(a[1], depth + 1);
    if (v === undefined || bases === undefined || v.startsWith('/')) return undefined;
    if (v === '') return bases;
    const out: { loc: string; dir: boolean }[] = [];
    for (const base of bases) {
      const from = base.dir ? base.loc : norm(base.loc, '..');
      const loc = from === undefined ? undefined : norm(from, v);
      if (loc !== undefined) out.push({ loc, dir: v.endsWith('/') || /(?:^|\/)\.\.?$/.test(v) });
    }
    return out.length ? out : undefined;
  }

  /**
   * The location the first argument `first` of a call of `fn` (`join`, `resolve` or `dirname`) starts from: a relative
   * path given to `resolve` (a literal or a string known whole, `text`) is read from the working directory (atlas/ for a
   * test), anything else as `evalDir` reads it.
   */
  baseOf(fn: string, first: string): string | undefined {
    const v = fn === 'resolve' ? this.text(first) : undefined;
    if (v !== undefined) return this.cwd === undefined || v.startsWith('/') ? undefined : norm(this.cwd, v);
    return this.evalDir(first);
  }

  /** The values a suffix expression can take; `here` is where it is used (for parameters and loop variables). */
  values(expr: string, here: number, depth = 0): Value[] {
    const e = expr.trim();
    const v = literal(e);
    if (v !== undefined) return [{ text: v, complete: true }];
    // a concatenation `a + b + …`: the values of its operands joined, as a template's are
    const plus = splitPlus(e);
    if (plus.length > 1) {
      let acc: Value[] = [{ text: '', complete: true }];
      for (const p of plus) {
        const sub = this.values(p, here, depth + 1);
        acc = acc.flatMap(a => (a.complete ? sub.map(s => ({ text: a.text + s.text, complete: s.complete })) : [a])).slice(0, 32);
      }
      return acc;
    }
    const parts = templateParts(e);
    if (parts) {
      let acc: Value[] = [{ text: '', complete: true }];
      for (const p of parts) {
        if (p.s !== undefined) {
          acc = acc.map(a => (a.complete ? { text: a.text + p.s, complete: true } : a));
          continue;
        }
        const sub = this.values(p.e!, here, depth + 1);
        acc = acc.flatMap(a => (a.complete ? sub.map(s => ({ text: a.text + s.text, complete: s.complete })) : [a])).slice(0, 32);
      }
      return acc;
    }
    if (/^[A-Za-z_$][\w$]*$/.test(e)) {
      if (this.strings.has(e)) return [{ text: this.strings.get(e)!, complete: true }];
      const imp = this.imports.get(e);
      if (imp) {
        const x = this.tree.exported(imp.module, imp.name);
        if (x?.kind === 'string') return [{ text: x.value, complete: true }];
      }
      if (depth < 3) {
        const got = this.paramValues(e, here, depth) ?? this.loopValues(e, here, depth);
        if (got) return got;
      }
    }
    return [{ text: '', complete: false }];
  }

  /** The values of the items of a list expression. */
  listValues(expr: string, depth: number): Value[] {
    const e = expr.trim();
    if (e.startsWith('[') && e.endsWith(']')) {
      return splitTop(e.slice(1, -1)).flatMap(item => (item.startsWith('...') ? this.listValues(item.slice(3), depth + 1) : this.values(item, -1, depth + 1)));
    }
    if (/^[A-Za-z_$][\w$]*$/.test(e) && depth < 4) {
      if (this.arrays.has(e)) return this.listValues(`[${this.arrays.get(e)}]`, depth + 1);
      const imp = this.imports.get(e);
      if (imp) {
        const x = this.tree.exported(imp.module, imp.name);
        if (x?.kind === 'array') return this.tree.context(imp.module)?.listValues(`[${x.value}]`, depth + 1) ?? [{ text: '', complete: false }];
      }
      const d = this.defs.get(e) ?? '';
      const m = /\.map\(\s*\(?\s*[\w$]+\s*\)?\s*=>\s*(`[^`]*`)/.exec(d);
      if (m) return this.values(m[1], -1, depth + 1).map(v => ({ text: v.text, complete: false && v.complete }));
    }
    return [{ text: '', complete: false }];
  }

  /** `name` as a parameter of a one-line helper `const f = (name…) =>` around `here`, or of a `.map(name =>`. */
  private paramValues(name: string, here: number, depth: number): Value[] | undefined {
    if (here < 0) return undefined;
    const t = this.src.text;
    const a = t.lastIndexOf('\n', here) + 1;
    const b = t.indexOf('\n', here);
    const line = t.slice(a, b === -1 ? t.length : b);
    const m = /(?:const|let)\s+([\w$]+)\s*=\s*\(([^)]*)\)\s*(?::[^=]*)?=>/.exec(line);
    if (m && m[2].split(',').map(p => p.split(':')[0].trim()).includes(name)) {
      const f = m[1];
      const out: Value[] = [];
      for (const c of t.matchAll(new RegExp(`(?<![\\w$.])${esc(f)}\\(`, 'g'))) {
        if (c.index! >= a && c.index! < (b === -1 ? t.length : b)) continue;
        const args = splitTop(t.slice(c.index! + c[0].length, closeOf(t, c.index! + c[0].length - 1)));
        if (args.length) out.push(...this.values(args[0], c.index!, depth + 1));
      }
      return out.length ? out : undefined;
    }
    let found: RegExpExecArray | undefined;
    const window = t.slice(Math.max(0, a - 400), here);
    for (const mm of window.matchAll(/(\[[^\]]*\]|[\w$]+)\.map\(\s*\(?\s*([\w$]+)\s*\)?\s*=>/g)) if (mm[2] === name) found = mm;
    return found ? this.listValues(found[1], depth + 1) : undefined;
  }

  /** `name` as the variable of a `for (const name of …)` before `here`. */
  private loopValues(name: string, here: number, depth: number): Value[] | undefined {
    if (here < 0) return undefined;
    const t = this.src.text;
    let m: RegExpExecArray | undefined;
    for (const mm of t.slice(0, here).matchAll(new RegExp(`for\\s*\\(\\s*(?:const|let)\\s+${esc(name)}\\s+of\\s+`, 'g'))) m = mm;
    if (!m) return undefined;
    const k = m.index! + m[0].length;
    const expr = t[k] === '[' ? t.slice(k, closeOf(t, k) + 1) : (/^[\w$.]+(?:\([^)]*\))?/.exec(t.slice(k))?.[0] ?? '');
    return this.listValues(expr, depth + 1);
  }
}

/** The values joined to `base` (a location): [class, path]. Classes: w (white list), n (top level and unknown), root, ok, atlas, out. */
function classify(base: string, vals: Value[]): [string, string][] {
  return vals.map(({ text, complete }) => {
    const known = complete ? text : text.includes('/') ? text.slice(0, text.lastIndexOf('/') + 1) : '';
    const p = known ? norm(base, known) : base;
    if (p === undefined) return ['out', '..'];
    if (inAtlas(p)) return ['atlas', p];
    if (p !== '' && inWhiteList(p)) return ['w', p];
    if (p === '') return [complete ? 'root' : 'n', '<top level>'];
    return ['ok', complete ? p : `${p}/…`];
  });
}

/** One location the test side found: the file, its line, its class and what it is. */
export interface Location {
  file: string;
  line: number;
  cls: string;
  what: string;
}

/** The classes of the test side that a file outside the list may not have. */
export const REPORTED = new Set(['w', 'n', 'd', 'c', 'bare']);

/** The calls starting a child process, bare or as a member (`cp.spawnSync(`). */
const CHILD = /(?<![\w$])(?:execFileSync|execFile|spawnSync|spawn|execSync|exec|fork)\(/g;

/** The innermost call starting a child process whose parentheses hold the position `i`: where it starts, its `(` and `)`. */
function childCall(t: string, i: number): { at: number; open: number; end: number } | undefined {
  let best: { at: number; open: number; end: number } | undefined;
  for (const m of t.slice(0, i).matchAll(CHILD)) {
    const open = m.index! + m[0].length - 1;
    const end = closeOf(t, open);
    if (end > i) best = { at: m.index!, open, end };
  }
  return best;
}

/** Where the call (bare or as a member) whose closing parenthesis is at `close` starts, if it starts within 600 characters. */
function callStart(t: string, close: number): number | undefined {
  const from = Math.max(0, close - 600);
  for (const m of t.slice(from, close).matchAll(new RegExp(String.raw`(?<![\w$.])${RECEIVER}[A-Za-z_$][\w$]*\(`, 'g'))) {
    if (closeOf(t, from + m.index! + m[0].length - 1) === close) return from + m.index!;
  }
  return undefined;
}

/** Where the group `(…)` (not a call's arguments) whose closing parenthesis is at `close` starts, within 600 characters. */
function groupStart(t: string, close: number): number | undefined {
  for (let k = close - 1; k >= Math.max(0, close - 600); k--) {
    if (t[k] !== '(' || closeOf(t, k) !== close) continue;
    const before = t.slice(Math.max(0, k - 40), k);
    const call = /[\w$)\]]\s*$/.test(before) && !/(?<![\w$.])(?:return|await|yield|typeof|void|case|in|of)\s*$/.test(before);
    return call ? undefined : k;
  }
  return undefined;
}

/** Where the template literal whose closing backtick is at `close` starts, within 600 characters. */
function templateStart(t: string, close: number): number | undefined {
  for (let k = Math.max(0, close - 600); k < close; k++) if (t[k] === '`' && skipString(t, k) === close + 1) return k;
  return undefined;
}

/** The locations of one TypeScript test file. */
export function scanTsTest(src: Source, tree: Tree): Location[] {
  const c = new Context(src, tree);
  const t = src.text;
  const hits: Location[] = [];
  const add = (i: number, cls: string, what: string) => hits.push({ file: src.path, line: lineOf(t, i), cls, what });
  const lineAt = (i: number) => t.slice(t.lastIndexOf('\n', i) + 1, t.indexOf('\n', i) === -1 ? t.length : t.indexOf('\n', i));
  const isDefinition = (i: number) => /(?:const|let)\s+[\w$]+\s*(?::[^=]+)?=\s*$/.test(t.slice(t.lastIndexOf('\n', i) + 1, i));
  const firstArg = (open: number) => open + 1 + (/^\s*/.exec(t.slice(open + 1))?.[0].length ?? 0);
  // A. new URL(<suffix>, <base>): the suffix is read from the file's directory for import.meta.url; from a URL the base
  // holds (`urlOf`: inside it when its path ends with /, else next to it; both where that is not known, as for
  // `pathToFileURL(<expression>)` whose tail is not a literal); from a path the base holds both ways (inside it and next
  // to it: whether it ends with / is not known; `new URL` throws on a path that is not a URL anyway). A URL whose base
  // does not resolve is left to C; one without a base (it throws on a relative reference) is not read.
  const urlJudged = new Set<number>(); // where the suffixes judged here start: C does not read them again
  for (const m of t.matchAll(new RegExp(NEW_URL, 'g'))) {
    const open = m.index! + m[0].length - 1;
    const end = closeOf(t, open);
    const a = splitTop(t.slice(open + 1, end));
    let froms: (string | undefined)[];
    if (a.length !== 2) froms = [];
    else if (a[1] === 'import.meta.url') froms = [c.dir];
    else {
      const u = c.urlOf(a[1]);
      const d = u === undefined ? c.evalDir(a[1]) : undefined;
      if (u !== undefined) froms = [...new Set(u.map(x => (x.dir ? x.loc : norm(x.loc, '..'))))];
      else if (d !== undefined) froms = [d, norm(d, '..')];
      else continue;
    }
    urlJudged.add(firstArg(open));
    if (a.length !== 2) continue;
    const vals = c.values(a[0], m.index!).map(v => ({ ...v, text: v.text.replace(/[?#].*$/, '') }));
    const cl = froms.filter((f): f is string => f !== undefined).flatMap(f => classify(f, vals));
    if (cl.every(([k]) => k === 'atlas' || k === 'out')) continue;
    if (cl.every(([k]) => k === 'root') && isDefinition(m.index!)) {
      add(m.index!, 'def', `the top level: ${lineAt(m.index!).trim().slice(0, 100)}`);
      continue;
    }
    for (const [k, p] of cl) add(m.index!, k, `new URL(${a[0].slice(0, 50)}${a[1] === 'import.meta.url' ? '' : `, ${a[1].slice(0, 40)}`}) -> ${p}`);
  }
  // B. join/resolve(<location>, …), readdirSync/readdir/opendirSync/opendir(<top level>), `${NAME}…` and NAME + '…' of
  // a location, `<expression> + '…'` of an expression holding one, cwd: <top level> and the top level used otherwise
  // (anywhere but the first argument of a call judged here or a cwd); the functions also under another name the file
  // gives them (`aliasesOf`). The calls whose base resolves are kept (their ../ literals are judged here, not in C), and
  // a suffix after their literals that is not a literal is judged even when the literals stay in atlas/; for the
  // others, the literal arguments after the base (from the first one when it is a literal itself), joined, are a
  // relative path read from atlas/ (see C), and one or more `..` followed by progress/ or plans/ count as the white list
  // at any depth.
  const resolvedCalls: [number, number][] = [];
  const unresolvedCalls: { open: number; end: number; judged: Set<string> }[] = [];
  // where the first argument of a call judged here (join/resolve, a listing) and the value of a cwd start: the top level
  // used there is not "used otherwise"
  const judgedAt = new Set<number>();
  for (const m of t.matchAll(new RegExp(String.raw`(?:(?<![\w$.])${c.pathFn}(join|resolve)|(${c.aliasOf('join', 'resolve')}))\(`, 'g'))) {
    const open = m.index! + m[0].length - 1;
    const end = closeOf(t, open);
    judgedAt.add(firstArg(open));
    const a = expandSpreads(splitTop(t.slice(open + 1, end)));
    if (!a.length) continue;
    const base = c.baseOf(m[1] ?? c.alias.get(m[2])!, a[0]);
    if (base === undefined) {
      let k = literal(a[0]) !== undefined ? 0 : 1;
      const judged = new Set<string>();
      const parts: string[] = [];
      while (k < a.length && literal(a[k]) !== undefined) {
        judged.add(a[k]);
        parts.push(literal(a[k++])!);
      }
      unresolvedCalls.push({ open, end, judged });
      const rel = parts.join('/').replace(/[?#].*$/, '');
      // one or more `..` followed by progress/ or plans/ is the white list at any depth: how far the unknown base stands
      // below the top level is unknown too
      const segs = rel.split('/').filter(s => s !== '' && s !== '.');
      let ups = 0;
      while (ups < segs.length && segs[ups] === '..') ups++;
      const tail = ups >= 1 && !rel.startsWith('/') ? norm('', segs.slice(ups).join('/')) : undefined;
      if (tail && inWhiteList(tail)) {
        add(m.index!, 'w', `${t.slice(m.index!, end + 1).replace(/\s+/g, ' ').slice(0, 90)} (its base does not resolve) ${ups} × .. then ${tail}`);
        continue;
      }
      const p = rel === '' || rel.startsWith('/') ? undefined : norm('atlas', rel);
      if (p === undefined || inAtlas(p)) continue;
      const [[x, q]] = classify(p, [{ text: '', complete: true }]);
      add(m.index!, x === 'root' ? 'd' : x, `${t.slice(m.index!, end + 1).replace(/\s+/g, ' ').slice(0, 90)} (its base does not resolve) from atlas/ -> ${q}`);
      continue;
    }
    resolvedCalls.push([open, end]);
    const rest = a.slice(1);
    let p: string | undefined = base;
    let k = 0;
    while (k < rest.length && literal(rest[k]) !== undefined && p !== undefined) p = norm(p, literal(rest[k++])!);
    if (p === undefined) continue;
    let cl: [string, string][];
    if (k === rest.length) {
      if (inAtlas(p)) continue;
      cl = classify(p, [{ text: '', complete: true }]);
      if (cl[0][0] === 'root' && isDefinition(m.index!)) {
        add(m.index!, 'def', `the top level: ${lineAt(m.index!).trim().slice(0, 100)}`);
        continue;
      }
    } else {
      // a suffix that is not a literal is judged from where the literals lead, inside atlas/ too (a template may leave it:
      // `join(ATLAS, `../progress/${f}.md`)`); what stays in atlas/ or leaves the checkout is dropped
      cl = classify(p, c.values(rest[k], m.index!)).filter(([x]) => x !== 'atlas' && x !== 'out');
      if (k + 1 < rest.length) cl = cl.map(([x, q]) => [x === 'root' ? 'n' : x, q]);
    }
    for (const [x, q] of cl) add(m.index!, x, `${t.slice(m.index!, end + 1).replace(/\s+/g, ' ').slice(0, 90)} -> ${q}`);
  }
  // a listing, bare or as a member (`fs.readdirSync(`, `fsp.readdir(`, `fs.promises.readdir(`, `fs.opendirSync(`), or
  // under another name (`const { readdirSync: ls } = fs`)
  const LISTING = ['readdirSync', 'readdir', 'opendirSync', 'opendir'];
  // the argument as evalDir reads it, or a relative path (a literal or a string known whole) read from the working
  // directory (`readdirSync('..')`); C does not read again a literal listed here
  const listedAt = new Set<number>();
  for (const m of t.matchAll(new RegExp(String.raw`(?:(?<![\w$])(?:${LISTING.join('|')})|${c.aliasOf(...LISTING)})\(`, 'g'))) {
    const open = m.index! + m[0].length - 1;
    const end = closeOf(t, open);
    judgedAt.add(firstArg(open));
    const arg = splitTop(t.slice(open + 1, end))[0] ?? '';
    if ((c.evalDir(arg) ?? (c.text(arg) !== undefined ? c.baseOf('resolve', arg) : undefined)) === '') {
      add(m.index!, 'd', `lists the top level: ${m[0]}${arg.slice(0, 60)})`);
      listedAt.add(firstArg(open));
    }
  }
  // a child process whose cwd is '..' or any expression that is the top level
  for (const m of t.matchAll(/\bcwd:\s*/g)) {
    judgedAt.add(m.index! + m[0].length);
    const e = exprAt(t, m.index! + m[0].length);
    if (/^['"]\.\.\/?['"]$/.test(e) || c.evalDir(e) === '') hits.push(childAtTop(c, m.index!, tree));
  }
  // `${NAME}…` and NAME + <string or name>, for every name holding a location; `${<expression>}…` of any other
  // expression that holds one (`${import.meta.dirname}`, `${__dirname}`, `${dirname(fileURLToPath(import.meta.url))}`)
  const suffixed = (loc: string, i: number, what: string, vals: Value[]) => {
    const cl = classify(loc, vals.map(v => ({ ...v, text: v.text.replace(/^\//, '') })));
    if (cl.every(([k]) => k === 'atlas' || k === 'out')) return;
    for (const [x, q] of cl) add(i, x, `${what.replace(/\s+/g, ' ').slice(0, 80)} -> ${q}`);
  };
  // the operands after `<location> + `: strings and names, as many as are joined by +, read as one suffix
  const operands = (s: number): string[] => {
    const ops: string[] = [];
    for (let k = s; ; ) {
      const q = t[k];
      const op = q === "'" || q === '"' || q === '`' ? t.slice(k, skipString(t, k)) : /^[A-Za-z_$][\w$]*/.exec(t.slice(k))?.[0];
      if (!op) return ops;
      ops.push(op);
      const more = /^\s*\+(?![+=])\s*/.exec(t.slice(k + op.length));
      if (!more || t[k + op.length + more[0].length] === undefined) return ops;
      k += op.length + more[0].length;
    }
  };
  const joined = (ops: string[], i: number) => c.values(ops.length === 1 ? ops[0] : `\`${ops.map(o => `\${${o}}`).join('')}\``, i);
  for (const [name, loc] of c.locs) {
    for (const m of t.matchAll(new RegExp(`\`\\$\\{${esc(name)}\\}([^\`]*)\``, 'g'))) suffixed(loc, m.index!, m[0], c.values(`\`${m[1]}\``, m.index!));
    for (const m of t.matchAll(new RegExp(`(?<![\\w$.])${esc(name)}\\s*\\+\\s*`, 'g'))) {
      const ops = operands(m.index! + m[0].length);
      if (ops.length) suffixed(loc, m.index!, `${m[0]}${ops.join(' + ')}`, joined(ops, m.index!));
    }
  }
  for (const m of t.matchAll(/`\$\{/g)) {
    const close = closeOf(t, m.index! + 2);
    const expr = t.slice(m.index! + 3, close);
    if (c.locs.has(expr)) continue; // `${NAME}`, read with its name above
    const loc = c.evalDir(expr);
    if (loc === undefined) continue;
    const end = skipString(t, m.index!);
    suffixed(loc, m.index!, t.slice(m.index!, end), c.values(`\`${t.slice(close + 1, end - 1)}\``, m.index!));
  }
  // <expression> + <string or name> of an expression (not a name) that holds a location: import.meta.dirname, __dirname,
  // a call (`process.cwd()`, `path.dirname(fileURLToPath(import.meta.url))`, `join(ATLAS, '..')`), a group
  // (`(ATLAS + '/..')`) or a template (`` `${ATLAS}/..` ``)
  for (const m of t.matchAll(/(?:(?<![\w$.])(?:import\.meta\.dirname|__dirname)|[)`])\s*\+(?![+=])\s*/g)) {
    const closed = m[0][0] === ')' || m[0][0] === '`';
    const head = m[0][0] === ')' ? callStart(t, m.index!) ?? groupStart(t, m.index!) : m[0][0] === '`' ? templateStart(t, m.index!) : m.index!;
    if (head === undefined) continue;
    const expr = t.slice(head, closed ? m.index! + 1 : m.index! + /^[\w$.]+/.exec(m[0])![0].length);
    const loc = c.evalDir(expr);
    if (loc === undefined) continue;
    const ops = operands(m.index! + m[0].length);
    if (ops.length) suffixed(loc, head, `${expr} + ${ops.join(' + ')}`, joined(ops, head));
  }
  const tops = [...c.locs].filter(([, d]) => d === '').map(([n]) => n);
  for (const name of tops) {
    for (const m of t.matchAll(new RegExp(`(?<![\\w$.])${esc(name)}(?![\\w$])`, 'g'))) {
      const i = m.index!;
      if (new RegExp(`(?:const|let)\\s+${esc(name)}\\s*(?::[^=]+)?=\\s*$`).test(t.slice(Math.max(0, i - 40), i + name.length + 3))) continue;
      if (judgedAt.has(i) || t.slice(i - 2, i) === '${') continue;
      add(i, 'bare', `the top level ${name} used otherwise: ${t.slice(Math.max(0, i - 30), i + name.length + 2).replace(/\s+/g, ' ').trim()}`);
    }
  }
  // C. ../ literals that leave atlas/ (quoted, or in backticks; with substitutions, by their literal leading segments and
  // the values the substitutions resolve to), read from atlas/, outside the suffixes of new URL that A judged, the
  // arguments of a join/resolve whose base resolves (B) and those B joined for a call whose base does not; an import's
  // specifier is read from the file's directory
  for (const m of t.matchAll(/`\.\.\/[^`$\n]*\$\{/g)) {
    const i = m.index!;
    const before = t.slice(Math.max(0, i - 40), i);
    if (urlJudged.has(i) || resolvedCalls.some(([a, b]) => i > a && i < b)) continue;
    const tok = t.slice(i, skipString(t, i));
    const imported = /(?:\bfrom|\bimport\s*\(|\bimport)\s*$/.test(before);
    const cl = classify(imported ? c.dir : 'atlas', c.values(tok, i).map(v => ({ ...v, text: v.text.replace(/[?#].*$/, '') })));
    for (const [x, q] of cl) {
      if (x !== 'atlas' && x !== 'out') add(i, x === 'root' ? 'd' : x, `${imported ? 'the import' : 'the template'} ${tok.slice(0, 70)}${imported ? '' : ' from atlas/'} -> ${q}`);
    }
  }
  for (const m of t.matchAll(/(['"`])(\.\.\/[^'"`$\n]*)\1/g)) {
    const i = m.index!;
    const before = t.slice(Math.max(0, i - 40), i);
    if (urlJudged.has(i) || listedAt.has(i)) continue;
    if (resolvedCalls.some(([a, b]) => i > a && i < b)) continue;
    if (unresolvedCalls.some(u => i > u.open && i < u.end && u.judged.has(m[0]))) continue;
    const imported = /(?:\bfrom|\bimport\s*\(|\bimport)\s*$/.test(before);
    const p = norm(imported ? c.dir : 'atlas', m[2].replace(/[?#].*$/, ''));
    if (p === undefined || inAtlas(p)) continue;
    const [[x, q]] = classify(p, [{ text: '', complete: true }]);
    add(i, x === 'root' ? 'd' : x, imported ? `the import ${m[0].slice(0, 70)} -> ${q}` : `the literal ${m[0].slice(0, 70)} from atlas/ -> ${q}`);
  }
  return hits;
}

/** A child process whose working directory is the top level, at `i` (its `cwd:`): c, or c-ok when judged by its arguments. */
function childAtTop(c: Context, i: number, tree: Tree): Location {
  const t = c.src.text;
  const best = childCall(t, i);
  const loc = (cls: string, what: string): Location => ({ file: c.src.path, line: lineOf(t, i), cls, what });
  if (!best) return loc('c', 'a child process at the top level: the call is not found');
  const a = splitTop(t.slice(best.open + 1, best.end));
  const text = t.slice(best.at, best.end + 1).replace(/\s+/g, ' ').slice(0, 140);
  const prog = a[0] ?? '';
  const argv = (a[1] ?? '').trim();
  const items = argv.startsWith('[') ? splitTop(argv.slice(1, -1)) : [argv];
  const why: string[] = [];
  if (prog !== 'process.execPath' && literal(prog) !== 'node') why.push(`program ${prog.slice(0, 40)}`);
  // a location (`path.join(ATLAS, …)`), or a literal path read from the working directory, the top level
  const lit = items.length ? literal(items[0]) : undefined;
  const script = items.length ? c.evalDir(items[0]) ?? (lit === undefined ? undefined : norm('', lit)) : undefined;
  if (!why.length) {
    if (script === undefined || !inAtlas(script) || !tree.exists(script)) why.push(`script ${(items[0] ?? '').slice(0, 50)} is not a literal path in atlas/`);
    else {
      const cwdReader = tree.readsWorkingDirectory(script);
      if (cwdReader) why.push(`${cwdReader} locates files by the working directory`);
    }
  }
  for (const it of items.slice(1)) {
    const v = literal(it);
    if (v !== undefined) {
      const p = norm('', v);
      if (p !== undefined && (p === '' || inWhiteList(p))) why.push(`argument ${it.slice(0, 50)} at the top level`);
      continue;
    }
    const d = c.evalDir(it);
    if (d !== undefined && !inAtlas(d) && (d === '' || inWhiteList(d))) why.push(`argument ${it.slice(0, 50)} -> ${d || '<top level>'}`);
  }
  return why.length ? loc('c', `a child process at the top level, not judged by its arguments (${why.join('; ')}): ${text}`)
    : loc('c-ok', `a child process at the top level, judged by its arguments: ${text}`);
}

/** The locations of one Python test file (atlas/deploy/tests run in atlas/deploy). */
export function scanPyTest(src: Source): Location[] {
  const t = src.text;
  const consts = new Map<string, string>();
  const hits: Location[] = [];
  // `p` up `n` directories, undefined above the top level (out of bounds, not reported)
  const up = (p: string, n: number): string | undefined => {
    for (let k = 0; k < n; k++) {
      if (p === '' || p === '.') return undefined;
      p = path.posix.dirname(p);
    }
    return p === '.' ? '' : p;
  };
  // the steps of a chain after its start, in any order: `.parent` one up, `.parents[n]` n + 1 up, `.joinpath('<literal>',
  // …)` read as `/ '<segment>'…` (a segment that is not a literal ends the reading there, so it must end the chain)
  const walk = (from: string | undefined, rest: string): string | undefined => {
    let p = from;
    let s = rest;
    while (s !== '' && p !== undefined) {
      let x = /^\.parents\[(\d+)\]/.exec(s);
      if (x) { p = up(p, Number(x[1]) + 1); s = s.slice(x[0].length); continue; }
      x = /^\.parent(?![\w(])/.exec(s);
      if (x) { p = up(p, 1); s = s.slice(x[0].length); continue; }
      if (!s.startsWith('.joinpath(')) return undefined;
      const close = closeOf(s, '.joinpath'.length);
      for (const a of splitTop(s.slice('.joinpath('.length, close))) {
        const v = literal(a);
        if (v === undefined) return s.slice(close + 1).trim() === '' ? p : undefined;
        p = norm(p, v);
        if (p === undefined) return undefined;
      }
      s = s.slice(close + 1);
    }
    return p;
  };
  const SEGMENT = /\s*\/\s*(['"])([^'"\n]*)\1\s*$/;
  const ev = (expr: string): string | undefined => {
    // `.resolve(…)` and `.absolute()` anywhere in a chain do not change where it stands
    let e = expr.trim().replace(/\s+#.*$/, '').replace(/\.resolve\([^)]*\)|\.absolute\(\)/g, '');
    // a chain followed by / '<segment>'…
    const segments: string[] = [];
    for (let s = SEGMENT.exec(e); s; s = SEGMENT.exec(e)) {
      segments.unshift(s[2]);
      e = e.slice(0, s.index).trim();
    }
    if (segments.length) {
      let p = ev(e);
      for (const s of segments) p = p === undefined ? undefined : norm(p, s);
      return p;
    }
    // os.path.join(<chain>, '<segment>'…): the location up to the first segment that is not a literal
    let m = /^os\.path\.join\(([\s\S]*)\)$/.exec(e);
    if (m && closeOf(e, e.indexOf('(')) === e.length - 1) {
      const a = splitTop(m[1]);
      let p = a.length ? ev(a[0]) : undefined;
      for (const x of a.slice(1)) {
        const v = literal(x);
        if (v === undefined || p === undefined) break;
        p = norm(p, v);
      }
      return p;
    }
    // Path(__file__), with pathlib. and Pure(Posix)Path, of __file__, of os.path.abspath/realpath(__file__) or of
    // os.path.dirname(<one of those>) (a directory up), then its steps (`walk`)
    m = /^(?:pathlib\.)?(?:Pure(?:Posix)?)?Path\(\s*(?:__file__|os\.path\.(?:abspath|realpath)\(\s*__file__\s*\)|(os\.path\.dirname\(\s*(?:__file__|os\.path\.(?:abspath|realpath)\(\s*__file__\s*\))\s*\)))\s*\)/.exec(e);
    if (m) return walk(up(src.path, m[1] ? 1 : 0), e.slice(m[0].length));
    m = /^((?:os\.path\.dirname\()+)\s*(?:os\.path\.(?:abspath|realpath)\()?__file__\)*$/.exec(e);
    if (m) return up(src.path, (m[1].match(/dirname\(/g) ?? []).length);
    // the working directory: Path.cwd(), Path(os.getcwd()) and Path(os.path.abspath/realpath(os.getcwd()))
    m = /^(?:(?:pathlib\.)?Path\.cwd\(\)|(?:pathlib\.)?(?:Pure(?:Posix)?)?Path\(\s*(?:os\.getcwd\(\)|os\.path\.(?:abspath|realpath)\(\s*os\.getcwd\(\)\s*\))\s*\)|os\.getcwd\(\))/.exec(e);
    if (m) return walk('atlas/deploy', e.slice(m[0].length));
    m = /^[A-Za-z_]\w*/.exec(e);
    if (m && consts.has(m[0])) return walk(consts.get(m[0])!, e.slice(m[0].length));
    return undefined;
  };
  const hit = (i: number, v: string, what: string) => {
    if (!inAtlas(v)) hits.push({ file: src.path, line: lineOf(t, i), cls: v === '' || inWhiteList(v) ? 'n' : 'ok', what: `${what.slice(0, 80)} -> ${v || '<top level>'}` });
  };
  // assignments of a location; then every chain elsewhere in the text, from an anchor or a constant holding a location
  const seen: [number, number][] = [];
  for (const m of t.matchAll(/^[ \t]*([A-Za-z_]\w*)[ \t]*(?::[^=\n]+)?=[ \t]*(.+)$/gm)) {
    const v = ev(m[2]);
    if (v === undefined) continue;
    consts.set(m[1], v);
    seen.push([m.index!, m.index! + m[0].length]);
    hit(m.index!, v, `${m[1]} = ${m[2].trim()}`);
  }
  const names = [...consts.keys()].map(esc).join('|');
  // the starts: Path(…) of __file__ or os.… (with pathlib. and Pure(Posix)Path; read to its closing parenthesis),
  // Path.cwd(), os.getcwd(), os.path.join/dirname(…) and the names holding a location
  const start = new RegExp(`(?<![\\w.])(?:(?:pathlib\\.)?(?:Pure(?:Posix)?)?Path\\((?=\\s*(?:__file__|os\\.))|(?:pathlib\\.)?Path\\.cwd\\(\\)|os\\.getcwd\\(\\)|os\\.path\\.(?:join|dirname)\\(${names ? `|(?:${names})(?![\\w(])` : ''})`, 'g');
  for (const m of t.matchAll(start)) {
    const i = m.index!;
    if (seen.some(([a, b]) => i >= a && i < b)) continue;
    let end = m[0].endsWith('(') ? closeOf(t, i + m[0].length - 1) + 1 : i + m[0].length;
    // its steps (`.resolve(…)`, `.absolute()`, `.parent`, `.parents[n]`, `.joinpath(…)`), then / '<segment>'…
    for (;;) {
      const x = /^(?:\.resolve\([^)]*\)|\.absolute\(\)|\.parent\b|\.parents\[\d+\])/.exec(t.slice(end));
      if (x) end += x[0].length;
      else if (t.startsWith('.joinpath(', end)) end = closeOf(t, end + '.joinpath'.length) + 1;
      else break;
    }
    for (let x = /^\s*\/\s*(['"])[^'"\n]*\1/.exec(t.slice(end)); x; x = /^\s*\/\s*(['"])[^'"\n]*\1/.exec(t.slice(end))) end += x[0].length;
    const chain = t.slice(i, end);
    const v = ev(chain);
    if (v === undefined) continue;
    seen.push([i, end]);
    if (consts.has(chain.trim())) continue; // a constant alone: its assignment is the location
    hit(i, v, chain.replace(/\s+/g, ' '));
  }
  for (const m of t.matchAll(/cwd\s*=\s*['"]\.\.\/\.\.\/?['"]/g)) hits.push({ file: src.path, line: lineOf(t, m.index!), cls: 'c', what: 'a child process at the top level' });
  for (const m of t.matchAll(/(['"])(\.\.\/[^'"\n]*)\1/g)) {
    const p = norm('atlas/deploy', m[2]);
    if (p === undefined || inAtlas(p)) continue;
    hits.push({ file: src.path, line: lineOf(t, m.index!), cls: p === '' ? 'd' : inWhiteList(p) ? 'w' : 'ok', what: `the literal ${m[0]} from atlas/deploy -> ${p || '<top level>'}` });
  }
  return hits;
}

// ---------------------------------------------------------------------------------------------------------------
// The tree: atlas/ on disk (or any reader of paths from the top level), its sources and the exports of its modules.

const SKIP = new Set(['node_modules', 'dist', '.cache', 'public', 'test-results', 'playwright-report', '.pydeps', '__pycache__', 'build']);

export class Tree {
  private readonly cache = new Map<string, Context | undefined>();
  private readonly sources = new Map<string, Source | undefined>();

  /** `files`: every file of atlas/ (paths from the top level); `read` gives a file's text. */
  constructor(readonly files: readonly string[], private readonly read: Reader) {}

  /** The tree of the directory `atlas` on disk. */
  static ofDisk(atlas: string): Tree {
    const root = path.dirname(atlas);
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (SKIP.has(e.name)) continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.isFile()) files.push(path.relative(root, p).split(path.sep).join('/'));
      }
    };
    walk(atlas);
    files.sort(byCodePoint);
    return new Tree(files, p => {
      const f = path.join(root, p);
      return existsSync(f) && statSync(f).isFile() ? readFileSync(f, 'utf8') : undefined;
    });
  }

  /** This tree with the files `extra` (path from the top level -> text) added, or put in place of its own. */
  with(extra: Readonly<Record<string, string>>): Tree {
    const files = [...new Set([...this.files, ...Object.keys(extra)])].sort(byCodePoint);
    return new Tree(files, p => (Object.hasOwn(extra, p) ? extra[p] : this.read(p)));
  }

  exists(p: string): boolean {
    return this.files.includes(p) || this.files.includes(`${p}.ts`);
  }

  source(p: string): Source | undefined {
    if (!this.sources.has(p)) {
      const text = this.read(p) ?? this.read(`${p}.ts`);
      this.sources.set(p, text === undefined ? undefined : { path: this.read(p) === undefined ? `${p}.ts` : p, text: p.endsWith('.py') ? text : blankComments(text) });
    }
    return this.sources.get(p);
  }

  context(p: string): Context | undefined {
    if (!this.cache.has(p)) {
      const s = this.source(p);
      this.cache.set(p, undefined);
      this.cache.set(p, s ? new Context(s, this) : undefined);
    }
    return this.cache.get(p);
  }

  /** An `export const NAME = <string>` or `= [<items>]` of the module `p`. */
  exported(p: string, name: string): { kind: 'string' | 'array'; value: string } | undefined {
    const s = this.source(p);
    if (!s) return undefined;
    const m = new RegExp(`^export const ${esc(name)}\\s*(?::[^=]+)?=\\s*`, 'm').exec(s.text);
    if (!m) return undefined;
    const start = m.index + m[0].length;
    const c = s.text[start];
    if (c === "'" || c === '"' || c === '`') {
      const v = literal(s.text.slice(start, skipString(s.text, start)));
      return v === undefined ? undefined : { kind: 'string', value: v };
    }
    if (c === '[') return { kind: 'array', value: s.text.slice(start + 1, closeOf(s.text, start)) };
    return undefined;
  }

  /** The first of the script `p` and the atlas/ modules it imports that has `process.cwd()`, else undefined. */
  readsWorkingDirectory(p: string, seen = new Set<string>()): string | undefined {
    if (seen.has(p)) return undefined;
    seen.add(p);
    const s = this.source(p);
    if (!s) return undefined;
    if (/\bprocess\.cwd\(\)/.test(s.text)) return s.path;
    for (const m of s.text.matchAll(/(?:from|import\()\s*['"](\.[^'"]+)['"]/g)) {
      const q = norm(path.posix.dirname(s.path), m[1]);
      if (q !== undefined && inAtlas(q)) {
        const r = this.readsWorkingDirectory(q, seen);
        if (r) return r;
      }
    }
    return undefined;
  }

  /** The test files the test side scans. */
  testFiles(): string[] {
    return this.files.filter(f => (f.startsWith('atlas/tests/') && f.endsWith('.ts')) || (f.startsWith('atlas/deploy/tests/') && f.endsWith('.py')));
  }

  /** The non-test modules the module side reads. */
  moduleFiles(): string[] {
    return this.files.filter(f => /\.(?:ts|mts|mjs|js|py)$/.test(f) && !/^atlas\/(?:tests|deploy\/tests|e2e)\//.test(f));
  }
}

// ---------------------------------------------------------------------------------------------------------------
// The test side over the tree.

/** Every location of the test side, and the files with a reported class. */
export function testSide(tree: Tree): { locations: Location[]; reported: Map<string, Set<string>> } {
  const locations: Location[] = [];
  for (const f of tree.testFiles()) {
    const s = tree.source(f);
    if (!s) continue;
    locations.push(...(f.endsWith('.py') ? scanPyTest(s) : scanTsTest(s, tree)));
  }
  const reported = new Map<string, Set<string>>();
  for (const l of locations) {
    if (!REPORTED.has(l.cls)) continue;
    if (!reported.has(l.file)) reported.set(l.file, new Set());
    reported.get(l.file)!.add(l.cls);
  }
  return { locations, reported };
}

// ---------------------------------------------------------------------------------------------------------------
// The module side.

/** One row of the module list: a module (relative to `atlas/`), whether its default reads the white list, its rule. */
export interface Anchor {
  module: string;
  defaultReads: boolean;
  rule: string;
}

const ANCHORS_HEADER = 'module\tdefault_reads\trule';

/**
 * Reads the module list: the header `module<TAB>default_reads<TAB>rule`, one row per module in code point order,
 * `default_reads` `yes` or `no`; a `yes` row's rule is one or more clauses separated by `; ` (`parseRule`), a `no`
 * row's rule says why. Another header, a row without three cells, a path that is not relative, a module listed twice
 * or out of order, a rule that does not read and a list without a row throw.
 */
export function parseCheckoutAnchors(text: string, name = CHECKOUT_ANCHORS): Anchor[] {
  if (!text.endsWith('\n')) throw new Error(`${name}: the last line does not end with a newline`);
  const lines = text.slice(0, -1).split('\n');
  if (lines[0] !== ANCHORS_HEADER) throw new Error(`${name}:1: the header is not ${JSON.stringify(ANCHORS_HEADER)}`);
  if (lines.length === 1) throw new Error(`${name}: the list has no row`);
  const rows: Anchor[] = [];
  for (const [i, line] of lines.slice(1).entries()) {
    const where = `${name}:${i + 2}`;
    const cells = line.split('\t');
    if (cells.length !== 3) throw new Error(`${where}: ${cells.length} cells, not 3`);
    const [module, reads, rule] = cells as [string, string, string];
    if (module === '' || module.split('/').some(p => p === '' || p === '.' || p === '..')) throw new Error(`${where}: not a relative /-separated path: ${JSON.stringify(module)}`);
    if (reads !== 'yes' && reads !== 'no') throw new Error(`${where}: default_reads ${JSON.stringify(reads)} is not yes or no`);
    if (rule.trim() === '') throw new Error(`${where}: the rule is empty`);
    if (reads === 'yes') parseRule(rule, where);
    const before = rows.at(-1);
    if (before && byCodePoint(before.module, module) >= 0) throw new Error(`${where}: ${module} is listed twice or out of code point order`);
    rows.push({ module, defaultReads: reads === 'yes', rule });
  }
  return rows;
}

/** One clause of a rule: the entry (`cli` or an export) and what a call passes. */
export interface Clause {
  entry: string;
  kind: 'flag' | 'flag-if' | 'key' | 'never' | 'never-if';
  value: string;
  if?: string;
}

/**
 * The clauses of a `yes` row's rule: `<entry> <flag>`, `<entry> <flag> if <flag>`, `<entry> {<key>}`, `<entry> never`
 * and `<entry> never if <flag>` (a call holding the flag reads the checkout; without it the module stops first).
 */
export function parseRule(rule: string, where = 'rule'): Clause[] {
  return rule.split('; ').map(part => {
    let m = /^([A-Za-z_$][\w$]*) (--[a-z][a-z0-9-]*) if (--[a-z][a-z0-9-]*)$/.exec(part);
    if (m) return { entry: m[1], kind: 'flag-if', value: m[2], if: m[3] };
    m = /^([A-Za-z_$][\w$]*) (--[a-z][a-z0-9-]*)$/.exec(part);
    if (m) return { entry: m[1], kind: 'flag', value: m[2] };
    m = /^([A-Za-z_$][\w$]*) \{([A-Za-z_$][\w$]*)\}$/.exec(part);
    if (m) return { entry: m[1], kind: 'key', value: m[2] };
    m = /^([A-Za-z_$][\w$]*) never if (--[a-z][a-z0-9-]*)$/.exec(part);
    if (m) return { entry: m[1], kind: 'never-if', value: '', if: m[2] };
    m = /^([A-Za-z_$][\w$]*) never$/.exec(part);
    if (m) return { entry: m[1], kind: 'never', value: '' };
    throw new Error(`${where}: the clause ${JSON.stringify(part)} is not <entry> <flag>, <entry> <flag> if <flag>, <entry> {<key>}, <entry> never or <entry> never if <flag>`);
  });
}

/** The lines of a module anchored at the top level (from import.meta.url or __file__, not from the working directory). */
export function anchorsOf(src: Source, tree: Tree): number[] {
  const t = src.text;
  const out = new Set<number>();
  if (src.path.endsWith('.py')) {
    for (const l of scanPyTest(src)) if (l.what.includes('__file__')) out.add(l.line);
    return [...out].sort((a, b) => a - b);
  }
  const c = new Context(src, tree);
  for (const [name, d] of c.locs) {
    if (inAtlas(d)) continue;
    const m = new RegExp(`\\b(?:const|let)\\s+${esc(name)}\\b`).exec(t);
    // a location from the working directory is not an anchor of the module (it is run from anywhere)
    if (m && !/process\.cwd\(\)/.test(c.defs.get(name) ?? '')) out.add(lineOf(t, m.index));
  }
  for (const m of t.matchAll(new RegExp(NEW_URL, 'g'))) {
    const end = closeOf(t, m.index! + m[0].length - 1);
    const a = splitTop(t.slice(m.index! + m[0].length, end));
    if (a.length === 2 && a[1] === 'import.meta.url') {
      const v = literal(a[0]);
      const p = v === undefined ? undefined : norm(c.dir, v);
      if (p !== undefined && !inAtlas(p)) out.add(lineOf(t, m.index!));
    }
  }
  for (const m of t.matchAll(new RegExp(String.raw`(?:(?<![\w$.])${c.pathFn}(?:join|resolve)|${c.aliasOf('join', 'resolve')})\(`, 'g'))) {
    const end = closeOf(t, m.index! + m[0].length - 1);
    const a = splitTop(t.slice(m.index! + m[0].length, end));
    if (a.length < 2) continue;
    const base = c.evalDir(a[0]);
    if (base === undefined || !inAtlas(base) || /process\.cwd\(\)/.test(a[0])) continue;
    const v = literal(a[1]);
    const p = v === undefined ? undefined : norm(base, v);
    if (p !== undefined && !inAtlas(p)) out.add(lineOf(t, m.index!));
  }
  // git rev-parse's option, written so that this line does not anchor this module
  for (const m of t.matchAll(/show[-]toplevel/g)) out.add(lineOf(t, m.index!));
  return [...out].sort((a, b) => a - b);
}

/** The non-test modules of atlas/ anchored at the top level, relative to atlas/, with their lines. */
export function checkoutAnchors(tree: Tree): Map<string, number[]> {
  const out = new Map<string, number[]>();
  for (const f of tree.moduleFiles()) {
    const s = tree.source(f);
    if (!s) continue;
    const lines = anchorsOf(s, tree);
    if (lines.length) out.set(f.slice('atlas/'.length), lines);
  }
  return out;
}

/** One call of a listed module by a test, judged; `entry` is '' for a mention of the module no rule judges (`judgeCalls`). */
export interface Call {
  file: string;
  line: number;
  module: string;
  entry: string;
  ok: boolean;
  why: string;
}

/** The enclosing function of `i`: its name, its parameters and where it starts, or undefined. */
function enclosing(t: string, i: number): { name: string; params: string[]; at: number } | undefined {
  let best: { name: string; params: string[]; at: number } | undefined;
  const re = /(?:async\s+)?function\s+([\w$]+)\s*(?:<[^>]*>)?\s*\(|(?:const|let)\s+([\w$]+)\s*=\s*(?:async\s*)?\(/g;
  for (const m of t.slice(0, i).matchAll(re)) {
    const open = m.index! + m[0].length - 1;
    const close = closeOf(t, open);
    // the body: a `{` that ends the line of the closing parenthesis (a function, or an arrow with a block; a return
    // type before it may hold braces of its own), else an expression arrow on that line, to its end or bracket
    const eol = t.indexOf('\n', close) === -1 ? t.length : t.indexOf('\n', close);
    const rest = t.slice(close + 1, eol);
    let end: number;
    if (/\{\s*$/.test(rest)) end = closeOf(t, close + 1 + rest.lastIndexOf('{'));
    else if (/^\s*(?::[^=]*)?=>/.test(rest)) {
      const s0 = close + 1 + rest.indexOf('=>') + 2;
      const s = s0 + (/^\s*/.exec(t.slice(s0))?.[0].length ?? 0);
      end = t[s] === '(' ? closeOf(t, s) : eol;
    } else continue;
    if (i > close && i <= end) {
      const params = splitTop(t.slice(open + 1, close)).map(p => p.replace(/^\.\.\./, '').split(/[:=?]/)[0].trim()).filter(Boolean);
      best = { name: m[1] ?? m[2], params, at: m.index! };
    }
  }
  return best;
}

/** The calls of the function `name` in `t` (not its definition): where each starts and its arguments. */
function callsOf(t: string, name: string): { at: number; args: string[]; end: number }[] {
  const out: { at: number; args: string[]; end: number }[] = [];
  for (const m of t.matchAll(new RegExp(`(?<![\\w$.])${esc(name)}\\(`, 'g'))) {
    const before = t.slice(Math.max(0, m.index! - 20), m.index!);
    if (/function\s+$/.test(before) || new RegExp(`(?:const|let)\\s+$`).test(before)) continue;
    const open = m.index! + m[0].length - 1;
    const end = closeOf(t, open);
    out.push({ at: m.index!, args: splitTop(t.slice(open + 1, end)), end });
  }
  return out;
}

/** A shell command, whose words `variants` takes too: a word of it runs a script, or it starts with a substitution (`${TSX} …`). */
const COMMAND = /(?:^|[/\s])(?:tsx|node|npm|npx)\s|^\$\{/;

/**
 * The variants of what a call's arguments `expr` (used at `at`) hold: the literal strings, the keys of object literals
 * and the location each variant is reported at. A parameter of the enclosing function gives one variant per caller of
 * that function in the file (one level); a constant gives its value; a call of a helper of the file its body.
 */
function variants(t: string, expr: string, at: number, depth = 0): { at: number; tokens: Set<string> }[] {
  const tokens = new Set<string>();
  const own = (e: string, d: number) => {
    for (const m of e.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) for (const w of [m[2], ...(COMMAND.test(m[2]) ? m[2].split(/\s+/) : [])]) tokens.add(w);
    for (const m of e.matchAll(/[{,]\s*([A-Za-z_$][\w$]*)\s*(?=[:,}])/g)) tokens.add(`{${m[1]}}`);
    if (d > 2) return;
    // identifiers outside the strings; a spread's name counts
    const code = e.replace(/(['"`])(?:(?!\1)[^\\\n]|\\.)*\1/g, m => ' '.repeat(m.length)).replace(/\.\.\./g, '   ');
    for (const m of code.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)(\s*\()?/g)) {
      const name = m[1];
      if (m[2]) {
        const def = new RegExp(`(?:const|let)\\s+${esc(name)}\\s*=\\s*(?:async\\s*)?\\([^)]*\\)[^=]*=>|function\\s+${esc(name)}\\s*\\(`).exec(t);
        if (def) {
          const open = t.indexOf('(', def.index + def[0].indexOf(name) + name.length);
          const close = closeOf(t, open);
          const rest = t.slice(close + 1);
          const brace = /^\s*(?::[^{=]*)?(?:=>\s*)?\{/.exec(rest);
          const body = brace ? t.slice(close + 1, closeOf(t, close + brace[0].length)) : t.slice(close + 1, t.indexOf('\n', close + 1) === -1 ? t.length : t.indexOf('\n', close + 1));
          own(body, d + 1);
        }
        continue;
      }
      // the nearest definition before the call, else the first one
      let def: RegExpExecArray | undefined;
      for (const x of t.matchAll(new RegExp(`(?:const|let)\\s+${esc(name)}\\s*(?::[^=;\\n]+)?=\\s*`, 'g'))) if (!def || x.index! < at) def = x;
      if (def) {
        const s = def.index! + def[0].length;
        const e = t[s] === '[' ? closeOf(t, s) + 1 : t.indexOf('\n', s) === -1 ? t.length : t.indexOf('\n', s);
        // not the definition the call itself sits in
        if (!(at >= def.index! && at <= e)) own(t.slice(s, e), d + 1);
      }
    }
  };
  own(expr, depth);
  const fn = depth < 1 ? enclosing(t, at) : undefined;
  const bare = expr.replace(/\.\.\./g, '   ');
  const used = fn?.params.filter(p => new RegExp(`(?<![\\w$.])${esc(p)}(?![\\w$])`).test(bare)) ?? [];
  if (!fn || used.length === 0) return [{ at, tokens }];
  const out: { at: number; tokens: Set<string> }[] = [];
  for (const call of callsOf(t, fn.name)) {
    if (call.at >= fn.at && call.at <= at && t.slice(fn.at, call.at).split('\n').length === 1) continue;
    const parts = used.map(p => call.args[fn.params.indexOf(p)] ?? '').join(', ');
    for (const v of variants(t, parts, call.at, depth + 1)) out.push({ at: v.at, tokens: new Set([...tokens, ...v.tokens]) });
  }
  return out.length ? out : [{ at, tokens }];
}

/** `const { a, b: c } = await import('<module>')`: the items, the quote and the module. */
const DYNAMIC_DESTRUCTURED = /(?:const|let|var)\s*\{([^}]*)\}\s*=\s*await\s+import\(\s*(['"`])([^'"`$\n]+)\2\s*\)/g;
/** `const w = await import('<module>')`: the name, the quote and the module. */
const DYNAMIC_NAMESPACE = /(?:const|let|var)\s+([\w$]+)\s*=\s*await\s+import\(\s*(['"`])([^'"`$\n]+)\2\s*\)/g;
/** A static import whose names the rules read (`import { … } from`, `import * as … from`, `import type …`), up to its specifier. */
const STATIC_IMPORT = /\bimport\s*(?:type\s+)?(?:\{[^}]*\}|\*\s*as\s+[\w$]+)\s*from\s*(?=['"])/g;

/**
 * The constant whose value holds the position `i` (`const NAME = <value>`): its name, where its definition and its value
 * start and where it ends.
 */
function constantAround(t: string, i: number): { name: string; at: number; value: number; end: number } | undefined {
  let best: { name: string; at: number; value: number; end: number } | undefined;
  for (const m of t.slice(0, i).matchAll(/(?:const|let)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;\n]+)?=\s*/g)) {
    const end = exprEnd(t, m.index! + m[0].length);
    if (end > i) best = { name: m[1], at: m.index!, value: m.index! + m[0].length, end };
  }
  return best;
}

/** The innermost bracket (`(`, `[` or `{`) open at `i` in `code` (its strings and comments blanked): its index, or -1. */
function openAt(code: string, i: number): number {
  let depth = 0;
  for (let k = i - 1; k >= 0; k--) {
    const c = code[k];
    if (c === ')' || c === ']' || c === '}') depth++;
    else if (c === '(' || c === '[' || c === '{') {
      if (depth === 0) return k;
      depth--;
    }
  }
  return -1;
}

/** Whether `[i, e)` of `code` stands alone as an item of an array literal (`[a, x, b]`, also spread: `[...x]`). */
function arrayItem(code: string, i: number, e: number): boolean {
  const o = openAt(code, i);
  if (o < 0 || code[o] !== '[') return false;
  const lead = code.slice(Math.max(0, o - 40), o);
  if (/[\w$)\]]\s*$/.test(lead) && !/(?<![\w$.])(?:return|await|yield|typeof|void|case|in|of)\s*$/.test(lead)) return false; // a subscript
  const before = code.slice(o + 1, i).replace(/\.\.\.\s*$/, '').trimEnd();
  const after = code.slice(e).trimStart();
  return (before === '' || before.endsWith(',')) && (after.startsWith(']') || after.startsWith(','));
}

/** Whether `[i, e)` of `code` stands alone as an argument of a call (`f(a, x)`, also spread: `f(...x)`). */
function callArgument(code: string, i: number, e: number): boolean {
  const o = openAt(code, i);
  if (o < 0 || code[o] !== '(') return false;
  const lead = code.slice(Math.max(0, o - 40), o);
  if (!/[\w$)\]]\s*$/.test(lead) || /(?<![\w$.])(?:if|for|while|switch|catch|return|await|yield|typeof|void|case|in|of)\s*$/.test(lead)) return false; // a group
  const before = code.slice(o + 1, i).replace(/\.\.\.\s*$/, '').trimEnd();
  const after = code.slice(e).trimStart();
  return (before === '' || before.endsWith(',')) && (after.startsWith(')') || after.startsWith(','));
}

/** The string and template literals of `code` (strings blanked): where each starts and ends; a template's substitutions are not entered. */
function literalsOf(code: string): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k < code.length; k++) {
    const c = code[k];
    if (c !== "'" && c !== '"' && c !== '`') continue;
    const e = skipString(code, k);
    out.push([k, e]);
    k = e - 1;
  }
  return out;
}

/** Where the operand of `+` that ends at `end` (exclusive) starts: a string, a template, a call, a group or a name. */
function operandStart(t: string, end: number): number | undefined {
  const ch = t[end - 1];
  if (ch === "'" || ch === '"') {
    for (let k = end - 2; k >= Math.max(0, end - 600); k--) if (t[k] === ch && skipString(t, k) === end) return k;
    return undefined;
  }
  if (ch === '`') return templateStart(t, end - 1);
  if (ch === ')') return callStart(t, end - 1) ?? groupStart(t, end - 1);
  const m = /(?<![\w$.])[A-Za-z_$][\w$.]*$/.exec(t.slice(Math.max(0, end - 200), end));
  return m ? end - m[0].length : undefined;
}

/** The spellings of a module's path a test may give: as listed, with `.js` for `.ts`, and without its extension. */
function spellings(module: string): string[] {
  return [...new Set([module, module.replace(/\.ts$/, '.js'), module.replace(/\.(?:ts|mts|js|mjs)$/, '')])];
}

/** Whether the location `p` (from the top level) is the module `module` of atlas/ under one of its spellings. */
function isModule(p: string | undefined, module: string): boolean {
  const q = p?.replace(/[?#].*$/, ''); // without a specifier's query or hash
  return q !== undefined && spellings(module).some(s => q === `atlas/${s}`);
}

/** Whether the call at `at` sits in an `expect(…)` asserted to be the usage error 2 (`.toBe(2)`). */
function usageError(t: string, at: number): boolean {
  for (const m of t.slice(Math.max(0, at - 300), at).matchAll(/expect\(/g)) {
    const open = Math.max(0, at - 300) + m.index! + m[0].length - 1;
    const close = closeOf(t, open);
    if (close < at) continue;
    if (/^\s*\.toBe\(\s*2\s*\)/.test(t.slice(close + 1)) || /^\s*\.code\)\s*\.toBe\(\s*2\s*\)/.test(t.slice(close + 1))) return true;
  }
  return false;
}

/** The npm scripts of package.json that run a module: script name -> module (relative to atlas/). */
export function npmScripts(packageJson: string): Map<string, string> {
  const out = new Map<string, string>();
  const scripts = (JSON.parse(packageJson) as { scripts?: Record<string, string> }).scripts ?? {};
  for (const [name, cmd] of Object.entries(scripts)) {
    const m = /^(?:tsx|node)\s+(\S+\.(?:ts|mjs|js))(?:\s|$)/.exec(cmd);
    if (m) out.set(name, m[1]);
  }
  return out;
}

/**
 * The calls of the `yes` modules of `anchors` in one test file, each judged by its module's rule; `tree` gives the
 * constants a file imports from atlas/. A mention of a module (its path, as `spellings` gives it: a string or template
 * without whitespace resolved from the file's directory when it starts with `./` or `../`, else from atlas/ (or from
 * the top level when it starts with `atlas/`), or an expression locating it, `evalDir`; its path split over literals in
 * a row, in a shell command or in an imported constant; an npm script running it) is judged where it stands in a call
 * the rules read: a child process around it (by
 * the `cli` clause), an import the rules read (above), or a constant holding it (its value is the mention, an array
 * with it as an item, or an expression locating the module), then where that constant is used (four constants deep). A
 * mention judged nowhere is reported as a call no rule judges when it locates the module (it is imported, loaded or run
 * some other way: `(await import(…)).run(…)`, `import(…).then(…)`, `require(…)`, `await import(<a URL or a
 * constant>)`), or, named from atlas/, when it stands as an item of an array (an argument list for a helper) or, from a
 * constant holding it so, as an argument of a call; a path compared or printed (`c.module === 'ledger/x.ts'`,
 * `readFileSync(S)` of a constant) is not a call.
 */
export function judgeCalls(src: Source, anchors: readonly Anchor[], scripts: ReadonlyMap<string, string>, tree: Tree = new Tree([], () => undefined)): Call[] {
  const t = src.text;
  const dir = path.posix.dirname(src.path);
  const out: Call[] = [];
  const code = blankComments(t, true); // the calls, constants and uses around a mention, outside strings
  const c = new Context(src, tree);
  const lineAt = (i: number) => t.slice(t.lastIndexOf('\n', i) + 1, t.indexOf('\n', i) === -1 ? t.length : t.indexOf('\n', i)).replace(/\s+/g, ' ').trim().slice(0, 100);
  // the specifiers of the imports the rules read (their names are judged below)
  const readImports = new Set<number>();
  for (const m of code.matchAll(STATIC_IMPORT)) readImports.add(m.index! + m[0].length);
  for (const re of [DYNAMIC_DESTRUCTURED, DYNAMIC_NAMESPACE]) for (const m of t.matchAll(re)) readImports.add(m.index! + m[0].lastIndexOf(m[2] + m[3]));
  const literals = literalsOf(code).map(([s, e]) => {
    const v = c.text(t.slice(s, e));
    const parts = v === undefined ? templateParts(t.slice(s, e)) : undefined;
    const whole = v ?? /^[^\s?#]*\w(?=[?#])/.exec(parts?.[0].s ?? '')?.[0]; // a template's path is whole before its query or hash
    return { s, e, v: whole, tail: (whole ?? parts?.[parts.length - 1].s)?.replace(/(?<=\w)[?#].*$/s, ''), words: (v ?? parts?.map(p => p.s ?? '$').join('') ?? '').split(/[\s'"();|&<>]+/).map(w => w.replace(/^\$/, '')) };
  });
  // the constants imported from another file of atlas/: the text or the location each holds
  const given = [...c.imports].flatMap(([local, { module, name }]) => {
    const from = new RegExp(`^export const ${esc(name)}\\b`, 'm').test(tree.source(module)?.text ?? '') ? tree.context(module) : undefined;
    return from ? [{ local, from: from.dir, v: from.strings.get(name), loc: from.locs.get(name) }] : [];
  });
  for (const a of anchors) {
    if (!a.defaultReads) continue;
    const clauses = parseRule(a.rule);
    const judge = (entry: string, clause: Clause | undefined, expr: string, at: number) => {
      if (!clause) return;
      for (const v of variants(t, expr, at)) {
        const line = lineOf(t, v.at);
        if (usageError(t, v.at)) {
          out.push({ file: src.path, line, module: a.module, entry, ok: true, why: 'asserted to end in the usage error' });
          continue;
        }
        let ok: boolean;
        let why: string;
        if (clause.kind === 'never') [ok, why] = [false, 'never called by the tests outside the list'];
        else if (clause.kind === 'never-if') [ok, why] = [!v.tokens.has(clause.if!), v.tokens.has(clause.if!) ? `${clause.if} given` : `no ${clause.if}`];
        else if (clause.kind === 'key') [ok, why] = [v.tokens.has(`{${clause.value}}`), `${v.tokens.has(`{${clause.value}}`) ? 'passes' : 'does not pass'} ${clause.value}`];
        else if (clause.kind === 'flag') [ok, why] = [v.tokens.has(clause.value), `${v.tokens.has(clause.value) ? 'passes' : 'does not pass'} ${clause.value}`];
        else if (!v.tokens.has(clause.if!)) [ok, why] = [true, `no ${clause.if}`];
        else [ok, why] = [v.tokens.has(clause.value), `${clause.if} ${v.tokens.has(clause.value) ? 'with' : 'without'} ${clause.value}`];
        out.push({ file: src.path, line, module: a.module, entry, ok, why });
      }
    };
    // imports of the module and the calls of its exports; also destructured from a dynamic import
    // (`const { run } = await import('…')`, `const { run: go } = …`)
    const imported = new Map<string, string>();
    for (const m of t.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g)) {
      if (!isModule(norm(dir, m[2]), a.module)) continue;
      for (const item of m[1].split(',').map(x => x.trim()).filter(Boolean)) {
        const x = /^(?:type\s+)?([\w$]+)(?:\s+as\s+([\w$]+))?$/.exec(item);
        if (x && !item.startsWith('type ')) imported.set(x[2] ?? x[1], x[1]);
      }
    }
    for (const m of t.matchAll(DYNAMIC_DESTRUCTURED)) {
      if (!isModule(norm(dir, m[3]), a.module)) continue;
      for (const item of m[1].split(',').map(x => x.trim()).filter(Boolean)) {
        const x = /^([\w$]+)(?:\s*:\s*([\w$]+))?$/.exec(item);
        if (x) imported.set(x[2] ?? x[1], x[1]);
      }
    }
    for (const [local, name] of imported) {
      const clause = clauses.find(c => c.entry === name);
      for (const call of callsOf(t, local)) judge(name, clause, call.args.join(', '), call.at);
    }
    // a namespace import of the module and the calls of its exports as its members (`import * as w from …`,
    // `const w = await import('…')`; `w.run(`)
    const spaces = [
      ...[...t.matchAll(/import\s*\*\s*as\s+([\w$]+)\s+from\s*['"]([^'"]+)['"]/g)].filter(m => isModule(norm(dir, m[2]), a.module)).map(m => m[1]),
      ...[...t.matchAll(DYNAMIC_NAMESPACE)].filter(m => isModule(norm(dir, m[3]), a.module)).map(m => m[1]),
    ];
    for (const space of spaces) {
      for (const entry of new Set(clauses.map(c => c.entry))) {
        if (entry === 'cli') continue;
        for (const call of callsOf(t, `${space}.${entry}`)) judge(entry, clauses.find(c => c.entry === entry), call.args.join(', '), call.at);
      }
    }
    // every mention of the module: its path (located: from the file's directory or by an expression; or named from
    // atlas/), split over literals in a row, in a shell command, in an imported constant, an npm script running it
    type Kind = 'located' | 'atlas' | 'command' | 'script';
    const names = spellings(a.module);
    // the expression around [s, e) that locates the module: itself (`${ATLAS}/ledger/…`), a concatenation ending in it
    // (`ATLAS + '/ledger/…'`) or a call around it, two deep (`join(ATLAS, 'ledger', …)`, `fileURLToPath(new URL(…))`)
    const locates = (s: number, e: number): boolean => {
      if (isModule(c.evalDir(t.slice(s, e)), a.module)) return true;
      let h = s;
      for (let x = /(?<!\+)\+\s*$/.exec(t.slice(Math.max(0, h - 40), h)); x; x = /(?<!\+)\+\s*$/.exec(t.slice(Math.max(0, h - 40), h))) {
        let opEnd = h - x[0].length; // the operand before the `+`
        while (opEnd > 0 && /\s/.test(t[opEnd - 1])) opEnd--;
        const k = operandStart(t, opEnd);
        if (k === undefined) break;
        h = k;
      }
      if (h < s && isModule(c.evalDir(t.slice(h, e)), a.module)) return true;
      let k = s;
      for (let n = 0; n < 2; n++) {
        const o = openAt(code, k);
        if (o < 0 || code[o] !== '(') break;
        const close = closeOf(t, o);
        let start = callStart(t, close);
        if (start === undefined) break;
        const nw = /new\s+$/.exec(t.slice(Math.max(0, start - 8), start));
        if (nw) start -= nw[0].length;
        if (isModule(c.evalDir(t.slice(start, close + 1)), a.module)) return true;
        k = start;
      }
      return false;
    };
    const named = (w: string) => isModule(norm('atlas', w), a.module) || isModule(norm('', w), a.module);
    const mentions = new Map<number, { end: number; kind: Kind }>();
    for (const { s, e, v, tail, words } of literals) {
      // a word of a shell command: judged in a child process; reported as an argument of a call after `tsx` or `node`
      const ran = words.findIndex((w, k) => k > 0 && ((names.some(n => w.endsWith(n)) && named(w)) || scripts.get(w) === a.module));
      if (ran > 0) mentions.set(s, { end: e, kind: named(words[ran]) && words.slice(0, ran).some(w => /^(?:.*\/)?(?:tsx|node)$/.test(w)) ? 'command' : 'script' });
      if (tail === undefined || /\s/.test(tail) || !names.some(n => tail === n || tail.endsWith(`/${n}`))) continue;
      let kind: Kind | undefined;
      if (v !== undefined && /^\.\.?\//.test(v)) kind = isModule(norm(dir, v), a.module) ? 'located' : undefined;
      else if (v !== undefined && !v.startsWith('/')) kind = isModule(norm('atlas', v), a.module) || (v.startsWith('atlas/') && isModule(norm('', v), a.module)) ? 'atlas' : undefined;
      if (kind !== 'located' && locates(s, e)) kind = 'located';
      if (kind) mentions.set(s, { end: e, kind });
    }
    // its path split over literals in a row, joined by `,` (segments) or `+`
    for (const [n, last] of literals.entries()) {
      if (last.v === undefined || !names.some(x => x.endsWith(last.tail!))) continue;
      let rel = last.tail!;
      for (let k = n - 1; k >= 0 && rel.length <= a.module.length; k--) {
        const { s, e, v } = literals[k];
        const by = code.slice(e, literals[k + 1].s).trim();
        if (v === undefined || /\s/.test(v) || (by !== ',' && by !== '+')) break;
        rel = by === ',' ? `${v.replace(/\/$/, '')}/${rel}` : v + rel;
        if (!names.some(x => rel === x || rel.endsWith(`/${x}`))) continue;
        if (!mentions.has(s)) mentions.set(s, { end: last.e, kind: locates(s, last.e) || (/^\.\.?\//.test(rel) && isModule(norm(dir, rel), a.module)) ? 'located' : 'atlas' });
        break;
      }
    }
    for (const [name, module] of scripts) {
      if (module !== a.module) continue;
      for (const m of t.matchAll(new RegExp(`['"]${esc(name)}['"]`, 'g'))) if (!mentions.has(m.index!)) mentions.set(m.index!, { end: m.index! + m[0].length, kind: 'script' });
    }
    // its path in a constant imported from another file of atlas/, wherever that is used
    for (const { local, from, v, loc } of given) {
      const located = isModule(loc, a.module) || (v !== undefined && [dir, from].some(d => isModule(norm(d, v), a.module)));
      if (!located && (v === undefined || !named(v))) continue;
      for (const u of code.replace(STATIC_IMPORT, m => ' '.repeat(m.length)).matchAll(new RegExp(`(?<![\\w$.])${esc(local)}(?![\\w$])`, 'g'))) mentions.set(u.index!, { end: u.index! + local.length, kind: located ? 'located' : 'atlas' });
    }
    // each mention judged where it stands (see the comment above the function)
    const cli = clauses.find(x => x.entry === 'cli');
    const judgedCalls = new Set<number>();
    const reported = new Set<number>();
    const childAround = (i: number): boolean => {
      const call = childCall(code, i);
      if (!call) return false;
      if (!judgedCalls.has(call.at)) {
        judgedCalls.add(call.at);
        judge('cli', cli, t.slice(call.open + 1, call.end), call.at);
      }
      return true;
    };
    // inArray: the mention came through an array (a constant holding it as an item); a path named from atlas/ is reported
    // where it stands as an item of an array, or as an argument of a call after coming through an array
    const visit = (at: number, end: number, kind: Kind, inArray: boolean, depth: number): void => {
      const item = arrayItem(code, at, end);
      if (childAround(at) || (kind !== 'script' && readImports.has(at))) return;
      const held = depth < 4 ? constantAround(code, at) : undefined;
      if (held) {
        const value = t.slice(held.value, held.end).trim();
        const located = kind !== 'script' && isModule(c.evalDir(value), a.module);
        const holds = located || value === t.slice(at, end).trim() || (item && openAt(code, at) === held.value);
        let judged = holds;
        // the constant's name, alone or spread (`...args`), not as a member (`x.args`)
        for (const u of code.matchAll(new RegExp(`(?<![\\w$])(?<!(?:^|[^.])\\.)${esc(held.name)}(?![\\w$])`, 'g'))) {
          if (u.index! >= held.at && u.index! < held.end) continue;
          if (holds) visit(u.index!, u.index! + held.name.length, located ? 'located' : kind, inArray || item, depth + 1);
          else if (childAround(u.index!)) judged = true;
        }
        if (judged) return;
      }
      const alone = item || (inArray && callArgument(code, at, end));
      if ((kind === 'located' || (kind !== 'script' && alone)) && !reported.has(at)) {
        reported.add(at);
        out.push({ file: src.path, line: lineOf(t, at), module: a.module, entry: '', ok: false, why: lineAt(at) });
      }
    };
    for (const [at, { end, kind }] of [...mentions].sort(([x], [y]) => x - y)) visit(at, end, kind, kind === 'command', 0);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------------
// Both sides.

/** The result of the check: the problems (none: it passes) and what the two sides found. */
export interface CheckoutReaders {
  problems: string[];
  reported: Map<string, Set<string>>;
  locations: Location[];
  anchored: Map<string, number[]>;
  calls: Call[];
}

/**
 * The check over `tree` with the listed test files `listed` (relative to atlas/) and the module list `anchors`:
 * a reported test file outside the list, an anchored module outside the module list (or a listed one that is not
 * anchored), and a call of a `yes` module against its rule in a test file outside the list are problems.
 */
export function checkCheckoutReaders(tree: Tree, listed: readonly string[], anchors: readonly Anchor[], scripts: ReadonlyMap<string, string>): CheckoutReaders {
  const problems: string[] = [];
  const { locations, reported } = testSide(tree);
  const inList = new Set(listed.map(f => `atlas/${f}`));
  for (const [f, cls] of [...reported].sort(([x], [y]) => byCodePoint(x, y))) {
    if (inList.has(f)) continue;
    const where = locations.filter(l => l.file === f && REPORTED.has(l.cls)).map(l => `:${l.line} ${l.cls}`).join(', ');
    problems.push(`${f.slice('atlas/'.length)} reads the checkout's progress/ or plans/ (or its top level unresolved) and is not in ${'ci/checkout-tests.tsv'} (${[...cls].sort().join(', ')}; ${where})`);
  }
  const anchored = checkoutAnchors(tree);
  const names = new Set(anchors.map(a => a.module));
  for (const [m, lines] of anchored) if (!names.has(m)) problems.push(`${m} is anchored at the checkout's top level (:${lines.join(', :')}) and is not in ${CHECKOUT_ANCHORS}`);
  for (const m of names) if (!anchored.has(m)) problems.push(`${m} is in ${CHECKOUT_ANCHORS} and is not anchored at the checkout's top level`);
  const calls: Call[] = [];
  for (const f of tree.testFiles()) {
    if (!f.endsWith('.ts') || inList.has(f)) continue;
    const s = tree.source(f);
    if (s) calls.push(...judgeCalls(s, anchors, scripts, tree));
  }
  for (const c of calls) {
    if (c.ok) continue;
    const where = `${c.file.slice('atlas/'.length)}:${c.line} calls ${c.module}`;
    problems.push(c.entry === '' ? `${where} in a way no rule judges: ${c.why}` : `${where} (${c.entry}) against its rule: ${c.why}`);
  }
  return { problems, reported, locations, anchored, calls };
}
