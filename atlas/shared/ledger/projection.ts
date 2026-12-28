// The projection of the ledger's events (ADR-0076 decision 4: tasks, batches, the criteria's three
// states, decisions, numbers, notices and findings): a pure function of the events in seq order. The Python server keeps the same projection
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
//   acknowledgements the group holds of notices in the other group (the shadow group's of main's);
// - the owner's signed commands by number (koine/0.4/A02/T00), once there is one: what became of each. A withdrawal may come
//   first, and is then all there is of the command it takes back; the first batch.open that names an advance uses it up;
// - findings (发现, ADR-0082 decisions 1–5 and 9; koine/0.3/A03/T01 no 32): by number, T61's values but
//   `id` (stage, date, severity, state, origin, text, suggestion, assignees, to_project, to_id,
//   from_id, pending, seq), `registered` and `notes`. The six finding kinds act as the table of 发现
//   says: `finding.open` registers one OPEN (with `from`, it receives the finding transferred to its
//   project: the source in the same group records the new number in `to_id`, and is TRANSFERRED once
//   every project it went to received it); `finding.grade` and `finding.assign` set the severity and the assignees;
//   `finding.transfer` sets `to_project` and `to_id` (`-` where not received; a number given, or one
//   received before, stays), TRANSFERRED when none is `-` (a correction with no project withdraws
//   it); `finding.reopen` makes a DEFERRED one OPEN with new assignees; `finding.note` appends
//   “；补记（<日期>，<依据>）：<文字>” to the suggestion, the date the `at`'s day in America/Los_Angeles
//   (laDay). A corrected `finding.open` (`corrects`) rewrites what the registration wrote and keeps
//   the state, the assignees, the transfer, the pending dispositions and the notes (`notes`, what the
//   notes appended to the suggestion, appended again to the corrected one); it becomes the registration
//   in force (`registered`, the seq the next correction names, as the imported row's seq is), and in
//   the shadow group it corrects a copy of a finding only main holds (review 1, M-1). A claim
//   `finding` on a finding (宣称与证据键) is pending (`pending`: `<key> <record>`) until confirmed or rejected; a
//   confirmed `resolves` makes an OPEN or DEFERRED finding RESOLVED, `absorbs` and `defers` make an
//   OPEN one ABSORBED and DEFERRED, and `rejects` takes the record's task (the claim's `task`) out of
//   the assignees (开工时拒绝 is no state, ADR-0082 decision 1). A finding event of the shadow group
//   on a finding only main holds acts on a copy of main's.
// The importer's genesis facts named after a kind (`slots.set`, `wait.set`, `task.stop`,
// `task.pause`) act as that kind, `decision.row` as a decision asked or answered, and `finding.row`
// as the finding as imported (shared/ledger/genesis.ts; koine/0.3/A05/T02): its values, the text and
// the suggestion from the row's 发现 and 建议归属 cells (the grade prefix taken off the text); an
// `id.floor` raises the prefix's floor.
//
// Maps keyed by what events carry have no prototype, and lists are sorted by code point, as Python
// sorts them, so no key or order differs between the two sides.

import { DISPOSITIONS } from './kinds.ts';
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
export interface Decision {
  state: 'open' | 'answered'; tasks: string[]; criteria: string[]; file: string | null; sha256: string | null; seq: number;
  /** The number of the answer, where it was signed on the site; it has no file. */
  signed?: string;
}
/** A command the owner signed. */
export interface OwnerCommand {
  /** `advance`, `answer` or `withdraw`; null while only its withdrawal is in the ledger. */
  kind: string | null;
  project: string;
  /** The SHA-256 of its text. */
  digest: string;
  state: 'stands' | 'used' | 'withdrawn' | 'voided';
  /** The seq of the event that gave it another state than `stands`. */
  by: number | null;
  /** The seq of its own event. */
  seq: number | null;
}
export interface Notice { kind: string; about: string; to: string[]; acked: string[]; project: string; seq: number }
/** N of one stage of a project (`Group.slots[project][stage]`, DD-233). */
export interface Slots { slots: number; decision: string; date: string; seq: number }
export interface Cutover { state: 'cutover' | 'rollback'; stage: string; commit: string; deadline: string | null; seq: number }
/** A finding (T61's columns but `id`; `pending`: the dispositions claimed and not yet confirmed, `<key> <record>`). */
export interface Finding {
  stage: string;
  date: string;
  severity: string;
  state: string;
  origin: string;
  text: string;
  suggestion: string;
  assignees: string[];
  to_project: string[];
  to_id: string[];
  from_id: string | null;
  pending: string[];
  seq: number;
  /** The seq of the registration in force: the `finding.open`, its last correction or the imported `finding.row` (the seq a correction names). */
  registered: number;
  /** What the `finding.note`s appended to the suggestion since the registration (a correction keeps them). */
  notes: string;
}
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
  /** Findings by number (koine/0.3/A03/T01 no 32). */
  findings: Record<string, Finding>;
  /**
   * The owner's signed commands by number. Absent before the first: a projection of the events before it, and one that an
   * older agent, server or snapshot gives, has the text it always had.
   */
  commands?: Record<string, OwnerCommand>;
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

