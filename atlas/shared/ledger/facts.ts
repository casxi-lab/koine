// The ledger's facts that the active-slot and next-step functions read (next.ts, LedgerFacts), from the
// projection's main group and the events in seq order (koine/0.3/A03/T01 D2). Main only: there a
// switched project's events act, and a project in its shadow period has what the import and the
// continuous mirror derived from git (koine/0.3/A05/T02); the shadow group's trial writes are for
// comparison (三种模式). Besides the projection, one pass over the events gives what it does not keep:
// - the `until` of each stop in force (wait.ts's stopUntils, the one copy of that reading);
// - when each wait in force was set (its seq), for koine's pass-over of the first to arrive;
// - the claims pending per subject (a proposal not yet confirmed or rejected), shown only;
// - the tasks whose start is pending on a single record: a start claim proposed on a path whose file name ends
//   `-single.md` (shared/single.ts; ADR-0083 decision 4: batch.open's exemption for batch 1, koine/0.3/A03/T00
//   inventory no 31); the ledger holds no record's kind, the claim's path is what it holds;
// - the seq of each record's `record.merged` (the order the records merged, 0.3's DD-207);
// - the findings and their 承接任务: the projection's findings (projection.ts; koine/0.3/A03/T01 batch
//   3), but a row the import holds OPEN outside the table of open findings (等补记录: OPEN until its
//   backfill record merges, ADR-0082 decision 18) reads as not open while the projection holds it
//   OPEN, after a note, a grade or a claim on it too (review 1, H-2), so it runs no reserved row; once
//   a confirmation or the row imported again changes its state, the projection's state is read.
// The guards read one more of the indexer: who registered each decision first (`registrations`; koine/0.4/A02/T03).

import { scanRefs } from '../ids.ts';
import { singlePath } from '../single.ts';
import { genesisStep, type Fact } from './genesis.ts';
import type { FindingFacts, LedgerFacts, TaskFacts } from './next.ts';
import { groupOfEvent, ownerOf, slotsOf, type Group, type LedgerEvent, type TaskState } from './projection.ts';
import type { LedgerSpec } from './spec.ts';
import { stopStep } from './wait.ts';

/** What the events give beyond the projection's main group. */
export interface FactsIndex {
  stopUntil: ReadonlyMap<string, string | null>;
  waitSeq: ReadonlyMap<string, number>;
  claims: ReadonlyMap<string, ReadonlySet<string>>;
  /** The tasks with a start claim pending on a single record's path (singlePath). */
  singleStarts: ReadonlySet<string>;
  /** Record path → the seq of its `record.merged`. */
  merged: ReadonlyMap<string, number>;
  /** Per project. */
  findings: ReadonlyMap<string, readonly IndexedFinding[]>;
}

/** The first registration of a decision, which no correction changes (koine/0.4/A02/T03, design row 11). */
export interface Registration { at: string; session: string; label: string; tasks: readonly string[] }

/** An imported finding row as the index keeps it; `awaiting`: OPEN outside the table of open findings (等补记录). */
export interface IndexedFinding extends FindingFacts { awaiting: boolean }

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** The index of the events in seq order (main group). */
export function factsIndex(spec: LedgerSpec, events: readonly LedgerEvent[]): FactsIndex {
  const x = new FactsIndexer(spec);
  for (const ev of events) x.add(ev);
  return x.index();
}

/**
 * The index kept as the events come, one at a time in seq order (DD-217): the ledger agent keeps one
 * beside its projection, and the reconciler's self-check beside its state, so neither reads the
 * events again for each judgement. `factsIndex` is this over a list; both give the same index.
 */
export class FactsIndexer {
  private readonly spec: LedgerSpec;
  private readonly waitSeq = new Map<string, number>();
  private readonly merged = new Map<string, number>();
  private readonly pending = new Map<string, { subject: string; claim: string; record: string }>();
  private readonly stops = new Map<string, string | null>();
  private readonly facts = new Map<string, Map<string, Fact>>();
  private readonly registered = new Map<string, Registration>();
  private readonly taskShape: RegExp;

  constructor(spec: LedgerSpec) {
    this.spec = spec;
    this.taskShape = new RegExp(spec.shapes.task);
  }

  add(ev: LedgerEvent): void {
    stopStep(this.spec, this.stops, ev, 'main');
    genesisStep(this.spec, this.facts, ev);
    if (groupOfEvent(this.spec, ev) !== 'main') return;
    if (ev.type === 'wait.set') this.waitSeq.set(ev.subject, ev.seq);
    if (ev.type === 'record.merged' && !this.merged.has(ev.subject)) this.merged.set(ev.subject, ev.seq);
    if (ev.type === 'wait.clear') this.waitSeq.delete(ev.subject);
    if (ev.type === 'decision.open' && ev.corrects === undefined && !this.registered.has(ev.subject)) {
      const { at, actor: { session, label } } = ev as unknown as { at: string; actor: { session: string; label: string } };
      this.registered.set(ev.subject, { at, session, label, tasks: strList(ev.payload.tasks) });
    }
    if (ev.type === 'genesis' && ev.payload.fact === 'wait.set' && isObj(ev.payload.value) && typeof ev.payload.value.task === 'string' && this.taskShape.test(ev.payload.value.task)) {
      if (ev.payload.value.removed === true) this.waitSeq.delete(ev.payload.value.task);
      else this.waitSeq.set(ev.payload.value.task, ev.seq);
    }
    if (ev.type.startsWith('claim.') && typeof ev.payload.claim === 'string' && typeof ev.payload.record === 'string') {
      const k = `${ev.subject}\u0000${ev.payload.claim}\u0000${ev.payload.record}`;
      if (ev.type === 'claim.propose') this.pending.set(k, { subject: ev.subject, claim: ev.payload.claim, record: ev.payload.record });
      else this.pending.delete(k);
    }
  }

