// The entity difference of two extractor bundles (`npm run -s diff`, diff/main.ts): the entities,
// edges and diagnostics of core.json that one bundle has and the other has not, or has otherwise.
//
// Items are matched by a key: an entity by its id; an edge by its kind and its two ends; a
// diagnostic by its level, code, repository, path and message with every run of digits (and every
// hexadecimal word of 7 to 40 characters, a commit) written `#`. Within one key, items are paired
// in three passes: equal content and equal position (unchanged, not listed), equal content
// (moved), then the rest in bundle order (changed); what is left is added or removed.
//
// - Content is the item as the bundle writes it, with every position taken out: the numbers of the
//   keys `line` and `endLine` and of keys ending in `Line`, at any depth. A source reference (an
//   object with the strings `repo`, `path` and `sha`) whose `sha` is the head its bundle read for
//   that repository (`repos[].head`) has it replaced by one placeholder, so reading another commit
//   does not change every item; a pinned commit (any other `sha`) stays. Keys are compared in JCS
//   order (RFC 8785, the locked `canonicalize`), so the order of a JSON object's keys is no change.
// - Position is what was taken out. A moved item only changed position. Between bundles of other
//   input (another commit of a repository, a working tree), lines above it were added or removed:
//   a moved entity or edge is no difference, counted and listed only on request. A moved
//   diagnostic is always listed: a problem fixed at one line and new at another has one key and
//   pairs as moved. Between bundles of the same input (`sameInput`), as when two extractors read
//   one koine, a moved item is a difference (the extractor read another line) and is listed.
// - A changed item names its changed fields: the top-level keys whose content differs.
//
// Every listed item carries its source as the bundle writes it (`src`: repository, path, line and
// the commit read), on both sides for a changed or moved one. Pure: the inputs are not changed.

import canonicalize from 'canonicalize';
import type { Core, SourceRef } from '../shared/model.ts';

/** The three lists of core.json the command compares. */
export const PARTS = ['entities', 'edges', 'diagnostics'] as const;
export type Part = (typeof PARTS)[number];

/** One item of a bundle: its key, its source and the item as the bundle writes it. */
export interface DiffItem {
  key: string;
  src?: SourceRef;
  value: unknown;
}

/** The same key on both sides, with other content (`fields` changed) or only another position. */
export interface DiffChange {
  key: string;
  /** Top-level keys whose content differs (empty for a moved item). */
  fields: string[];
  from: DiffItem;
  to: DiffItem;
}

export interface DiffSection {
  /** Number of items on each side. */
  from: number;
  to: number;
  added: DiffItem[];
  removed: DiffItem[];
  changed: DiffChange[];
  moved: DiffChange[];
}

/** A side as the bundle says it was read: a label (how the command got it) and the repositories' refs and heads. */
export interface DiffSide {
  label: string;
  repos: { key: string; ref: string; head: string }[];
}

export interface BundleDiff {
  from: DiffSide;
  to: DiffSide;
  /** Whether both bundles read the same input (`sameInput`): then a moved item is a difference. */
  sameInput: boolean;
  entities: DiffSection;
  edges: DiffSection;
  diagnostics: DiffSection;
}

const HEAD = '<head>';
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isPositionKey = (k: string) => k === 'line' || k === 'endLine' || k.endsWith('Line');

/** A JSON value without its positions (see the header), and the positions taken out, by JSON path. */
function strip(value: unknown, heads: ReadonlyMap<string, string>, at: string, pos: string[]): unknown {
  if (Array.isArray(value)) return value.map((v, i) => strip(v, heads, `${at}[${i}]`, pos));
  if (!isRecord(value)) return value;
  const ref = typeof value.repo === 'string' && typeof value.path === 'string' && typeof value.sha === 'string';
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value)) {
    if (v === undefined) continue;
    if (isPositionKey(k) && typeof v === 'number') {
      pos.push(`${at}.${k}=${v}`);
      continue;
    }
    out[k] = ref && k === 'sha' && heads.get(value.repo as string) === v ? HEAD : strip(v, heads, `${at}.${k}`, pos);
  }
  return out;
}

const text = (v: unknown): string => canonicalize(v) ?? 'null';

interface Prepared {
  item: DiffItem;
  content: string;
  position: string;
  /** Content of each top-level key (for the changed fields). */
  fields: Map<string, string>;
}

function prepare(key: string, value: unknown, heads: ReadonlyMap<string, string>): Prepared {
  const pos: string[] = [];
  const stripped = strip(value, heads, '$', pos);
  const fields = new Map<string, string>();
  if (isRecord(stripped)) for (const [k, v] of Object.entries(stripped)) fields.set(k, text(v));
  const src = isRecord(value) && isRecord(value.src) ? (value.src as unknown as SourceRef) : undefined;
  return { item: { key, ...(src ? { src } : {}), value }, content: text(stripped), position: pos.join(' '), fields };
}

