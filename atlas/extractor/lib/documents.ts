// The two tables of koine's docs/governance/documents.md, read at the commit the extractor reads,
// and the category and lifecycle of a file by them. The page is the only source: atlas keeps no copy
// of the table. The check of the page and of the files by it is sources/documents.ts (moved from
// scripts/check_documents.py by koine/0.3/A01/T02 batch 2); the tables are read here, once, for it
// and for every other reader.
//
// - The category table (`| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |`): a file belongs to the
//   rows one of whose path rules it matches and none of whose exclusions it matches; it should match
//   exactly one. The archive directory's prefix is dropped first (lib/archive.ts).
// - The frozen list (`| 组 | 路径规则 | 依据 |`): the frozen material, by the same path rules.
//
// Path rules are globs matched segment by segment: `*` within one segment (a leading dot too), `**`
// any number of segments (none too), `[0-9]` one character of a set (its ranges as fnmatch reads
// them); case matters. Each segment is matched with Node's `path.posix.matchesGlob`, `**` is
// expanded here (globMatch), the only matcher of the tables' path rules (0.2 DD-169's glob).
//
// Without the page or either table nothing here is known: documents get no category or lifecycle
// and nothing is filtered by it; one info says so (`documents-rules-missing`).
//
// The lifecycles a category's default or a document's `lifecycle` field can give are those the
// lifecycle row of docs/governance/metadata.md's field tables enumerates (lib/metadata.ts), as
// read at the same commit; atlas keeps no list of them. Without that row neither gives one.

import { posix } from 'node:path';
import type { Diagnostic, Lifecycle } from '../../shared/model.ts';
import { ARCHIVE_DIR, originalPath } from './archive.ts';
import { diag, type ExtractCtx, type ParseCtx } from './context.ts';
import { parsePage } from './memory.ts';
import type { MdTable } from '../../parse/md.ts';
import { readMetadataRules } from './metadata.ts';
import { pyRepr, pyStrip } from './py.ts';
import { cellAt, headerText, typedTables } from './spec.ts';

export const DOCUMENTS_PAGE = 'docs/governance/documents.md';


/** One row of the category table. */
export interface CategoryRule {
  key: string;
  patterns: string[];
  exclusions: string[];
  /** The default lifecycle; undefined when the cell is not one of the lifecycles metadata.md gives. */
  lifecycle?: Lifecycle;
  line: number;
}

/** One row of the frozen list. */
export interface FrozenGroup {
  group: string;
  patterns: string[];
  line: number;
}

export interface DocumentRules {
  categories: CategoryRule[];
  frozen: FrozenGroup[];
  /** The lifecycles a category's default or a document's field can give (metadata.md's; frozen and archived are not among them). */
  lifecycles: ReadonlySet<Lifecycle>;
}

// ---- globs ----

/** An ASCII character as a private-use one (no case, not a dot, no glob meaning); others stay. */
const caseless = (c: string) => (c.charCodeAt(0) < 0x80 ? String.fromCharCode(0xe000 + c.charCodeAt(0)) : c);

/**
 * The set that starts at `pattern[start]` (just after a `[`) as fnmatch reads it: a leading `!`
 * negates; a `]` right after `[` or `[!` is a member; `a-z` is a range (an empty one has no
 * member), a `-` first or last a member. Undefined when no `]` closes it: the `[` is a character.
 */
function setAt(pattern: string, start: number): { negate: boolean; members: string[]; end: number } | undefined {
  let i = start;
  const negate = pattern[i] === '!';
  if (negate) i++;
  const close = pattern.indexOf(']', pattern[i] === ']' ? i + 1 : i);
  if (close < 0) return undefined;
  const members: string[] = [];
  for (let k = i; k < close;) {
    if (pattern[k + 1] === '-' && k + 2 < close) {
      for (let c = pattern.charCodeAt(k); c <= pattern.charCodeAt(k + 2); c++) members.push(String.fromCharCode(c));
      k += 3;
    } else members.push(pattern[k++]);
  }
  return { negate, members, end: close + 1 };
}

