// The two tables of koine's docs/governance/documents.md, read at the commit the extractor reads,
// and the category and lifecycle of a file by them. The page is the only source: atlas keeps no copy
// of the table, and reads it as koine's own check (scripts/check_documents.py) does.
//
// - The category table (`| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |`): a file belongs to the
//   rows one of whose path rules it matches and none of whose exclusions it matches; it should match
//   exactly one. The archive directory's prefix is dropped first (lib/archive.ts).
// - The frozen list (`| 组 | 路径规则 | 依据 |`): the frozen material, by the same path rules.
//
// Path rules are globs matched segment by segment: `*` within one segment (a leading dot too), `**`
// any number of segments (none too), `[0-9]` one character of a set (its ranges as fnmatch reads
// them); case matters. Each segment is matched with Node's `path.posix.matchesGlob`, `**` is
// expanded here (globMatch).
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
import { parseMd, type MdTable } from '../../parse/md.ts';
import { readMetadataRules } from './metadata.ts';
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

/** The backticked patterns of a cell (`—` for none). */
const patternsOf = (cell: string) => [...cell.matchAll(/`([^`]+)`/g)].map(m => m[1]);

/** The first table of `tables` of type `type` (the table spec, lib/spec.ts), bound. */
const tableOf = (tables: readonly MdTable[], type: string) => typedTables(tables, type)[0];

/**
 * Parse the page (its text at one commit); undefined rules when either table is missing.
 * `lifecycles` are the values of metadata.md's lifecycle row at the same commit (none when absent).
 */
export function parseDocumentRules(text: string, ctx: ParseCtx, lifecycles: ReadonlySet<Lifecycle> = new Set()): { rules?: DocumentRules; diagnostics: Diagnostic[] } {
  const tables = parseMd(text).tables();
  // T28: 类别, 名称, 路径规则, 不含, 默认生命周期; T29: 组, 路径规则, 依据.
  const categoryTable = tableOf(tables, 'T28');
  const frozenTable = tableOf(tables, 'T29');
  const categories = categoryTable?.t, frozen = frozenTable?.t;
  if (!categoryTable || !frozenTable || !categories || !frozen) {
    const what = [!categories ? `the category table (${headerText('T28')})` : '', !frozen ? `the frozen list (${headerText('T29')})` : '']
      .filter(Boolean).join(' and ');
    return { diagnostics: [diag('info', 'documents-rules-missing', `${DOCUMENTS_PAGE} has no ${what}: documents get no category or lifecycle`, ctx.src(DOCUMENTS_PAGE))] };
  }
  const rules: DocumentRules = { categories: [], frozen: [], lifecycles };
  const cb = categoryTable.b, fb = frozenTable.b;
  for (const row of categories.rows) {
    if (row.cells.length !== categories.headers.length) continue;
    const lifecycle = (cellAt(cb, row, 4) ?? '').replace(/`/g, '').trim();
    rules.categories.push({
      key: (cellAt(cb, row, 0) ?? '').replace(/`/g, '').trim(),
      patterns: patternsOf(cellAt(cb, row, 2) ?? ''),
      exclusions: patternsOf(cellAt(cb, row, 3) ?? ''),
      ...(lifecycles.has(lifecycle as Lifecycle) ? { lifecycle: lifecycle as Lifecycle } : {}),
      line: row.line,
    });
  }
  for (const row of frozen.rows) {
    if (row.cells.length !== frozen.headers.length) continue;
    rules.frozen.push({ group: (cellAt(fb, row, 0) ?? '').trim(), patterns: patternsOf(cellAt(fb, row, 1) ?? ''), line: row.line });
  }
  return { rules, diagnostics: [] };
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

/** The keys of the category rows a file matches (by its original path; exactly one when the table is right). */
export function categoriesOf(path: string, rules: DocumentRules): string[] {
  const p = originalPath(path);
  return rules.categories.filter(r => matchesAny(p, r.patterns) && !matchesAny(p, r.exclusions)).map(r => r.key);
}

/** Whether a file (at its path or in the archive directory) is on the frozen list. */
export function isFrozenMaterial(path: string, rules: DocumentRules): boolean {
  const p = originalPath(path);
  return rules.frozen.some(g => matchesAny(p, g.patterns));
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