/** Every run of digits, and every hexadecimal word of 7 to 40 characters with a digit, written `#`. */
export function maskNumbers(s: string): string {
  return s.replace(/\b(?=[0-9a-f]*[0-9])[0-9a-f]{7,40}\b/g, '#').replace(/[0-9]+/g, '#');
}

/** The key of an item of `part` (see the header). */
export function itemKey(part: Part, v: unknown): string {
  const r = isRecord(v) ? v : {};
  const s = (x: unknown) => (typeof x === 'string' ? x : '');
  switch (part) {
    case 'entities':
      return s(r.id);
    case 'edges':
      return `${s(r.kind)} ${s(r.from)} → ${s(r.to)}`;
    case 'diagnostics': {
      const src = isRecord(r.src) ? r.src : {};
      return `${s(r.level)} ${s(r.code)} ${s(src.repo)}:${s(src.path)} ${maskNumbers(s(r.message))}`;
    }
  }
}

function changedFields(a: Prepared, b: Prepared): string[] {
  const keys = new Set([...a.fields.keys(), ...b.fields.keys()]);
  return [...keys].filter(k => a.fields.get(k) !== b.fields.get(k)).sort();
}

/** Compare one list of the two bundles. */
export function compareItems(part: Part, from: readonly unknown[], to: readonly unknown[], fromHeads: ReadonlyMap<string, string>, toHeads: ReadonlyMap<string, string>): DiffSection {
  const group = (items: readonly unknown[], heads: ReadonlyMap<string, string>) => {
    const out = new Map<string, Prepared[]>();
    for (const v of items) {
      const key = itemKey(part, v);
      const list = out.get(key);
      const p = prepare(key, v, heads);
      if (list) list.push(p);
      else out.set(key, [p]);
    }
    return out;
  };
  const a = group(from, fromHeads), b = group(to, toHeads);
  const section: DiffSection = { from: from.length, to: to.length, added: [], removed: [], changed: [], moved: [] };
  for (const key of new Set([...a.keys(), ...b.keys()])) {
    let left = [...(a.get(key) ?? [])], right = [...(b.get(key) ?? [])];
    const pass = (same: (x: Prepared, y: Prepared) => boolean, take: (x: Prepared, y: Prepared) => void) => {
      const rest: Prepared[] = [];
      for (const x of left) {
        const i = right.findIndex(y => same(x, y));
        if (i < 0) {
          rest.push(x);
          continue;
        }
        take(x, right[i]);
        right = [...right.slice(0, i), ...right.slice(i + 1)];
      }
      left = rest;
    };
    pass((x, y) => x.content === y.content && x.position === y.position, () => {});
    pass((x, y) => x.content === y.content, (x, y) => section.moved.push({ key, fields: [], from: x.item, to: y.item }));
    const n = Math.min(left.length, right.length);
    for (let i = 0; i < n; i++) section.changed.push({ key, fields: changedFields(left[i], right[i]), from: left[i].item, to: right[i].item });
    section.removed.push(...left.slice(n).map(x => x.item));
    section.added.push(...right.slice(n).map(x => x.item));
  }
  const byKey = (x: { key: string }, y: { key: string }) => naturalCompare(x.key, y.key);
  section.added.sort(byKey);
  section.removed.sort(byKey);
  section.changed.sort(byKey);
  section.moved.sort(byKey);
  return section;
}

/** Order of keys with their digit runs compared as numbers (`ADR-0066#2` before `ADR-0066#10`), else by code unit. */
export function naturalCompare(a: string, b: string): number {
  const pa = a.match(/\d+|\D+/g) ?? [], pb = b.match(/\d+|\D+/g) ?? [];
  for (let i = 0; i < Math.min(pa.length, pb.length); i++) {
    const x = pa[i], y = pb[i];
    if (x === y) continue;
    if (/^\d/.test(x) && /^\d/.test(y)) {
      const nx = BigInt(x), ny = BigInt(y);
      if (nx !== ny) return nx < ny ? -1 : 1;
    }
    return x < y ? -1 : 1;
  }
  return pa.length - pb.length || (a < b ? -1 : a > b ? 1 : 0);
}

/** The repositories a bundle read, and their heads by key. */
export function sideOf(label: string, core: Core): DiffSide {
  return { label, repos: core.repos.map(r => ({ key: r.key, ref: r.ref, head: r.head })) };
}

const headsOf = (core: Core) => new Map(core.repos.map(r => [r.key, r.head]));

