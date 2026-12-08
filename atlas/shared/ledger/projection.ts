// The projection of the ledger's events (ADR-0076 decision 4: tasks, batches, the criteria's three
// states, decisions, numbers and notices; findings come with `finding.*`, koine/0.3/A03/T01): a
// pure function of the events in seq order. The Python server keeps the same projection
// (atlas/deploy/atlas_server/ledger.py) and both give the same JCS text for the same events
// (tests/fixtures/ledger/: events.json and projection.json, random.json, projection-edge.json);
// replaying the events and applying them one by one give the same text too.
//
// Two groups: `shadow` holds the events written with mode shadow (the trial writes of a project in
// its shadow period), `main` all the others; neither reads the other, except that a cutover of a
// project drops what the shadow group holds of it (编号与租约: the trial leases do not take numbers
// and are dropped at the cutover). A cutover, a rollback and a genesis `id.floor` act on main
// whatever their mode (the spec's `mainEvents`): a rollback is written while the project's row reads
// 已回退, so its mode is shadow, yet its floor is main's. So is an `id.void` of a project whose
// cutover main holds reads `rollback`, of numbers main still holds leased: the rollback, and a stage
// close after it, void the project's unused leases, which are main's; a trial's lease and void stay in
// the shadow (编号与租约, 作废, OD-D303; koine/0.3/A05/T02 no 128, review 1 M-1). In each group:
// - subjects: the seq of each subject's last event (what `expect` is checked against);
// - tasks: start (none, pending, effective), batch, phase and round, wait, slot (assign, release),
//   stopped, paused, closed, result (the verification result), the criteria checked, pending and
//   rejected, progress, work state, seq;
// - decisions, leases (per prefix: the floor and painted segments leased, returned or void), notices
//   (keyed by the seq of their notice.send), slots (per project, then per stage), cutovers (per project), and the
//   acknowledgements the group holds of notices in the other group (the shadow group's of main's).
// The importer's genesis facts named after a kind (`slots.set`, `wait.set`, `task.stop`,
// `task.pause`) act as that kind, and `decision.row` as a decision asked or answered
// (shared/ledger/genesis.ts; koine/0.3/A05/T02); an `id.floor` raises the prefix's floor.
//
// Maps keyed by what events carry have no prototype, and lists are sorted by code point, as Python
// sorts them, so no key or order differs between the two sides.

import type { LedgerSpec } from './spec.ts';

export interface Segment { from: number; to: number; state: 'leased' | 'returned' | 'void'; seq: number }
export interface Lease { floor: number; segments: Segment[] }
export interface Wait { reason: string; criteria: string[]; on: string | null; until: string | null }
export interface TaskState {
  start: 'none' | 'pending' | 'effective';
  batch: number | null;
  phase: string | null;
  round: number | null;
  wait: Wait | null;
  slot: 'assign' | 'release' | null;
  stopped: boolean;
  paused: boolean;
  closed: boolean;
  result: string;
  checked: string[];
  pending: string[];
  rejected: string[];
  progress: Record<string, string>;
  work: string;
  seq: number;
}
export interface Decision { state: 'open' | 'answered'; tasks: string[]; criteria: string[]; file: string | null; sha256: string | null; seq: number }
export interface Notice { kind: string; about: string; to: string[]; acked: string[]; project: string; seq: number }
/** N of one stage of a project (`Group.slots[project][stage]`, DD-233). */
export interface Slots { slots: number; decision: string; date: string; seq: number }
export interface Cutover { state: 'cutover' | 'rollback'; stage: string; commit: string; deadline: string | null; seq: number }
export interface Group {
  subjects: Record<string, number>;
  tasks: Record<string, TaskState>;
  decisions: Record<string, Decision>;
  leases: Record<string, Lease>;
  notices: Record<string, Notice>;
  /**
   * N by project, then by the stage it holds for (DD-233): the event's `stage`; an imported value's, its
   * status page's. Each stage keeps its own, so N preset for the next stage leaves the current one's
   * (review 1, M-2).
   */
  slots: Record<string, Record<string, Slots>>;
  cutovers: Record<string, Cutover>;
  /** Acknowledgements this group holds of notices it does not (the shadow group's trial acknowledgements of notices in main), by the notice's seq. */
  acks: Record<string, string[]>;
}
export interface Projection { seq: number; groups: { main: Group; shadow: Group } }