const emptyGroup = (): Group => ({ subjects: dict(), tasks: dict(), decisions: dict(), leases: dict(), notices: dict(), slots: dict(), cutovers: dict(), acks: dict(), findings: dict() });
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

/** The seq of the last event of the subject of `ev` in the group it acts on, 0 without one: what its `expect` is signed as. */
export function lastSeq(spec: LedgerSpec, p: Projection, ev: Parameters<typeof groupOfEvent>[1] & { subject: string }): number {
  return own(p.groups[groupOfEvent(spec, ev, p.groups.main)].subjects, ev.subject) ?? 0;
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
  for (const key of ['subjects', 'tasks', 'decisions', 'leases', 'slots', 'findings'] as const) {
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
  for (const [k, c] of Object.entries(s.commands ?? {})) if (c.project === project) delete s.commands![k];
}

/** A signed command, an answer too, or that one is void: what became of it and of the one it takes back. */
function ownerCommand(g: Group, ev: LedgerEvent): void {
  const commands = (g.commands ??= dict());
  const c = ev.payload.command;
  if (!isObj(c)) {
    const was = own(commands, ev.subject);
    if (was) commands[ev.subject] = { ...was, state: 'voided', by: ev.seq };
    return;
  }
  const number = strOr(ev.id), was = own(commands, number);
  commands[number] = { kind: strOr(c.kind), project: ev.project, digest: strOr(ev.payload.digest), state: was?.state ?? 'stands', by: was?.by ?? null, seq: ev.seq };
  const target = c.kind === 'withdraw' && isObj(c.target) ? c.target.command : undefined;
  if (typeof target !== 'string') return;
  commands[target] = { ...(own(commands, target) ?? { kind: null, project: ev.project, digest: strOr(c.object), seq: null }), state: 'withdrawn', by: ev.seq };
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
 * and `decision.row` holds the decision as asked (`table: open`) or answered, with its answer file's
 * `file` and `sha256` when the import found them (T57's `answer_file` and `sha256`; koine/0.3/A05/T03
 * D1); `removed: true` undoes it. The other facts (rows the renderer reads) and malformed values change
 * nothing.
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
    else g.decisions[v.id] = { state: v.table === 'open' ? 'open' : 'answered', tasks: [], criteria: [], file: strOrNull(v.file), sha256: strOrNull(v.sha256), seq: ev.seq };
  } else if (fact === 'finding.row' && typeof v.id === 'string' && new RegExp(spec.shapes.finding).test(v.id)) {
    if (gone) {
      delete g.findings[v.id];
      return;
    }
    // The row as imported; the pending dispositions stay (the mirror imports a row again, the claims go on).
    g.findings[v.id] = {
      stage: strOr(v.stage), date: strOr(v.date), severity: strOr(v.severity), state: strOr(v.state), origin: strOr(v.origin),
      text: cellAt(v.cells, 4).replace(GRADE_PREFIX, ''), suggestion: cellAt(v.cells, 5), assignees: strList(v.assignees),
      to_project: strList(v.to_project), to_id: strList(v.to_id), from_id: strOrNull(v.from_id), pending: own(g.findings, v.id)?.pending ?? [], seq: ev.seq,
      registered: ev.seq, notes: '',
    };
  }
}

