// The shadow comparison (koine/0.3/A05/T02 D4, inventory no 124–125; ADR-0076 decision 11): on one koine commit,
// the extractor's bundle that reads the projects' status pages against the one that reads them from the export, and
// the 下一步 the status page writes against the one the ledger gives. Pure: the two bundles and the two 下一步 lists in,
// the differences and the two sides' compared texts out (ledger/shadow/main.ts reads and writes).
//
// - Entities: those of a compared project (its `project`, or an id `<project>/…` or `<project>@…`), each field
//   compared as JSON, but for the fields that say where or how a value was read, not what it is (READ_FIELDS: the
//   source, the export's marks, the history of the commits that wrote it, how a decider was read), and a task's item of
//   下一步 (NEXT_FIELDS: compared as 下一步 below; a stage read from the export has none, its 下一步 is the ledger's). A
//   field one side has and the other lacks is a difference too (`—`).
// - Edges: those from or to an entity of a compared project, by kind, from and to; an edge one side lacks is a
//   difference.
// - 下一步: each item by its task, its place and text with the differences of writing taken out (the import's
//   comparison's, ledger/import/compare.ts normalCell: whitespace, backticks, links resolved from the status page).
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
    if (p === undefined) continue;
    for (const [field, value] of Object.entries(e)) {
      if (READ_FIELDS.has(field) || NEXT_FIELDS.has(field) || value === undefined) continue;
      out.set(`${e.id} ${field}`, [p, canonical(value)]);
    }
  }
  return out;
}

/** Each compared edge: `<kind> <from> → <to>` → [project, value without its source]. */
function edgeKeys(edges: readonly Edge[], projects: ReadonlySet<string>, ids: ReadonlyMap<string, string | undefined>): Map<string, [string, string]> {
  const out = new Map<string, [string, string]>();
  for (const e of edges) {
    const p = projectOf(projects, e.from, ids.get(e.from)) ?? projectOf(projects, e.to, ids.get(e.to));
    if (p === undefined) continue;
    const { src: _src, ...rest } = e;
    out.set(`${e.kind} ${e.from} → ${e.to}`, [p, canonical(rest)]);
  }
  return out;
}

/** Each 下一步 item of the compared projects: `<task>` → [project, `<place>. <text>`], the writing taken out. */
function nextItems(next: ReadonlyMap<string, readonly string[]>, projects: ReadonlySet<string>, pageOf: (project: string) => string): Map<string, [string, string]> {
  const out = new Map<string, [string, string]>();
  for (const [p, items] of next) {
    if (!projects.has(p)) continue;
    items.forEach((text, i) => {
      const task = /^`?([a-z]+\/[0-9]+\.[0-9]+\/[A-Z][0-9]{2}\/T[0-9]{2})`?/.exec(text.trim())?.[1] ?? `${p} ${i + 1}`;
      out.set(task, [p, `${i + 1}. ${normalCell(text, pageOf(p)).replace(/\s+/g, ' ')}`]);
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
  const sides = [page, exp].map(s => {
    const ids = idsOf(s.core);
    return { entity: entityFields(s.core.entities, set), edge: edgeKeys(s.core.edges, set, ids), next: nextItems(s.next, set, pageOf) };
  });
  const differences: ShadowDifference[] = [];
  for (const kind of ['entity', 'edge', 'next'] as const) differ(kind, sides[0][kind], sides[1][kind], differences);
  const texts = sides.map(s => sideText([['entity', s.entity], ['edge', s.edge], ['next', s.next]]));
  return { differences, sha256: { page: sha256(texts[0]), export: sha256(texts[1]) }, texts: { page: texts[0], export: texts[1] } };
}