  /** The imported facts in force (genesis.ts's genesisFacts of the same events). */
  genesis(): ReadonlyMap<string, ReadonlyMap<string, Fact>> {
    return this.facts;
  }

  /** Of each decision that an event registered, and not the import: by whom, and when. */
  registrations(): ReadonlyMap<string, Registration> {
    return this.registered;
  }

  /** The index now: a copy, which later events do not change. */
  index(): FactsIndex {
    const claims = new Map<string, Set<string>>();
    const singleStarts = new Set<string>();
    for (const p of this.pending.values()) {
      claims.set(p.subject, (claims.get(p.subject) ?? new Set()).add(p.claim));
      if (p.claim === 'start' && singlePath(p.record)) singleStarts.add(p.subject);
    }
    const findings = new Map<string, IndexedFinding[]>();
    for (const [project, facts] of this.facts) {
      const list: IndexedFinding[] = [];
      for (const f of facts.values()) {
        if (f.fact !== 'finding.row' || typeof f.value.id !== 'string') continue;
        const stage = typeof f.value.stage === 'string' ? f.value.stage.split('/')[1] : undefined;
        const awaiting = f.value.table !== 'open' && f.value.state === 'OPEN';
        list.push({ id: f.value.id, open: f.value.state === 'OPEN' && !awaiting, ...(stage ? { stage } : {}), assignees: strList(f.value.assignees), awaiting });
      }
      findings.set(project, list);
    }
    return { stopUntil: new Map(this.stops), waitSeq: new Map(this.waitSeq), claims, singleStarts, merged: new Map(this.merged), findings };
  }

  /** A copy that goes on alone (the agent's working state: the stored events' index, then the queued events). */
  clone(): FactsIndexer {
    const c = new FactsIndexer(this.spec);
    for (const [k, v] of this.waitSeq) c.waitSeq.set(k, v);
    for (const [k, v] of this.merged) c.merged.set(k, v);
    for (const [k, v] of this.pending) c.pending.set(k, v);
    for (const [k, v] of this.stops) c.stops.set(k, v);
    for (const [k, v] of this.facts) c.facts.set(k, new Map(v));
    for (const [k, v] of this.registered) c.registered.set(k, v);
    return c;
  }
}

/** Where a plan view reads the index: the events (indexed when a fact first needs them), or a function that gives it. */
export type IndexSource = readonly LedgerEvent[] | (() => FactsIndex | undefined);

/**
 * The facts of a project from the main group and the index (without it: no stop's until, no wait's seq,
 * no pending close, no merge order, no finding). The index may be given as a function: it is then
 * computed the first time a fact needs it (the guards of one event rarely do). With `stage`, N is
 * the project's `slots.set` of that stage (DD-233; each stage keeps its own, review 1 M-2).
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
  // N holds for the stage its slots.set names (DD-233): a stage without one starts from its initial
  // value. Without `stage` (a caller reading no stage), the last N written.
  const slots = slotsOf(g, project, stage)?.slots;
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
        ...(index?.singleStarts.has(id) ? { singleStart: true } : {}),
      };
    },
    ...(slots !== undefined ? { slots } : {}),
    get findings() {
      // The projection's findings of the project; an imported row awaiting its backfill record is not open while the projection holds it OPEN.
      const imported = new Map((ix()?.findings.get(project) ?? []).map(f => [f.id, f]));
      const out: FindingFacts[] = [];
      for (const [id, f] of Object.entries(g.findings)) {
        if (ownerOf(spec, id) !== project) continue;
        const awaiting = imported.get(id)?.awaiting === true;
        out.push({ id, open: f.state === spec.finding.open && !awaiting, ...(f.stage.includes('/') ? { stage: f.stage.split('/')[1] } : {}), assignees: f.assignees });
        imported.delete(id);
      }
      return [...out, ...[...imported.values()].map(({ awaiting: _, ...row }) => row)];
    },
    decisions,
    notices,
    merged: (path: string) => ix()?.merged.get(path),
  };
}

/** The decisions the `on` of a wait names. */
export const decisionsOn = ({ wait }: TaskState): string[] => (wait?.on ? scanRefs(wait.on).filter(r => r.kind === 'owner-decision').map(r => r.id) : []);

/**
 * The open decisions that hold up each task: those that name it (`namedBy`; the site knows more of them than the ledger, from the
 * bundle), and those its own wait for the owner names. The id grammar has to be configured (shared/ids.ts).
 */
export function decisionsNaming(g: Group, namedBy: (id: string) => readonly string[] = id => g.decisions[id].tasks): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const waiting = Object.entries(g.tasks).filter(([, x]) => x.wait?.reason === 'owner-decision').map(([t, x]) => [t, decisionsOn(x)] as const);
  for (const [id, d] of Object.entries(g.decisions)) {
    if (d.state !== 'open') continue;
    const held = new Set([...namedBy(id), ...waiting.filter(([, on]) => on.includes(id)).map(([t]) => t)]);
    for (const t of held) out.set(t, [...(out.get(t) ?? []), id]);
  }
  return out;
}

/** The facts' decisions with the tasks that each open one holds up, whatever it names itself (`decisionsNaming`): what the next steps are worked out from. */
export const decisionsHolding = ({ decisions }: LedgerFacts, naming: ReadonlyMap<string, string[]>): LedgerFacts['decisions'] =>
  decisions?.map(d => (d.open ? { ...d, tasks: [...naming.keys()].filter(t => naming.get(t)!.includes(d.id)) } : d));