/** The `ref` of a repository read from a working tree (extractor/lib/repos.ts). */
const WORKTREE_REF = 'worktree';

/**
 * Whether two bundles read the same input: the same repositories at the same heads, each read from a
 * working tree on both sides or on neither (a working tree's uncommitted changes are input its head
 * does not name; two working trees at one head are taken for the same input).
 */
export function sameInput(a: Core, b: Core): boolean {
  const left = new Map(a.repos.map(r => [r.key, r]));
  return a.repos.length === b.repos.length && b.repos.every(r => {
    const x = left.get(r.key);
    return x !== undefined && x.head === r.head && (x.ref === WORKTREE_REF) === (r.ref === WORKTREE_REF);
  });
}

/** The difference of two bundles' core.json: `from` is the earlier or base one, `to` the other. */
export function diffBundles(from: { label: string; core: Core }, to: { label: string; core: Core }): BundleDiff {
  const fh = headsOf(from.core), th = headsOf(to.core);
  const section = (part: Part) => compareItems(part, from.core[part], to.core[part], fh, th);
  return {
    from: sideOf(from.label, from.core), to: sideOf(to.label, to.core), sameInput: sameInput(from.core, to.core),
    entities: section('entities'), edges: section('edges'), diagnostics: section('diagnostics'),
  };
}

/**
 * Whether the two bundles differ (the command's exit code 1): an item added, removed or changed, or,
 * when they read the same input, moved.
 */
export function differs(d: BundleDiff): boolean {
  return PARTS.some(p => d[p].added.length + d[p].removed.length + d[p].changed.length > 0 || (d.sameInput && d[p].moved.length > 0));
}

// ------------------------------------------------------------------------------------------------
// Text

const LIMIT = 160;
const cut = (s: string, n = LIMIT) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const json = (v: unknown) => (v === undefined ? '(none)' : cut(JSON.stringify(v)));

/** A source as `repo path:line @commit` (seven characters of the commit). */
export function srcText(src: SourceRef | undefined): string {
  if (!src) return '(no source)';
  const lines = src.line === undefined ? '' : `:${src.line}${src.endLine !== undefined && src.endLine !== src.line ? `–${src.endLine}` : ''}`;
  return `${src.repo} ${src.path}${lines} @${src.sha.slice(0, 7)}`;
}

/** What an item is, in a few words: entity kind and id; edge kind and ends; diagnostic level and code. */
function label(part: Part, v: unknown): string {
  const r = isRecord(v) ? v : {};
  switch (part) {
    case 'entities':
      return `${String(r.kind)} ${String(r.id)}`;
    case 'edges':
      return `${String(r.kind)} ${String(r.from)} → ${String(r.to)}`;
    case 'diagnostics':
      return `${String(r.level)} ${String(r.code)}`;
  }
}

/** A value as the changed fields show it: without positions and without the commits of source references (the item's line shows its sources). */
function view(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(view);
  if (!isRecord(v)) return v;
  const ref = typeof v.repo === 'string' && typeof v.path === 'string' && typeof v.sha === 'string';
  return Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== undefined && !(isPositionKey(k) && typeof x === 'number') && !(ref && k === 'sha')).map(([k, x]) => [k, view(x)]));
}

/** The lines that describe how a changed field differs: a list by its items, an object by its keys, else both values. */
function fieldLines(name: string, a0: unknown, b0: unknown, depth = 0): string[] {
  const a = view(a0), b = view(b0);
  if (text(a) === text(b)) return [`${name}: only positions or commits differ`];
  if (Array.isArray(a) && Array.isArray(b)) {
    const count = (xs: unknown[]) => {
      const m = new Map<string, number>();
      for (const x of xs) m.set(text(x), (m.get(text(x)) ?? 0) + 1);
      return m;
    };
    const ca = count(a), cb = count(b);
    const plus: string[] = [], minus: string[] = [];
    for (const [k, n] of cb) for (let i = ca.get(k) ?? 0; i < n; i++) plus.push(k);
    for (const [k, n] of ca) for (let i = cb.get(k) ?? 0; i < n; i++) minus.push(k);
    if (plus.length === 0 && minus.length === 0) return [`${name}: the same items in another order`];
    const show = (sign: string, xs: string[]) => [...xs.slice(0, 5).map(x => `${name}: ${sign} ${cut(x)}`), ...(xs.length > 5 ? [`${name}: ${sign} … and ${xs.length - 5} more`] : [])];
    return [...show('+', plus), ...show('-', minus)];
  }
  if (isRecord(a) && isRecord(b) && depth < 2) {
    const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
    return keys.filter(k => text(a[k]) !== text(b[k])).flatMap(k => fieldLines(`${name}.${k}`, a[k], b[k], depth + 1));
  }
  return [`${name}: ${json(a)} → ${json(b)}`];
}