/** A stored event: what the server keeps, seq included. */
export interface LedgerEvent {
  seq: number;
  type: string;
  project: string;
  subject: string;
  mode: string;
  payload: Record<string, unknown>;
  [k: string]: unknown;
}

/** A map without a prototype: a key such as `__proto__` is an own key, as in Python. */
const dict = <T>(): Record<string, T> => Object.create(null) as Record<string, T>;

const emptyGroup = (): Group => ({ subjects: dict(), tasks: dict(), decisions: dict(), leases: dict(), notices: dict(), slots: dict(), cutovers: dict(), acks: dict() });
export const emptyProjection = (): Projection => ({ seq: 0, groups: { main: emptyGroup(), shadow: emptyGroup() } });

export const groupOf = (mode: string): 'main' | 'shadow' => (mode === 'shadow' ? 'shadow' : 'main');

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * The group an event acts on: main for the spec's mainEvents, else by its mode; with `main` (the main
 * group before the event), an `id.void` of a project whose cutover there reads `rollback` acts on main
 * when every number it names lies in a segment of main's lease of its subject that is still leased.
 * The callers that apply or judge events pass it; those that only pick events of other kinds need not.
 */
export function groupOfEvent(spec: LedgerSpec, ev: { type: string; mode: string; payload: unknown; project?: string; subject?: string }, main?: Pick<Group, 'cutovers' | 'leases'>): 'main' | 'shadow' {
  const fact = isObj(ev.payload) ? ev.payload.fact : undefined;
  if (spec.mainEvents.some(m => m.type === ev.type && (m.fact === undefined || m.fact === fact))) return 'main';
  if (ev.type === 'id.void' && main !== undefined && typeof ev.project === 'string' && own(main.cutovers, ev.project)?.state === 'rollback'
    && typeof ev.subject === 'string' && isObj(ev.payload) && stillLeased(main, ev.subject, ev.payload.from, ev.payload.to)) return 'main';
  return groupOf(ev.mode);
}

/** Whether every number of [from, to] lies in a segment of the prefix's lease in `g` that is still leased (the segments are sorted and disjoint). */
function stillLeased(g: Pick<Group, 'leases'>, prefix: string, from: unknown, to: unknown): boolean {
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || (from as number) > (to as number)) return false;
  let next = from as number;
  for (const s of own(g.leases, prefix)?.segments ?? []) {
    if (s.state === 'leased' && s.from <= next && next <= s.to) next = s.to + 1;
  }
  return next > (to as number);
}

/** A prefix's floor after its project's rollback: the largest number ever leased, voided included (ADR-0076 decision 13). */
export const floorAfterRollback = (l: Pick<Lease, 'floor' | 'segments'>): number => Math.max(l.floor, ...l.segments.map(s => s.to));

/** Order by code point (Python's order of strings), not by UTF-16 code unit. */
export function byCodePoint(a: string, b: string): number {
  const x = [...a], y = [...b];
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

export const sortedUnique = (xs: string[]): string[] => [...new Set(xs)].sort(byCodePoint);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);
const without = (xs: string[], drop: string[]): string[] => xs.filter(c => !drop.includes(c));

function task(spec: LedgerSpec, g: Group, id: string): TaskState {
  if (!Object.hasOwn(g.tasks, id)) {
    g.tasks[id] = {
      start: 'none', batch: null, phase: null, round: null, wait: null, slot: null, stopped: false, paused: false, closed: false,
      result: spec.work.result, checked: [], pending: [], rejected: [], progress: dict(), work: spec.work.planned, seq: 0,
    };
  }
  return g.tasks[id];
}

