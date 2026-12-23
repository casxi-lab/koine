// The shadow comparison (koine/0.3/A05/T02 D4, inventory no 124–125; ADR-0076 decision 11): on one koine commit,
// the extractor's bundle that reads the projects' status pages against the one that reads them from the export, and
// the 下一步 the status page writes against the one the ledger gives. Pure: the two bundles and the two 下一步 lists in,
// the differences and the two sides' compared texts out (ledger/shadow/main.ts reads and writes).
//
// - Entities: those of a compared project (its `project`, or an id `<project>/…` or `<project>@…`), each field
//   compared as JSON, but for the fields that say where or how a value was read, not what it is (READ_FIELDS: the
//   source, the export's marks, the history of the commits that wrote it, how a decider was read), and a task's item of
//   下一步 (NEXT_FIELDS: compared as 下一步 below; a stage read from the export has none, its 下一步 is the ledger's). A
//   field one side has and the other lacks is a difference too (`—`). What the page's side alone reads from wording
//   (the old reading) is left out, as the export's side has no such reading: WORDED_FIELDS and the decisions a page names
//   in prose alone; the texts they are read from are compared (koine/0.3/A02/T01 batch 3).
// - Edges: those from or to an entity of a compared project, by kind, from and to; an edge one side lacks is a
//   difference.
// - 下一步: each item by its task, its place and text with the differences of writing taken out (the import's
//   comparison's, ledger/import/compare.ts normalCell: whitespace, backticks, links resolved from the status page),
//   and its 剩余预算 read as what T10 says it is, the size, the limit and the budget used (`budgetCore`): the page
//   writes the short form of metadata.md's example (`M，≤4 批，用 0`), the ledger's function the cell's first clause
//   with its note in parentheses and the cell's other clauses (ADR-0081 decision 30), a difference of writing and no
//   relaxing of the daily comparison (OD-D537; DD-354). The tags, the batch's criteria and the place compare as before.
//
// A difference names the project, its kind, its id (`<entity> <field>`, `<kind> <from> → <to>`, the task) and the two
// sides' values. The SHA-256 of each side is that of its compared text: one line per compared value, sorted.

import { createHash } from 'node:crypto';
import type { ShadowReport } from '../../extractor/ledger-quality.ts';
import type { Core, Edge, Entity } from '../../shared/model.ts';
import { normalCell } from '../import/compare.ts';

export type ShadowDifference = ShadowReport['differences'][number];

/** The fields of an entity that say where or how it was read (the source, the export's marks, the commits' history). */
export const READ_FIELDS: ReadonlySet<string> = new Set(['src', 'ledger', 'statusHistory', 'stateHistory', 'addedIn', 'removedIn', 'fromRow', 'decidedByLinks']);
/**
 * The fields of a decision and of a finding that the page's side reads from the wording of a cell or an intro
 * (extractor/old-reading/), and the export's only as the events state them: the cells are compared as they are.
 */
export const WORDED_FIELDS: Readonly<Partial<Record<Entity['kind'], ReadonlySet<string>>>> = {
  'owner-decision': new Set(['tasks']),
  finding: new Set(['rejectedBy', 'sameAs', 'transferredTo', 'transferredAlso', 'sourceRecord']),
};
/** A decision the intro of a page's 待负责人决定 names and no table has: the old reading's alone. */
const worded = (e: Entity) => e.kind === 'owner-decision' && e.stateSource === 'prose';
/** A task's item of 下一步 as the page writes it (compared as 下一步, kind `next`). */
export const NEXT_FIELDS: ReadonlySet<string> = new Set(['next', 'activeLabel']);

/** A side of the comparison: its bundle and, per compared project, its 下一步 items (T10 text without the number) in order. */
export interface ShadowSide {
  core: Pick<Core, 'entities' | 'edges'>;
  next: ReadonlyMap<string, readonly string[]>;
}

const NONE = '—';

/** JSON with the keys of every object sorted, so that equal values give equal texts. */
export function canonical(v: unknown): string {
  return JSON.stringify(v, (_k, x: unknown) => (x !== null && typeof x === 'object' && !Array.isArray(x)
    ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
    : x));
}

/** The project an entity or an entity id belongs to among `projects`, if any. */
function projectOf(projects: ReadonlySet<string>, id: string, project?: string): string | undefined {
  if (project !== undefined) return projects.has(project) ? project : undefined;
  const m = /^([a-z]+)[/@]/.exec(id);
  return m && projects.has(m[1]) ? m[1] : undefined;
}

/** Each compared field of each compared entity: `<id> <field>` → [project, value]. */
function entityFields(entities: readonly Entity[], projects: ReadonlySet<string>): Map<string, [string, string]> {
  const out = new Map<string, [string, string]>();
  for (const e of entities) {
    const p = projectOf(projects, e.id, e.project);
    if (p === undefined || worded(e)) continue;
    for (const [field, value] of Object.entries(e)) {
      if (READ_FIELDS.has(field) || NEXT_FIELDS.has(field) || WORDED_FIELDS[e.kind]?.has(field) || value === undefined) continue;
      // the event that set 活动位数 is the export's mark (T60)
      out.set(`${e.id} ${field}`, [p, canonical(field === 'activeSlots' ? { ...value, seq: undefined } : value)]);
    }
  }
  return out;
}

/** Each compared edge: `<kind> <from> → <to>` → [project, value without its source]; those of the entities `left` out are not. */
function edgeKeys(edges: readonly Edge[], projects: ReadonlySet<string>, ids: ReadonlyMap<string, string | undefined>, left: ReadonlySet<string>): Map<string, [string, string]> {
  const out = new Map<string, [string, string]>();
  for (const e of edges) {
    const p = projectOf(projects, e.from, ids.get(e.from)) ?? projectOf(projects, e.to, ids.get(e.to));
    if (p === undefined || left.has(e.from) || left.has(e.to)) continue;
    const { src: _src, ...rest } = e;
    out.set(`${e.kind} ${e.from} → ${e.to}`, [p, canonical(rest)]);
  }
  return out;
}

