// The collector of the origin marks (Core.origins; koine/0.3/A02/T01 D4): where a value is assigned, the code that assigns
// it says where it comes from, so a value taken from the first of several sources has the mark of the one taken. A later
// mark of a field replaces the earlier one, as the value does. The marks are at the top level of the bundle, not on the
// entities, so that entities, edges and diagnostics are what they are without them.
//
// - `set` marks what was not read by the old reading; `old` needs the Permit the old function was called with, so that a
//   value cannot be marked `old` without a reason to read it so (old-reading/permit.ts), as it cannot be read so.
// - `origins` writes the defaults, what differs from them, and the counts of the old reading's calls from the same
//   OldReading as the info `old-reading`. A marked field that has a value and no mark is the error `origin-missing`:
//   the default would say something of it that no code did.
//
// Marked so far: the four classes of the board (query/main.ts), that is the inputs of the active slots, the findings,
// the owner decisions and the current versions. Every other field has no mark yet (koine/0.3/A02/T01 batch 4).

import type { Core, Diagnostic, Edge, EdgeKind, EntityId, EntityKind, Origin, Origins } from '../../shared/model.ts';
import { EDGE_FIELD, edgeKey, unmarked } from '../../shared/origins.ts';
import type { OldReading, Permit } from '../old-reading/index.ts';
import { diag } from './context.ts';

/** The marked fields of each kind and the origin most of them have. */
export const DEFAULT_ORIGINS: Partial<Record<EntityKind, Record<string, Origin>>> = {
  project: { currentVersion: 'column' },
  version: { activeSlots: 'ledger' },
  task: { work: 'ledger', active: 'ledger', wait: 'ledger' },
  finding: { state: 'ledger', ownerTasks: 'ledger', assignees: 'ledger' },
  'owner-decision': { state: 'ledger', tasks: 'ledger', decidedBy: 'ledger', answeredBy: 'ledger' },
};
export const EDGE_ORIGINS: Partial<Record<EdgeKind, Origin>> = { concludes: 'field' };

type EdgeId = Pick<Edge, 'kind' | 'from' | 'to'>;
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export class OriginMarks {
  private readonly marks = new Map<string, Record<string, Origin>>();

  set(id: EntityId, origin: Exclude<Origin, 'old'>, ...fields: string[]): void {
    this.put(id, origin, fields);
  }

  /** The value was read by an old function called with `permit`. */
  old(_permit: Permit, id: EntityId, ...fields: string[]): void {
    this.put(id, 'old', fields);
  }

  edge(e: EdgeId, origin: Exclude<Origin, 'old'>): void {
    this.put(edgeKey(e), origin, [EDGE_FIELD]);
  }

  oldEdge(_permit: Permit, e: EdgeId): void {
    this.put(edgeKey(e), 'old', [EDGE_FIELD]);
  }

  private put(id: string, origin: Origin, fields: readonly string[]): void {
    const m = this.marks.get(id) ?? this.marks.set(id, {}).get(id)!;
    for (const f of fields) m[f] = origin;
  }

  /** The marks of `core` as the bundle holds them, with the calls of `old` so far, and the values no code marked. */
  origins(core: Pick<Core, 'entities' | 'edges'>, old: OldReading): { origins: Origins; diagnostics: Diagnostic[] } {
    const kindOf = new Map<string, Record<string, Origin>>([
      ...core.entities.flatMap(e => (DEFAULT_ORIGINS[e.kind] ? [[e.id, DEFAULT_ORIGINS[e.kind]!] as const] : [])),
      ...core.edges.flatMap(e => (EDGE_ORIGINS[e.kind] ? [[edgeKey(e), { [EDGE_FIELD]: EDGE_ORIGINS[e.kind]! }] as const] : [])),
    ]);
    const groups = new Map<string, { fields: Record<string, Origin>; ids: string[] }>();
    for (const [id, m] of this.marks) {
      const given = kindOf.get(id);
      const fields = Object.fromEntries(Object.entries(m).filter(([f, o]) => given?.[f] !== undefined && given[f] !== o).sort(([a], [b]) => byText(a, b)));
      if (Object.keys(fields).length === 0) continue;
      const key = JSON.stringify(fields);
      (groups.get(key) ?? groups.set(key, { fields, ids: [] }).get(key)!).ids.push(id);
    }
    const origins: Origins = {
      default: DEFAULT_ORIGINS, edges: EDGE_ORIGINS,
      except: [...groups].sort(([a], [b]) => byText(a, b)).map(([, g]) => ({ fields: g.fields, ids: g.ids.sort(byText) })),
      old: old.counts().map(c => ({
        name: c.name, reason: c.reason, ...(c.project !== undefined ? { project: c.project } : {}), calls: [...c.files.values()].reduce((s, n) => s + n, 0), files: c.files.size,
      })),
    };
    const missing = unmarked(core, origins, (id, field) => this.marks.get(id)?.[field] !== undefined);
    return {
      origins,
      diagnostics: missing.length === 0 ? [] : [diag('error', 'origin-missing', `${missing.length} value(s) of a marked field have no origin mark (extractor/lib/origins.ts), e.g. ${missing.slice(0, 5).join('; ')}`)],
    };
  }
}