function workOf(spec: LedgerSpec, t: TaskState): string {
  if (t.closed) return spec.work.complete;
  if (t.stopped || t.paused || (t.wait && Object.hasOwn(spec.waitReasons, t.wait.reason) && spec.waitReasons[t.wait.reason].blocked)) return spec.work.blocked;
  return t.start === 'effective' ? spec.work.active : spec.work.planned;
}

/** Paint [from, to] with `state` over a prefix's segments (kept sorted and disjoint). */
export function paint(segments: Segment[], from: number, to: number, state: Segment['state'], seq: number): Segment[] {
  const out: Segment[] = [];
  for (const s of segments) {
    if (s.to < from || s.from > to) {
      out.push(s);
      continue;
    }
    if (s.from < from) out.push({ ...s, to: from - 1 });
    if (s.to > to) out.push({ ...s, from: to + 1 });
  }
  out.push({ from, to, state, seq });
  return out.sort((a, b) => a.from - b.from);
}

function lease(g: Group, prefix: string): Lease {
  if (!Object.hasOwn(g.leases, prefix)) g.leases[prefix] = { floor: 0, segments: [] };
  return g.leases[prefix];
}

const own = <T>(m: Record<string, T>, k: string): T | undefined => (Object.hasOwn(m, k) ? m[k] : undefined);

/** The project a subject belongs to (task, finding, decision, prefix, project key or record path). */
export function ownerOf(spec: LedgerSpec, subject: string): string | undefined {
  const re = (s: string) => new RegExp(spec.shapes[s]).test(subject);
  if (re('task')) return subject.split('/')[0];
  if (re('prefix')) return own(spec.prefixes, subject);
  if (re('finding')) return own(spec.prefixes, subject.split('-')[0]);
  if (re('decision')) return own(spec.prefixes, subject.replace(/[0-9]+$/, ''));
  if (re('recordPath')) return subject.split('/')[2];
  if (re('project')) return subject;
  return undefined;
}

function dropShadow(spec: LedgerSpec, p: Projection, project: string): void {
  const s = p.groups.shadow;
  for (const key of ['subjects', 'tasks', 'decisions', 'leases', 'slots'] as const) {
    const m = s[key] as Record<string, unknown>;
    for (const k of Object.keys(m)) if (ownerOf(spec, k) === project) delete m[k];
  }
  for (const [k, n] of Object.entries(s.notices)) {
    if (n.project === project) delete s.notices[k];
    // The project's trial acknowledgements of other projects' shadow notices go too.
    else if (n.acked.includes(project)) n.acked = n.acked.filter(f => f !== project);
  }
  for (const [k, from] of Object.entries(s.acks)) {
    const left = from.filter(f => f !== project);
    if (left.length === 0) delete s.acks[k];
    else s.acks[k] = left;
  }
}

/** A checked claim's verb on criteria of task `t`: proposed (pending), confirmed (checked) or rejected. */
function mark(t: TaskState, verb: string, crit: string[]): void {
  if (verb === 'propose') {
    t.pending = sortedUnique([...t.pending, ...crit]);
    t.rejected = without(t.rejected, crit);
  }
  if (verb === 'confirm') {
    t.pending = without(t.pending, crit);
    t.rejected = without(t.rejected, crit);
    t.checked = sortedUnique([...t.checked, ...crit]);
  }
  if (verb === 'reject') {
    t.pending = without(t.pending, crit);
    t.rejected = sortedUnique([...t.rejected, ...crit]);
  }
}

/**
 * A genesis fact named after an event kind acts as that kind would (shared/ledger/genesis.ts;
 * koine/0.3/A05/T02 D1, 设计定): `task.stop` and `task.pause` stop and pause the task they name,
 * `wait.set` sets its wait, `slots.set` the project's slots (T60's initial value, OD-D285 question 2),
 * and `decision.row` holds the decision as asked (`table: open`) or answered; `removed: true` undoes
 * it. The other facts (rows the renderer reads) and malformed values change nothing.
 */