/** Top-level parts of a budget text at `，`, outside parentheses (full-width or not) and inline code. */
function budgetParts(s: string): string[] {
  const out: string[] = [];
  let depth = 0, code = false, cur = '';
  for (const ch of s) {
    if (ch === '`') code = !code;
    else if (!code && (ch === '（' || ch === '(')) depth++;
    else if (!code && (ch === '）' || ch === ')')) depth = Math.max(0, depth - 1);
    if (ch === '，' && depth === 0 && !code) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  return [...out, cur.trim()];
}

const BUDGET_SIZE = /^(?:XL|[SML])$/;
const BUDGET_LIMIT = /^≤?\s*[0-9]/;
const BUDGET_USED = /^用(?:\s*[0-9]+(?:、[0-9]+)?|量未声明)$/;

/**
 * A 剩余预算 text as T10 gives its value (metadata.md, T10: 规模、上限与已用): the size, the limit of the first clause
 * without the note in parentheses that follows it, and the used part (`用 n`, `用 n、g` or `用量未声明`), joined by
 * `，`; the other clauses are left out. A text that does not read so (no size first, no used part last) is returned
 * as written.
 */
export function budgetCore(text: string): string {
  const parts = budgetParts(text.trim());
  const used = parts[parts.length - 1];
  if (parts.length < 2 || !BUDGET_SIZE.test(parts[0]) || !BUDGET_USED.test(used)) return text;
  const limit = parts.length > 2 && BUDGET_LIMIT.test(parts[1]) ? parts[1].replace(/[（(][\s\S]*$/, '').trim() : undefined;
  return [parts[0], ...(limit ? [limit] : []), used].join('，');
}

/** A 下一步 item with its 剩余预算 (after the last `剩余预算`, to the closing `。`) read as budgetCore gives it. */
export function itemBudgetCore(item: string): string {
  const at = item.lastIndexOf('剩余预算');
  if (at === -1) return item;
  const m = /^(\s*)([\s\S]*?)(。?\s*)$/.exec(item.slice(at + '剩余预算'.length))!;
  return `${item.slice(0, at)}剩余预算${m[1]}${budgetCore(m[2])}${m[3]}`;
}

/**
 * Each 下一步 item of the compared projects: `<task>` → [project, `<place>. <text>`], the writing taken out and the
 * 剩余预算 read as its size, limit and budget used (itemBudgetCore; OD-D537).
 */
function nextItems(next: ReadonlyMap<string, readonly string[]>, projects: ReadonlySet<string>, pageOf: (project: string) => string): Map<string, [string, string]> {
  const out = new Map<string, [string, string]>();
  for (const [p, items] of next) {
    if (!projects.has(p)) continue;
    items.forEach((text, i) => {
      const task = /^`?([a-z]+\/[0-9]+\.[0-9]+\/[A-Z][0-9]{2}\/T[0-9]{2})`?/.exec(text.trim())?.[1] ?? `${p} ${i + 1}`;
      out.set(task, [p, `${i + 1}. ${itemBudgetCore(normalCell(text, pageOf(p)).replace(/\s+/g, ' '))}`]);
    });
  }
  return out;
}

function differ(kind: ShadowDifference['kind'], page: Map<string, [string, string]>, exp: Map<string, [string, string]>, out: ShadowDifference[]): void {
  for (const id of [...new Set([...page.keys(), ...exp.keys()])].sort()) {
    const a = page.get(id), b = exp.get(id);
    if (a?.[1] === b?.[1]) continue;
    out.push({ project: (a ?? b)![0], kind, id, page: a?.[1] ?? NONE, export: b?.[1] ?? NONE });
  }
}

/** The text a side's SHA-256 is of: one line per compared value (`<kind> <id>\t<value>`), sorted. */
function sideText(parts: [string, Map<string, [string, string]>][]): string {
  return parts.flatMap(([kind, m]) => [...m].map(([id, [, v]]) => `${kind} ${id}\t${v}`)).sort().join('\n') + '\n';
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

/**
 * The differences of the two sides for `projects` (each a project read from its pages in `page` and from the export
 * in `exp`), and the SHA-256 of each side's compared text; `pageOf` gives a project's status page (the 下一步 links
 * resolve from it).
 */
export function compareSides(projects: readonly string[], page: ShadowSide, exp: ShadowSide, pageOf: (project: string) => string): {
  differences: ShadowDifference[]; sha256: ShadowReport['sha256']; texts: { page: string; export: string };
} {
  const set = new Set(projects);
  const idsOf = (c: ShadowSide['core']) => new Map(c.entities.map(e => [e.id, e.project]));
  const left = new Set([page, exp].flatMap(s => s.core.entities.filter(worded).map(e => e.id)));
  const sides = [page, exp].map(s => {
    const ids = idsOf(s.core);
    return { entity: entityFields(s.core.entities, set), edge: edgeKeys(s.core.edges, set, ids, left), next: nextItems(s.next, set, pageOf) };
  });
  const differences: ShadowDifference[] = [];
  for (const kind of ['entity', 'edge', 'next'] as const) differ(kind, sides[0][kind], sides[1][kind], differences);
  const texts = sides.map(s => sideText([['entity', s.entity], ['edge', s.edge], ['next', s.next]]));
  return { differences, sha256: { page: sha256(texts[0]), export: sha256(texts[1]) }, texts: { page: texts[0], export: texts[1] } };
}
