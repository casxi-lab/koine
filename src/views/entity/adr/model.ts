// Derived views of an ADR: decision groups (H3 groups, lettered children under their parent),
// relations grouped by type, the decisions a relation's parts name, and the relation
// neighbourhood for the graph. Pure functions over the Atlas.

import type { Adr, AdrRelation, AdrRelationType, Decision, EntityId } from '@shared/model';
import type { Atlas } from '@/data';
import { RELATION, type RelationWeight } from '../labels';

export interface DecisionNode {
  d: Decision;
  children: Decision[];
}

export interface DecisionGroup {
  key: string;
  title?: string;
  nodes: DecisionNode[];
}

export function decisionsOf(atlas: Atlas, adr: Adr): Decision[] {
  return adr.decisions.map(id => atlas.getAs(id, 'decision')).filter((d): d is Decision => !!d);
}

/** Decisions in document order: consecutive runs of one H3 group; lettered items under their parent. */
export function decisionGroups(atlas: Atlas, adr: Adr): DecisionGroup[] {
  const all = decisionsOf(atlas, adr);
  const nodes = new Map<string, DecisionNode>();
  const groups: DecisionGroup[] = [];
  for (const d of all) {
    if (d.parent && nodes.has(d.parent)) {
      nodes.get(d.parent)!.children.push(d);
      continue;
    }
    const node: DecisionNode = { d, children: [] };
    nodes.set(d.key, node);
    const title = d.group;
    const last = groups[groups.length - 1];
    if (last && last.title === title) last.nodes.push(node);
    else groups.push({ key: `${groups.length}-${title ?? ''}`, title, nodes: [node] });
  }
  return groups;
}

export interface RelationBucket {
  type: AdrRelationType;
  rels: AdrRelation[];
}

export function bucketRelations(rels: AdrRelation[]): RelationBucket[] {
  const m = new Map<AdrRelationType, AdrRelation[]>();
  for (const r of rels) (m.get(r.type) ?? m.set(r.type, []).get(r.type)!).push(r);
  return [...m.entries()]
    .map(([type, rs]) => ({ type, rels: rs.sort((a, b) => (a.to + a.from).localeCompare(b.to + b.from)) }))
    .sort((a, b) => (RELATION[a.type]?.order ?? 99) - (RELATION[b.type]?.order ?? 99));
}

/** Decision ids of `adr` named by part phrases ("决策 3 P2", "决策 13", "D1-a"). */
export function partDecisions(atlas: Atlas, adr: EntityId, parts: string[] | undefined): EntityId[] {
  const out: EntityId[] = [];
  for (const p of parts ?? []) {
    for (const m of p.matchAll(/(?:决策\s*)?\b(D\d+(?:-[a-z])?|[A-Z]\d+)\b|决策\s*(\d+|[①-⑳])/g)) {
      const key = m[1] ?? m[2];
      const id = `${adr}#${key}`;
      if (key && atlas.byId.has(id) && !out.includes(id)) out.push(id);
    }
  }
  return out;
}

/** Relations that touch one decision of `adr`: inbound ones whose parts name it, outgoing ones it carries. */
export function relationsOfDecision(atlas: Atlas, adr: Adr, d: Decision): { inbound: AdrRelation[]; outgoing: AdrRelation[] } {
  const inbound = adr.inbound.filter(r => partDecisions(atlas, adr.id, r.parts ?? (r.part ? [r.part] : [])).includes(d.id));
  const outgoing = adr.relations.filter(r => (r.decisions ?? []).includes(d.key));
  return { inbound, outgoing };
}

const WEIGHT_RANK: Record<RelationWeight, number> = { changes: 0, adds: 1, context: 2 };

export function strongest(rels: AdrRelation[]): RelationWeight {
  let w: RelationWeight = 'context';
  for (const r of rels) {
    const rw = RELATION[r.type]?.weight ?? 'context';
    if (WEIGHT_RANK[rw] < WEIGHT_RANK[w]) w = rw;
  }
  return w;
}

export interface Neighbour {
  id: EntityId;
  adr?: Adr;
  out: AdrRelation[];   // center → neighbour
  in: AdrRelation[];    // neighbour → center
}

/** ADRs related to `adr` (either direction), deduplicated; relations to non-ADR targets dropped. */
export function neighbourhood(atlas: Atlas, adr: Adr): Neighbour[] {
  const m = new Map<EntityId, Neighbour>();
  const get = (id: EntityId) => {
    let n = m.get(id);
    if (!n) {
      n = { id, adr: atlas.getAs(id, 'adr'), out: [], in: [] };
      m.set(id, n);
    }
    return n;
  };
  for (const r of adr.relations) if (r.to !== adr.id && atlas.get(r.to)) get(r.to).out.push(r);
  for (const r of adr.inbound) if (r.from !== adr.id && atlas.get(r.from)) get(r.from).in.push(r);
  const num = (n: Neighbour) => n.adr?.number ?? 9999;
  return [...m.values()].sort((a, b) => WEIGHT_RANK[strongest([...a.out, ...a.in])] - WEIGHT_RANK[strongest([...b.out, ...b.in])] || num(a) - num(b));
}

/** Relations among the neighbours themselves (for the second-degree overlay). */
export function relationsAmong(atlas: Atlas, ids: EntityId[]): AdrRelation[] {
  const set = new Set(ids);
  const out: AdrRelation[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    const a = atlas.getAs(id, 'adr');
    for (const r of a?.relations ?? []) {
      if (!set.has(r.to) || r.to === id) continue;
      const k = `${r.from}>${r.to}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(r);
    }
  }
  return out;
}

/** Verbs of a bundle of relations, strongest first, without repeats ("修订 · 补充"). */
export function verbs(rels: AdrRelation[], dir: 'out' | 'in'): string[] {
  const types = [...new Set(rels.map(r => r.type))].sort((a, b) => (RELATION[a]?.order ?? 99) - (RELATION[b]?.order ?? 99));
  return types.map(t => (dir === 'out' ? RELATION[t]?.label : RELATION[t]?.inLabel) ?? t);
}