function genesisFact(spec: LedgerSpec, g: Group, ev: LedgerEvent, fact: unknown, v: Record<string, unknown>): void {
  const gone = v.removed === true;
  if ((fact === 'task.stop' || fact === 'task.pause' || fact === 'wait.set') && typeof v.task === 'string' && new RegExp(spec.shapes.task).test(v.task)) {
    if (fact === 'wait.set' && !gone && typeof v.reason !== 'string') return;
    const t = task(spec, g, v.task);
    if (fact === 'task.stop') t.stopped = !gone;
    else if (fact === 'task.pause') t.paused = !gone;
    else t.wait = gone ? null : { reason: v.reason as string, criteria: strList(v.criteria), on: strOrNull(v.on), until: strOrNull(v.until) };
    t.work = workOf(spec, t);
    t.seq = ev.seq;
  } else if (fact === 'slots.set') {
    // The importer holds one N per project (its page's): a removal takes the project's N away.
    const stage = importedStage(spec, v);
    if (gone) delete g.slots[ev.subject];
    else if (stage !== null && typeof v.slots === 'number' && Number.isSafeInteger(v.slots) && v.slots >= 1) {
      setSlots(g, ev.subject, stage, { slots: v.slots, decision: typeof v.decision === 'string' ? v.decision : '', date: typeof v.date === 'string' ? v.date : '', seq: ev.seq });
    }
  } else if (fact === 'decision.row' && typeof v.id === 'string' && new RegExp(spec.shapes.decision).test(v.id)) {
    if (gone) delete g.decisions[v.id];
    else g.decisions[v.id] = { state: v.table === 'open' ? 'open' : 'answered', tasks: [], criteria: [], file: null, sha256: null, seq: ev.seq };
  }
}

/**
 * The stage an imported `slots.set` holds for (DD-233): its value's `stage`, else that of the status
 * page it was read from (`progress/projects/<project>-<stage>.md`, the importer's `page`), else null
 * (a value whose stage cannot be told changes nothing).
 */
function importedStage(spec: LedgerSpec, v: Record<string, unknown>): string | null {
  if (typeof v.stage === 'string' && new RegExp(spec.shapes.stage).test(v.stage)) return v.stage;
  const m = typeof v.page === 'string' ? /^progress\/projects\/[a-z]+-([0-9]+\.[0-9]+)(?:-[a-z][0-9]{2})?\.md$/.exec(v.page) : null;
  return m ? m[1] : null;
}

function setSlots(g: Group, project: string, stage: string, s: Slots): void {
  (Object.hasOwn(g.slots, project) ? g.slots[project] : (g.slots[project] = dict<Slots>()))[stage] = s;
}

/**
 * The N a stage of a project holds (DD-233): the `slots.set` of that stage, none for another stage's
 * (each stage keeps its own; review 1, M-2). Without a stage (a caller that reads none), the last one
 * written.
 */
export function slotsOf(g: Group, project: string, stage?: string): Slots | undefined {
  const by = Object.hasOwn(g.slots, project) ? g.slots[project] : undefined;
  if (!by) return undefined;
  if (stage !== undefined) return Object.hasOwn(by, stage) ? by[stage] : undefined;
  let last: Slots | undefined;
  for (const s of Object.values(by)) if (!last || s.seq > last.seq) last = s;
  return last;
}

