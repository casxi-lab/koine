// The marks of where a value comes from (Core.origins, shared/model.ts Origins; koine/0.3/A02/T01 D4): the fields that
// are marked, and how one is read. The extractor writes them (extractor/lib/origins.ts), the query command reads them.

import type { Core, Edge, Entity, EntityId, EntityKind, Origin, Origins } from './model.ts';

/** The name `except` gives an edge: `<kind> <from> → <to>`, its one field `edge`. */
export const edgeKey = (e: Pick<Edge, 'kind' | 'from' | 'to'>): string => `${e.kind} ${e.from} → ${e.to}`;
export const EDGE_FIELD = 'edge';

/**
 * The reasons D3 of koine/0.3/A02/T01 lets the old reading be called for, once every project is switched (the frozen files
 * without front matter, the archive's bare references, what lies before the switch); `not-switched` is counted apart, by
 * project (extractor/old-reading/permit.ts).
 */
export const D3_REASONS: readonly string[] = ['no-front-matter', 'archived-reference', 'before-switch', 'pr-before-switch'];

/** A marked value of an entity: the field of the name, `wait` and `answeredBy` in the entity's `ledger`. */
export function markedValue(e: Entity, field: string): unknown {
  if (field === 'wait') return e.kind === 'task' ? e.ledger?.wait : undefined;
  if (field === 'answeredBy') return e.kind === 'owner-decision' ? e.ledger?.answeredBy : undefined;
  return (e as unknown as Record<string, unknown>)[field];
}

/**
 * The origin of each marked value of `core`: a field `default` names for the entity's kind has the origin `except` gives
 * it, else the default. Undefined for a field without a mark, which says nothing of where it comes from.
 */
export function originReader(origins: Origins): { of(kind: EntityKind, id: EntityId, field: string): Origin | undefined; edge(e: Pick<Edge, 'kind' | 'from' | 'to'>): Origin | undefined } {
  const except = new Map<string, Record<string, Origin>>();
  for (const x of origins.except) for (const id of x.ids) except.set(id, x.fields);
  return {
    of: (kind, id, field) => except.get(id)?.[field] ?? origins.default[kind]?.[field],
    edge: e => except.get(edgeKey(e))?.[EDGE_FIELD] ?? origins.edges[e.kind],
  };
}

/** The entities and edges of `core` that have a marked field (`fields`, by kind) and no mark of it in `marks`. */
export function unmarked(core: Pick<Core, 'entities' | 'edges'>, origins: Pick<Origins, 'default' | 'edges'>, has: (id: string, field: string) => boolean): string[] {
  return [
    ...core.entities.flatMap(e => Object.keys(origins.default[e.kind] ?? {}).filter(f => markedValue(e, f) !== undefined && !has(e.id, f)).map(f => `${e.id} ${f}`)),
    ...core.edges.filter(e => origins.edges[e.kind] !== undefined && !has(edgeKey(e), EDGE_FIELD)).map(edgeKey),
  ];
}