/**
 * A segment pattern as matched (undefined when it can match nothing): `path.posix.matchesGlob`
 * skips a leading dot for `*` and, on macOS and Windows, ignores the case of a segment with
 * wildcards. So every ASCII character becomes a private-use one, on both sides, except the
 * pattern's `*`, `?` and sets, and a set is written out member by member (ranges expanded): then,
 * for the ASCII patterns the page allows, the result is fnmatch's on every platform.
 */
function asPattern(pattern: string): string | undefined {
  let out = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    const set = c === '[' ? setAt(pattern, i + 1) : undefined;
    if (!set) {
      out += c === '*' || c === '?' ? c : caseless(c);
      continue;
    }
    const members = [...new Set(set.members.map(caseless))].join('');
    if (!members && !set.negate) return undefined;
    out += members ? `[${set.negate ? '!' : ''}${members}]` : '?';
    i = set.end - 1;
  }
  return out;
}

const asPatterns = new Map<string, string | undefined>();

function segmentMatches(segment: string, pattern: string): boolean {
  if (!/[*?[]/.test(pattern)) return segment === pattern;
  if (!asPatterns.has(pattern)) asPatterns.set(pattern, asPattern(pattern));
  const matched = asPatterns.get(pattern);
  return matched !== undefined && posix.matchesGlob([...segment].map(caseless).join(''), matched);
}

/** Whether the relative POSIX `path` matches the path rule `pattern` (see the head of this file). */
export function globMatch(path: string, pattern: string): boolean {
  const parts = path.split('/'), rules = pattern.split('/');
  const match = (i: number, j: number): boolean => {
    if (j === rules.length) return i === parts.length;
    if (rules[j] === '**') {
      for (let k = i; k <= parts.length; k++) if (match(k, j + 1)) return true;
      return false;
    }
    return i < parts.length && segmentMatches(parts[i], rules[j]) && match(i + 1, j + 1);
  };
  return match(0, 0);
}

const matchesAny = (path: string, patterns: readonly string[]) => patterns.some(p => globMatch(path, p));

// ---- the page ----

/** A category key as the page writes one. */
const CATEGORY_KEY = /^[a-z][a-z0-9-]*$/;
/** The characters a path rule is written with. */
const PATTERN = /^[A-Za-z0-9_.*[\]/-]+$/;
const CODE = /`([^`]+)`/g;

/** The first table of `tables` of type `type` (the table spec, lib/spec.ts), bound. */
const tableOf = (tables: readonly MdTable[], type: string) => typedTables(tables, type)[0];

/** A cell as the checker read a key or a lifecycle: stripped, then its backticks at either end. */
const unticked = (cell: string | undefined) => pyStrip(cell ?? '').replace(/^`+|`+$/g, '');

/** `a | b`: type `id`'s column list as the checker's messages wrote a header. */
const headerNames = (id: string) => headerText(id).replace(/^\| | \|$/g, '');

/** A problem of the page's tables (`documents-table`): the message, and the line of its row (none for a missing table). */
export interface TableProblem {
  line?: number;
  message: string;
}

/**
 * The backticked path rules of a cell, separated by 、 (`—` for none where `allowNone`), as scripts/check_documents.py
 * read them (patterns()): a cell with no backticked rule or with other text is a problem and gives none; a rule with a
 * character other than ASCII letters, digits and `_.*[]/-`, that starts with `archive/`, or that has a `..` or empty
 * segment or `**` within a segment is a problem and is still matched (0.2 DD-169's glob, koine/0.3/A01/T02 D2).
 */
function pathRules(cell: string, allowNone: boolean, line: number, problems: TableProblem[]): string[] {
  if (cell === '—' && allowNone) return [];
  const found = [...cell.matchAll(CODE)].map(m => m[1]);
  if (found.length === 0 || pyStrip(cell.replace(CODE, '').replaceAll('、', '')) !== '') {
    problems.push({ line, message: 'write the path rules as backticked patterns separated by 、' });
    return [];
  }
  for (const p of found) {
    const segments = p.split('/');
    if (!PATTERN.test(p) || p.startsWith(ARCHIVE_DIR) || segments.includes('..') || segments.includes('') || segments.some(s => s.includes('**') && s !== '**')) {
      problems.push({ line, message: `${pyRepr(p)} is not a relative glob pattern outside the archive directory` });
    }
  }
  return found;
}

/**
 * The two tables of the page as scripts/check_documents.py read them (load_rules), with the problems it reported: a
 * missing table gives no rows (undefined); a row with another number of cells than its header is a problem and left out;
 * a category key that is not one, a key an earlier row has, a default lifecycle that is not one of `lifecycles`
 * (metadata.md's lifecycle row; not judged without it) and a malformed path rule are problems, and the row is kept. The
 * tables are found by the table spec (T28, T29), their rows read by the parse layer.
 */
export function readDocumentTables(text: string, lifecycles: ReadonlySet<Lifecycle> = new Set()): { categories?: CategoryRule[]; frozen?: FrozenGroup[]; problems: TableProblem[] } {
  const tables = parsePage(text).tables();
  const problems: TableProblem[] = [];
  // T28: 类别, 名称, 路径规则, 不含, 默认生命周期; T29: 组, 路径规则, 依据.
  const categoryTable = tableOf(tables, 'T28');
  let categories: CategoryRule[] | undefined;
  if (!categoryTable) problems.push({ message: `missing the category table (header ${headerNames('T28')})` });
  else {
    categories = [];
    const { t, b } = categoryTable;
    for (const row of t.rows) {
      if (row.cells.length !== t.headers.length) {
        problems.push({ line: row.line, message: `category row has ${row.cells.length} cells, expected ${t.headers.length}` });
        continue;
      }
      const key = unticked(cellAt(b, row, 0)), lifecycle = unticked(cellAt(b, row, 4));
      if (!CATEGORY_KEY.test(key)) problems.push({ line: row.line, message: `${pyRepr(key)} is not a category key` });
      else if (categories.some(c => c.key === key)) problems.push({ line: row.line, message: `duplicate category ${key}` });
      if (lifecycles.size > 0 && !lifecycles.has(lifecycle as Lifecycle)) {
        problems.push({ line: row.line, message: `default lifecycle ${pyRepr(lifecycle)} is not one of ${[...lifecycles].join(', ')}` });
      }
      categories.push({
        key,
        patterns: pathRules(cellAt(b, row, 2) ?? '', false, row.line, problems),
        exclusions: pathRules(cellAt(b, row, 3) ?? '', true, row.line, problems),
        ...(lifecycles.has(lifecycle as Lifecycle) ? { lifecycle: lifecycle as Lifecycle } : {}),
        line: row.line,
      });
    }
  }
  const frozenTable = tableOf(tables, 'T29');
  let frozen: FrozenGroup[] | undefined;
  if (!frozenTable) problems.push({ message: `missing the frozen list (header ${headerNames('T29')})` });
  else {
    frozen = [];
    const { t, b } = frozenTable;
    for (const row of t.rows) {
      if (row.cells.length !== t.headers.length) {
        problems.push({ line: row.line, message: `frozen-list row has ${row.cells.length} cells, expected ${t.headers.length}` });
        continue;
      }
      frozen.push({ group: pyStrip(cellAt(b, row, 0) ?? ''), patterns: pathRules(cellAt(b, row, 1) ?? '', false, row.line, problems), line: row.line });
    }
  }
  return { ...(categories ? { categories } : {}), ...(frozen ? { frozen } : {}), problems };
}

/**
 * Parse the page (its text at one commit); undefined rules when either table is missing.
 * `lifecycles` are the values of metadata.md's lifecycle row at the same commit (none when absent).
 * The problems of the tables are the check's (sources/documents.ts, `documents-table`), not given here.
 */
export function parseDocumentRules(text: string, ctx: ParseCtx, lifecycles: ReadonlySet<Lifecycle> = new Set()): { rules?: DocumentRules; diagnostics: Diagnostic[] } {
  const { categories, frozen } = readDocumentTables(text, lifecycles);
  if (!categories || !frozen) {
    const what = [!categories ? `the category table (${headerText('T28')})` : '', !frozen ? `the frozen list (${headerText('T29')})` : '']
      .filter(Boolean).join(' and ');
    return { diagnostics: [diag('info', 'documents-rules-missing', `${DOCUMENTS_PAGE} has no ${what}: documents get no category or lifecycle`, ctx.src(DOCUMENTS_PAGE))] };
  }
  return { rules: { categories, frozen, lifecycles }, diagnostics: [] };
}

const memo = new WeakMap<ExtractCtx, Promise<{ rules?: DocumentRules; diagnostics: Diagnostic[] }>>();

/** The page's tables at the commit `ctx` reads, with metadata.md's lifecycles there (read once per context). */
export function readDocumentRules(ctx: ExtractCtx): Promise<{ rules?: DocumentRules; diagnostics: Diagnostic[] }> {
  let p = memo.get(ctx);
  if (!p) {
    p = Promise.all([ctx.snap.readText(DOCUMENTS_PAGE), readMetadataRules(ctx)]).then(([text, metadata]) => text === undefined
      ? { diagnostics: [diag('info', 'documents-rules-missing', `${DOCUMENTS_PAGE} is not at this commit: documents get no category or lifecycle`, ctx.src(DOCUMENTS_PAGE))] }
      : parseDocumentRules(text, ctx, metadata.rules?.lifecycle?.values));
    memo.set(ctx, p);
  }
  return p;
}

// ---- category and lifecycle ----

/**
 * What a function of the path rules alone gives for a path, kept for the process by the text of the rules: every reader
 * of the page has rules of its own, and a session (extractor/session.ts) asks the same of the same paths run after run.
 * The rules used the longest ago are forgotten first (a history has a few dozen).
 */
class PathMemo<T> {
  private readonly byText = new Map<string, Map<string, T>>();
  private readonly byRows = new WeakMap<readonly object[], Map<string, T>>();

  /** `text`: the rules of `rows`, all that `judge` reads beside the path. */
  get(rows: readonly object[], path: string, text: () => unknown, judge: () => T): T {
    let known = this.byRows.get(rows);
    if (!known) {
      const key = JSON.stringify(text());
      known = this.byText.get(key) ?? new Map<string, T>();
      this.byText.delete(key);
      this.byText.set(key, known);
      if (this.byText.size > 64) this.byText.delete(this.byText.keys().next().value!);
      this.byRows.set(rows, known);
    }
    let v = known.get(path);
    if (v === undefined) known.set(path, v = judge());
    return v;
  }
}
const categoryMemo = new PathMemo<readonly string[]>();
const frozenMemo = new PathMemo<boolean>();

/** The keys of the category rows a file matches (by its original path; exactly one when the table is right). */
export function categoriesOf(path: string, rules: DocumentRules): string[] {
  const p = originalPath(path);
  return [...categoryMemo.get(rules.categories, p, () => rules.categories.map(r => [r.key, r.patterns, r.exclusions]),
    () => rules.categories.filter(r => matchesAny(p, r.patterns) && !matchesAny(p, r.exclusions)).map(r => r.key))];
}

/** Whether a file (at its path or in the archive directory) is on the frozen list. */
export function isFrozenMaterial(path: string, rules: DocumentRules): boolean {
  const p = originalPath(path);
  return frozenMemo.get(rules.frozen, p, () => rules.frozen.map(g => g.patterns), () => rules.frozen.some(g => matchesAny(p, g.patterns)));
}

/**
 * A file's category and lifecycle (documents.md#生命周期, first that applies): `archived` in the
 * archive directory; `frozen` on the frozen list; the `lifecycle` front matter field of a research,
 * architecture, governance or product document (`field`, when it is one of `rules.lifecycles`);
 * else the default of its category. A path that matches no category row or several has no category,
 * and then no lifecycle unless one of the first three steps gives it.
 */
export function lifecycleOf(path: string, rules: DocumentRules, field?: string): { category?: string; categories: string[]; lifecycle?: Lifecycle } {
  const categories = categoriesOf(path, rules);
  const category = categories.length === 1 ? categories[0] : undefined;
  let lifecycle: Lifecycle | undefined;
  if (path.startsWith(ARCHIVE_DIR)) lifecycle = 'archived';
  else if (isFrozenMaterial(path, rules)) lifecycle = 'frozen';
  else if (field !== undefined && rules.lifecycles.has(field as Lifecycle)) lifecycle = field as Lifecycle;
  else if (category !== undefined) lifecycle = rules.categories.find(r => r.key === category)?.lifecycle;
  return { ...(category !== undefined ? { category } : {}), categories, ...(lifecycle ? { lifecycle } : {}) };
}