/** Apply one stored event (its seq must be the next). */
export function applyEvent(spec: LedgerSpec, p: Projection, ev: LedgerEvent): void {
  const g = p.groups[groupOfEvent(spec, ev, p.groups.main)];
  const pl = ev.payload;
  g.subjects[ev.subject] = ev.seq;
  p.seq = ev.seq;
  const isTask = new RegExp(spec.shapes.task).test(ev.subject);
  const t = isTask ? task(spec, g, ev.subject) : undefined;
  switch (ev.type) {
    case 'batch.open':
      t!.batch = pl.batch as number;
      t!.phase = 'opened';
      t!.round = null;
      break;
    case 'batch.phase':
      t!.batch = pl.batch as number;
      t!.phase = pl.phase as string;
      if (typeof pl.round === 'number') t!.round = pl.round;
      break;
    case 'task.stop': t!.stopped = true; break;
    case 'task.resume': t!.stopped = false; break;
    case 'task.pause': t!.paused = true; break;
    case 'task.unpause': t!.paused = false; break;
    case 'wait.set':
      t!.wait = { reason: pl.reason as string, criteria: strList(pl.criteria), on: strOrNull(pl.on), until: strOrNull(pl.until) };
      break;
    case 'wait.clear': t!.wait = null; break;
    case 'slot.assign': t!.slot = 'assign'; break;
    case 'slot.release': t!.slot = 'release'; break;
    case 'slots.set':
      setSlots(g, ev.subject, pl.stage as string, { slots: pl.slots as number, decision: pl.decision as string, date: pl.date as string, seq: ev.seq });
      break;
    case 'decision.open':
      g.decisions[ev.subject] = { state: 'open', tasks: strList(pl.tasks), criteria: strList(pl.criteria), file: null, sha256: null, seq: ev.seq };
      break;
    case 'decision.answer': {
      const d = own(g.decisions, ev.subject) ?? { state: 'open', tasks: [], criteria: [], file: null, sha256: null, seq: ev.seq };
      g.decisions[ev.subject] = { ...d, state: 'answered', file: strOrNull(pl.file), sha256: strOrNull(pl.sha256), seq: ev.seq };
      break;
    }
    case 'id.lease':
    case 'id.return':
    case 'id.void': {
      const l = lease(g, ev.subject);
      const state = ev.type === 'id.lease' ? 'leased' : ev.type === 'id.return' ? 'returned' : 'void';
      l.segments = paint(l.segments, pl.from as number, pl.to as number, state, ev.seq);
      break;
    }
    case 'notice.send':
      g.notices[String(ev.seq)] = { kind: pl.kind as string, about: pl.about as string, to: sortedUnique(strList(pl.to)), acked: [], project: ev.project, seq: ev.seq };
      break;
    case 'notice.ack': {
      // A notice is one by its seq; an acknowledgement is recorded in its own group: on the notice when
      // the group holds it, else (a shadow trial acknowledging a notice in main) in the group's acks,
      // which a cutover drops. Main's `acked` comes from main's acknowledgements only: the shadow is for
      // comparison (三种模式).
      const key = String(pl.notice);
      const n = own(g.notices, key);
      if (n) n.acked = sortedUnique([...n.acked, pl.from as string]);
      else if (g !== p.groups.main && Object.hasOwn(p.groups.main.notices, key)) g.acks[key] = sortedUnique([...(own(g.acks, key) ?? []), pl.from as string]);
      break;
    }
    case 'cutover':
      g.cutovers[ev.subject] = { state: 'cutover', stage: pl.stage as string, commit: pl.commit as string, deadline: strOrNull(pl.deadline), seq: ev.seq };
      dropShadow(spec, p, ev.subject);
      break;
    case 'rollback': {
      g.cutovers[ev.subject] = { state: 'rollback', stage: pl.stage as string, commit: pl.commit as string, deadline: null, seq: ev.seq };
      for (const prefix of Object.keys(spec.prefixes).sort(byCodePoint)) {
        if (spec.prefixes[prefix] !== ev.subject || !Object.hasOwn(g.leases, prefix)) continue;
        const l = g.leases[prefix];
        l.floor = floorAfterRollback(l);
      }
      break;
    }
    case 'genesis': {
      const v = isObj(pl.value) ? pl.value : {};
      if (pl.fact === 'id.floor' && typeof v.prefix === 'string' && typeof v.max === 'number') {
        const l = lease(g, v.prefix);
        l.floor = Math.max(l.floor, v.max);
      } else {
        genesisFact(spec, g, ev, pl.fact, v);
      }
      break;
    }
    case 'claim.propose':
    case 'claim.confirm':
    case 'claim.reject': {
      if (!t) break;
      const v = isObj(pl.values) ? pl.values : {};
      const crit = strList(v.criteria_checked);
      const verb = ev.type.slice('claim.'.length);
      if (pl.claim === 'start') {
        if (verb === 'propose' && t.start !== 'effective') t.start = 'pending';
        if (verb === 'confirm') t.start = 'effective';
        if (verb === 'reject' && t.start === 'pending') t.start = 'none';
      } else if (pl.claim === 'checked') {
        mark(t, verb, crit);
        // Other tasks' criteria (`criteria_others`, criterion references): marked on the task each names.
        for (const ref of strList(v.criteria_others)) {
          const hash = ref.lastIndexOf('#');
          if (hash !== -1 && new RegExp(spec.shapes.task).test(ref.slice(0, hash))) mark(task(spec, g, ref.slice(0, hash)), verb, [ref.slice(hash + 1)]);
        }
      } else if (pl.claim === 'progress' && verb === 'confirm' && isObj(v.criteria_progress)) {
        // A criterion key counts for the subject; a criterion reference for the task it names.
        for (const [k, x] of Object.entries(v.criteria_progress)) {
          if (typeof x !== 'string') continue;
          const hash = k.lastIndexOf('#');
          if (hash === -1) t.progress[k] = x;
          else if (new RegExp(spec.shapes.task).test(k.slice(0, hash))) task(spec, g, k.slice(0, hash)).progress[k.slice(hash + 1)] = x;
        }
      } else if (pl.claim === 'close' && verb === 'confirm') {
        t.closed = true;
        if (typeof v.result === 'string') t.result = v.result;
      } else if (pl.claim === 'merged' && verb === 'confirm' && Array.isArray(v.criteria_reopened)) {
        // Criteria a merged plan change reopens (`criteria_reopened`, koine/0.3/A05/T01 D1): the
        // reconciler confirms the record for each task it names, and those criteria go back to
        // unchecked until a later record checks them again. Entries naming another task are not read.
        for (const r of v.criteria_reopened) {
          if (isObj(r) && r.task === ev.subject) t.checked = without(t.checked, strList(r.criteria));
        }
      }
      break;
    }
    default:
      break;
  }
  if (t) {
    t.work = workOf(spec, t);
    t.seq = ev.seq;
  }
}