function sideLine(name: string, s: DiffSide): string {
  const build = s.repos.find(r => r.key === 'casxi-build');
  return `${name.padEnd(5)} ${s.label}  (casxi-build ${build ? `${build.ref} ${build.head.slice(0, 7)}` : 'not read'})`;
}

/**
 * The diff as text: the two sides, a count table, then the added, removed, changed and moved items
 * of each list. Moved items are listed for diagnostics, for every list when both bundles read the
 * same input, and with `moved` for every list.
 */
export function formatDiff(d: BundleDiff, opts: { moved?: boolean } = {}): string {
  const out: string[] = [sideLine('from', d.from), sideLine('to', d.to)];
  const others = new Map(d.from.repos.filter(r => r.key !== 'casxi-build').map(r => [r.key, r.head]));
  const otherTo = d.to.repos.filter(r => r.key !== 'casxi-build');
  const moved = otherTo.filter(r => others.has(r.key) && others.get(r.key) !== r.head).map(r => `${r.key} ${others.get(r.key)!.slice(0, 7)} → ${r.head.slice(0, 7)}`);
  const only = [...d.from.repos.filter(r => !d.to.repos.some(x => x.key === r.key)).map(r => `${r.key} only in from`), ...otherTo.filter(r => !others.has(r.key)).map(r => `${r.key} only in to`)];
  out.push(moved.length + only.length === 0 ? 'other repositories: the same heads' : `other repositories differ: ${[...moved, ...only].join('; ')}`);
  out.push('');
  const pad = (s: string | number, n: number) => String(s).padStart(n);
  out.push(`${''.padEnd(12)}${pad('from', 8)}${pad('to', 8)}${pad('added', 8)}${pad('removed', 9)}${pad('changed', 9)}${pad('moved', 8)}`);
  for (const p of PARTS) {
    const s = d[p];
    out.push(`${p.padEnd(12)}${pad(s.from, 8)}${pad(s.to, 8)}${pad(s.added.length, 8)}${pad(s.removed.length, 9)}${pad(s.changed.length, 9)}${pad(s.moved.length, 8)}`);
  }
  const message = (v: unknown) => (isRecord(v) && typeof v.message === 'string' ? [`      ${cut(v.message.replace(/\s*\n\s*/g, ' '), 400)}`] : []);
  const listMoved = (p: Part) => opts.moved === true || d.sameInput || p === 'diagnostics';
  for (const p of PARTS) {
    const s = d[p];
    if (s.added.length > 0) {
      out.push('', `added ${p} (${s.added.length})`);
      for (const x of s.added) out.push(`  + ${label(p, x.value)}  ${srcText(x.src)}`, ...(p === 'diagnostics' ? message(x.value) : []));
    }
    if (s.removed.length > 0) {
      out.push('', `removed ${p} (${s.removed.length})`);
      for (const x of s.removed) out.push(`  - ${label(p, x.value)}  ${srcText(x.src)}`, ...(p === 'diagnostics' ? message(x.value) : []));
    }
    if (s.changed.length > 0) {
      out.push('', `changed ${p} (${s.changed.length})`);
      for (const c of s.changed) {
        out.push(`  ~ ${label(p, c.to.value)}  ${srcText(c.from.src)} → ${srcText(c.to.src)}`);
        const a = isRecord(c.from.value) ? c.from.value : {}, b = isRecord(c.to.value) ? c.to.value : {};
        for (const f of c.fields) out.push(...fieldLines(f, a[f], b[f]).map(l => `      ${l}`));
      }
    }
    if (listMoved(p) && s.moved.length > 0) {
      out.push('', `moved ${p} (${s.moved.length})`);
      for (const c of s.moved) out.push(`  > ${label(p, c.to.value)}  ${srcText(c.from.src)} → ${srcText(c.to.src)}`, ...(p === 'diagnostics' ? message(c.to.value) : []));
    }
  }
  const movedTotal = PARTS.reduce((n, p) => n + d[p].moved.length, 0);
  const unlisted = PARTS.reduce((n, p) => n + (listMoved(p) ? 0 : d[p].moved.length), 0);
  out.push('');
  if (!differs(d)) out.push(movedTotal === 0 ? 'no differences' : `no differences but positions (${movedTotal} moved)${unlisted > 0 ? '; --moved lists them' : ''}`);
  else if (d.sameInput && movedTotal > 0) out.push(`the same input on both sides: the ${movedTotal} moved items are differences`);
  else if (unlisted > 0) out.push(`${unlisted} items only moved (lines); --moved lists them`);
  return `${out.join('\n').replace(/\n+$/, '')}\n`;
}
