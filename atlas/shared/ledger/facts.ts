// The ledger's facts that the active-slot and next-step functions read (next.ts, LedgerFacts), from the
// projection's main group and the events in seq order (koine/0.3/A03/T01 D2). Main only: there a
// switched project's events act, and a project in its shadow period has what the import and the
// continuous mirror derived from git (koine/0.3/A05/T02); the shadow group's trial writes are for
// comparison (三种模式). Besides the projection, one pass over the events gives what it does not keep:
// - the `until` of each stop in force (wait.ts's stopUntils, the one copy of that reading);
// - when each wait in force was set (its seq), for koine's pass-over of the first to arrive;
// - the claims pending per subject (a proposal not yet confirmed or rejected), shown only;
// - the seq of each record's `record.merged` (the order the records merged, 0.3's DD-207);
// - the findings and their 承接任务: the imported `finding.row` facts in force (genesis.ts); the
//   findings of `finding.*` events join them when their projection is in atlas/shared (batch 2).

import { genesisFacts } from './genesis.ts';
import type { FindingFacts, LedgerFacts, TaskFacts } from './next.ts';
import { groupOfEvent, ownerOf, type Group, type LedgerEvent } from './projection.ts';
import type { LedgerSpec } from './spec.ts';
import { stopUntils } from './wait.ts';

/** What the events give beyond the projection's main group. */
export interface FactsIndex {
  stopUntil: ReadonlyMap<string, string | null>;
  waitSeq: ReadonlyMap<string, number>;
  claims: ReadonlyMap<string, ReadonlySet<string>>;
  /** Record path → the seq of its `record.merged`. */
  merged: ReadonlyMap<string, number>;
  /** Per project. */
  findings: ReadonlyMap<string, readonly FindingFacts[]>;
}

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** The index of the events in seq order (main group). */
export function factsIndex(spec: LedgerSpec, events: readonly LedgerEvent[]): FactsIndex {
  const waitSeq = new Map<string, number>();
  const merged = new Map<string, number>();
  const pending = new Map<string, { subject: string; claim: string }>();
  const taskShape = new RegExp(spec.shapes.task);
  for (const ev of events) {
    if (groupOfEvent(spec, ev) !== 'main') continue;
    if (ev.type === 'wait.set') waitSeq.set(ev.subject, ev.seq);
    if (ev.type === 'record.merged' && !merged.has(ev.subject)) merged.set(ev.subject, ev.seq);
    if (ev.type === 'wait.clear') waitSeq.delete(ev.subject);
    if (ev.type === 'genesis' && ev.payload.fact === 'wait.set' && isObj(ev.payload.value) && typeof ev.payload.value.task === 'string' && taskShape.test(ev.payload.value.task)) {
      if (ev.payload.value.removed === true) waitSeq.delete(ev.payload.value.task);
      else waitSeq.set(ev.payload.value.task, ev.seq);
    }
    if (ev.type.startsWith('claim.') && typeof ev.payload.claim === 'string' && typeof ev.payload.record === 'string') {
      const k = `${ev.subject}\u0000${ev.payload.claim}\u0000${ev.payload.record}`;
      if (ev.type === 'claim.propose') pending.set(k, { subject: ev.subject, claim: ev.payload.claim });
      else pending.delete(k);
    }
  }
  const claims = new Map<string, Set<string>>();
  for (const p of pending.values()) claims.set(p.subject, (claims.get(p.subject) ?? new Set()).add(p.claim));
  const findings = new Map<string, FindingFacts[]>();
  for (const [project, facts] of genesisFacts(spec, events)) {
    const list: FindingFacts[] = [];
    for (const f of facts.values()) {
      if (f.fact !== 'finding.row' || typeof f.value.id !== 'string') continue;
      const stage = typeof f.value.stage === 'string' ? f.value.stage.split('/')[1] : undefined;
      list.push({ id: f.value.id, open: f.value.table === 'open' && f.value.state === 'OPEN', ...(stage ? { stage } : {}), assignees: strList(f.value.assignees) });
    }
    findings.set(project, list);
  }
  return { stopUntil: stopUntils(spec, events), waitSeq, claims, merged, findings };
}

/**
 * The facts of a project from the main group and the index (without it: no stop's until, no wait's seq,
 * no pending close, no merge order, no finding). The index may be given as a function: it is then
 * computed the first time a fact needs it (the guards of one event rarely do). With `stage`, N is
 * the project's `slots.set` only when it holds for that stage (DD-233).
 */
export function ledgerFacts(spec: LedgerSpec, g: Group, project: string, indexOf?: FactsIndex | (() => FactsIndex | undefined), stage?: string): LedgerFacts {
  let cached: FactsIndex | undefined;
  let done = false;
  const ix = (): FactsIndex | undefined => {
    if (!done) {
      cached = typeof indexOf === 'function' ? indexOf() : indexOf;
      done = true;
    }
    return cached;
  };
  const decisions = Object.entries(g.decisions)
    .filter(([id]) => ownerOf(spec, id) === project)
    .map(([id, d]) => ({ id, open: d.state === 'open', tasks: d.tasks }));
  const notices = Object.values(g.notices).filter(n => n.project === project).map(n => ({ kind: n.kind, about: n.about, to: n.to, acked: n.acked }));
  // N holds for the stage its slots.set names (DD-233): another stage of the project starts from its
  // initial value. Without `stage` (a caller reading no stage) and for a value naming none, N as written.
  const s = Object.hasOwn(g.slots, project) ? g.slots[project] : undefined;
  const slots = s && (stage === undefined || s.stage === null || s.stage === stage) ? s.slots : undefined;
  return {
    task: (id: string): TaskFacts | undefined => {
      if (!Object.hasOwn(g.tasks, id)) return undefined;
      const t = g.tasks[id];
      const index = ix();
      const seq = index?.waitSeq.get(id);
      const claims = index?.claims.get(id);
      return {
        ...t, stopUntil: index?.stopUntil.get(id) ?? null,
        ...(seq !== undefined ? { waitSeq: seq } : {}), ...(claims ? { claims: [...claims].sort() } : {}),
      };
    },
    ...(slots !== undefined ? { slots } : {}),
    get findings() {
      return ix()?.findings.get(project) ?? [];
    },
    decisions,
    notices,
    merged: (path: string) => ix()?.merged.get(path),
  };
}