/**
 * A deep copy that goes on alone (DD-217: the agent's working state is the stored events' projection
 * with the queued events applied to a copy). The maps keep no prototype, as the projection's own do,
 * so applying events to the copy gives what a replay gives, key for key.
 */
export function cloneProjection(p: Projection): Projection {
  const copyDict = <T>(m: Record<string, T>, each: (v: T) => T): Record<string, T> => {
    const out = dict<T>();
    for (const k of Object.keys(m)) out[k] = each(m[k]);
    return out;
  };
  const plain = <T>(v: T): T => structuredClone(v);
  const group = (g: Group): Group => ({
    subjects: copyDict(g.subjects, v => v),
    tasks: copyDict(g.tasks, t => ({ ...plain(t), progress: copyDict(t.progress, v => v) })),
    decisions: copyDict(g.decisions, plain), leases: copyDict(g.leases, plain), notices: copyDict(g.notices, plain),
    slots: copyDict(g.slots, m => copyDict(m, plain)), cutovers: copyDict(g.cutovers, plain), acks: copyDict(g.acks, plain),
  });
  return { seq: p.seq, groups: { main: group(p.groups.main), shadow: group(p.groups.shadow) } };
}

/** The projection of events in seq order. */
export function replay(spec: LedgerSpec, events: readonly LedgerEvent[]): Projection {
  const p = emptyProjection();
  for (const ev of events) applyEvent(spec, p, ev);
  return p;
}