/** The grade a 发现 cell starts with (T14: （高） or （中）; （低） in a record's line). */
const GRADE_PREFIX = /^（[高中低]）/;
const strOr = (v: unknown): string => (typeof v === 'string' ? v : '');
const cellAt = (cells: unknown, i: number): string => (Array.isArray(cells) && typeof cells[i] === 'string' ? cells[i] : '');

/** The n-th Sunday of a month (UTC calendar); the import's reading of Pacific times takes it too (ledger/import/answers.ts). */
export function nthSunday(y: number, month: number, n: number): number {
  const first = new Date(Date.UTC(y, month - 1, 1)).getUTCDay();
  return 1 + ((7 - first) % 7) + 7 * (n - 1);
}

/**
 * The day in America/Los_Angeles of a UTC time `YYYY-MM-DDTHH:MM:SSZ` (finding.note's date, the
 * records' time zone), by the United States' rule since 2007 (daylight time from the second Sunday of
 * March, 10:00 UTC, to the first Sunday of November, 09:00 UTC), so the server, without a time zone
 * database, reads the same day; '' for another value (not a real time, or a year before 2007).
 */
export function laDay(at: unknown): string {
  const m = typeof at === 'string' ? /^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})Z$/.exec(at) : null;
  if (!m) return '';
  const [y, mo, d, h, mi, se] = m.slice(1).map(Number);
  if (y < 2007) return '';
  const t = Date.UTC(y, mo - 1, d, h, mi, se);
  const back = new Date(t);
  if (back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d || back.getUTCHours() !== h || back.getUTCMinutes() !== mi || back.getUTCSeconds() !== se) return '';
  const summer = t >= Date.UTC(y, 2, nthSunday(y, 3, 2), 10) && t < Date.UTC(y, 10, nthSunday(y, 11, 1), 9);
  return new Date(t - (summer ? 7 : 8) * 3_600_000).toISOString().slice(0, 10);
}

/** A copy of a finding, to go on alone. */
const copyFinding = (f: Finding): Finding => ({ ...f, assignees: [...f.assignees], to_project: [...f.to_project], to_id: [...f.to_id], pending: [...f.pending] });

/**
 * The finding `id` of `g`; on the shadow group, one only main holds is copied in first (the shadow
 * trial of an imported finding acts on its own copy).
 */
function findingIn(p: Projection, g: Group, id: string): Finding | undefined {
  const f = own(g.findings, id);
  if (f || g === p.groups.main) return f;
  const m = own(p.groups.main.findings, id);
  return m ? (g.findings[id] = copyFinding(m)) : undefined;
}

/** A finding event (发现): see the head of this file. `g` the group it acts on. */
function findingEvent(spec: LedgerSpec, p: Projection, g: Group, ev: LedgerEvent): void {
  const pl = ev.payload;
  const S = spec.finding;
  // A registration acts on this group's own; a correction, as every other kind, on a copy of main's in the shadow group (review 1, M-1).
  const correcting = ev.type === 'finding.open' && Number.isSafeInteger(ev.corrects);
  const f = ev.type === 'finding.open' && !correcting ? own(g.findings, ev.subject) : findingIn(p, g, ev.subject);
  if (ev.type === 'finding.open') {
    if (f && correcting) {
      // A correction rewrites what the registration wrote; what later events made stays.
      Object.assign(f, {
        stage: strOr(pl.stage), date: strOr(pl.date), severity: strOr(pl.severity), origin: strOr(pl.origin),
        text: strOr(pl.text), suggestion: `${strOr(pl.suggestion)}${f.notes}`, from_id: strOrNull(pl.from), seq: ev.seq, registered: ev.seq,
      });
      return;
    }
    g.findings[ev.subject] = {
      stage: strOr(pl.stage), date: strOr(pl.date), severity: strOr(pl.severity), state: S.open, origin: strOr(pl.origin),
      text: strOr(pl.text), suggestion: strOr(pl.suggestion), assignees: strList(pl.assignees), to_project: [], to_id: [],
      from_id: strOrNull(pl.from), pending: f?.pending ?? [], seq: ev.seq, registered: ev.seq, notes: '',
    };
    // Receiving (ADR-0082 decision 5): the source, in this group, records the new number.
    const src = typeof pl.from === 'string' ? own(g.findings, pl.from) : undefined;
    const i = src ? src.to_project.indexOf(ev.project) : -1;
    if (src && i !== -1 && (src.to_id[i] ?? '-') === '-') {
      while (src.to_id.length < src.to_project.length) src.to_id.push('-');
      src.to_id[i] = ev.subject;
      if (src.to_id.every(x => x !== '-')) src.state = S.transferred;
      src.seq = ev.seq;
    }
    return;
  }
  if (!f) return;
  switch (ev.type) {
    case 'finding.grade': f.severity = strOr(pl.severity); break;
    case 'finding.assign': f.assignees = strList(pl.assignees); break;
    case 'finding.transfer': {
      const to = typeof pl.to === 'string' ? [pl.to] : strList(pl.to);
      const ids: unknown[] = typeof pl.to_id === 'string' ? [pl.to_id] : Array.isArray(pl.to_id) ? pl.to_id : [];
      const before = new Map(f.to_project.map((x, i) => [x, f.to_id[i] ?? '-']));
      f.to_project = to;
      f.to_id = to.map((x, i) => (typeof ids[i] === 'string' && ids[i] !== '-' ? (ids[i] as string) : before.get(x) ?? '-'));
      if (to.length > 0 && f.to_id.every(x => x !== '-')) f.state = S.transferred;
      break;
    }
    case 'finding.reopen':
      f.state = S.open;
      f.assignees = strList(pl.assignees);
      break;
    case 'finding.note': {
      const note = `；补记（${laDay(ev.at)}，${strOr(pl.basis)}）：${strOr(pl.text)}`;
      f.suggestion += note;
      f.notes += note;
      break;
    }
    default:
      break;
  }
  f.seq = ev.seq;
}

/** A claim `finding` on a finding (宣称与证据键): pending until confirmed or rejected; a confirmation disposes. */
function disposition(spec: LedgerSpec, p: Projection, g: Group, ev: LedgerEvent, verb: string): void {
  const f = findingIn(p, g, ev.subject);
  if (!f) return;
  const v = isObj(ev.payload.values) ? ev.payload.values : {};
  const keys = DISPOSITIONS.filter(k => strList(v[k]).includes(ev.subject));
  const items = keys.map(k => `${k} ${strOr(ev.payload.record)}`);
  const S = spec.finding;
  if (verb === 'propose') f.pending = sortedUnique([...f.pending, ...items]);
  else f.pending = without(f.pending, items);
  if (verb === 'confirm') {
    for (const k of keys) {
      if (k === 'resolves' && (f.state === S.open || f.state === S.deferred)) f.state = S.resolved;
      else if (k === 'absorbs' && f.state === S.open) f.state = S.absorbed;
      else if (k === 'defers' && f.state === S.open) f.state = S.deferred;
      else if (k === 'rejects' && typeof v.task === 'string') f.assignees = f.assignees.filter(a => a !== v.task);
    }
  }
  f.seq = ev.seq;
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
      if (g.commands && typeof pl.command === 'string' && Object.hasOwn(g.commands, pl.command)) g.commands[pl.command] = { ...g.commands[pl.command], state: 'used', by: ev.seq };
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
      const signed = isObj(pl.command) ? { signed: strOr(pl.number) } : {};
      g.decisions[ev.subject] = { state: 'answered', tasks: d.tasks, criteria: d.criteria, file: strOrNull(pl.file), sha256: strOrNull(pl.sha256), seq: ev.seq, ...signed };
      if (signed.signed !== undefined) ownerCommand(g, ev);
      break;
    }
    case 'owner.command': ownerCommand(g, ev); break;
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
      if (!t) {
        if (pl.claim === 'finding') disposition(spec, p, g, ev, ev.type.slice('claim.'.length));
        break;
      }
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
      if (new RegExp(spec.findingKind).test(ev.type)) findingEvent(spec, p, g, ev);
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
    findings: copyDict(g.findings, plain), ...(g.commands ? { commands: copyDict(g.commands, plain) } : {}),
  });
  return { seq: p.seq, groups: { main: group(p.groups.main), shadow: group(p.groups.shadow) } };
}

/** The projection of events in seq order. */
export function replay(spec: LedgerSpec, events: readonly LedgerEvent[]): Projection {
  const p = emptyProjection();
  for (const ev of events) applyEvent(spec, p, ev);
  return p;
}
