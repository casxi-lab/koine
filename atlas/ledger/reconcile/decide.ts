// What the reconciler writes for one first-parent commit of main (koine/0.3/A05/T01 D1 and D2; koine's
// docs/governance/metadata.md, 宣称与证据键): a pure function of the ledger's events before it, the
// records the commit added or changed, and the plan at that commit, so the hourly self-check and the
// periodic review compute the same events again (the start record, D1: 重放与自检).
//
// For each record, in path order:
// - its claims (records.ts) are matched with the ledger's pending claims of the same subject, claim
//   and record: the same values are confirmed (`claim.confirm`, the merge commit and the record as
//   evidence); other values reject the pending claim and confirm the record's; a claim the ledger
//   does not hold is confirmed all the same (以记录为准). A pending claim of the record that the
//   record does not carry is rejected.
// - after a project's cutover (its row reads 台账), the start's and a finding's disposition are
//   judged again by the guards of atlas/shared (ADR-0080 decision 2, ADR-0082 decision 6); one that
//   fails is rejected, and a record without a pending claim is rejected all the same (设计定). Before
//   the cutover they are not judged (no 34).
// - a close is confirmed when every criterion of the task is effective with it; else it is held and
//   judged again after each later commit.
// - a count (`criteria_progress`) takes its denominator from the latest record that froze one.
// - a plan change's `criteria_reopened` is confirmed for each task it names (`claim: merged`), its
//   `tasks` that the plan cancels have their pending claims rejected.
// - `record.merged` for the record.
// A question the plan view or the findings view cannot answer (`plan-unknown`) holds the whole commit:
// nothing is written and the reconciler stays before it (it does not guess).
// Only the import's range is reconciled: projects with a row in the effectivity table, tasks of their
// current stage.

import { dispositionGuard, startGuard, type FindingView, type GuardRefusal, type LedgerState, type PlanView } from '../../shared/ledger/guards.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { groupOf, ownerOf, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { modeFor } from '../agent/effectivity.ts';
import { splitRef, type RecordReading } from './records.ts';

/** The plan at a commit, as the reconciler reads it (koine/0.3/A03/T01 wires the real one); undefined: not known. */
export interface ReconcilePlan extends PlanView {
  /** The task's criteria keys (D1–Dn of its task row). */
  criteria(task: string): readonly string[] | undefined;
  /** The task is cancelled (取消的任务). */
  cancelled(task: string): boolean | undefined;
}

/** A close held until every criterion of its task is effective. */
export interface Held {
  commit: string;
  record: string;
  subject: string;
  values: Record<string, unknown>;
}

/** What carries from one commit to the next. */
export interface Carry {
  held: Held[];
  /** task → criterion key → the latest frozen denominator. */
  denominators: Record<string, Record<string, number>>;
  /** Decision → where it is recorded (a record's `resolves`, an ADR's `concludes`; DD-222). */
  recorded: Record<string, string>;
}

export const emptyCarry = (): Carry => ({ held: [], denominators: {}, recorded: {} });

/** An event the reconciler asks the agent to sign and post. */
export interface ReconcileDraft {
  id: string;
  type: 'claim.confirm' | 'claim.reject' | 'record.merged';
  project: string;
  subject: string;
  payload: Record<string, unknown>;
}

export interface MergeInput {
  commit: string;
  /** The records the commit added or changed (records.ts), each with whether its body names a decision as a basis. */
  readings: (RecordReading & { basis: boolean })[];
  /** The ADRs it added or changed, with the decisions each concludes. */
  adrs: { path: string; concludes: string[] }[];
  plan: ReconcilePlan;
}

export interface DecideContext {
  spec: LedgerSpec;
  /** The ledger's stored events before the commit's events. */
  events: readonly LedgerEvent[];
  state: Projection;
  /** The project's row in the effectivity table (undefined: not imported). */
  effectivity(project: string): LedgerState | undefined;
  /** The project's current stage (the same table). */
  stage(project: string): string | undefined;
  findings: FindingView;
}

export type Decision =
  | { kind: 'write'; drafts: ReconcileDraft[]; carry: Carry }
  | { kind: 'hold'; code: string; reason: string };

/** A claim the ledger holds as pending: its last proposal, not yet confirmed or rejected. */
export interface Pending {
  seq: number;
  group: 'main' | 'shadow';
  subject: string;
  claim: string;
  record: string;
  values: Record<string, unknown>;
  at: string;
  project: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const pkey = (group: string, subject: string, claim: string, record: string) => `${group}\u0000${subject}\u0000${claim}\u0000${record}`;

/** The pending claims of the events, by group, subject, claim and record. */
export function pendingClaims(events: readonly LedgerEvent[]): Map<string, Pending> {
  const out = new Map<string, Pending>();
  for (const ev of events) {
    if (!ev.type.startsWith('claim.') || !isObj(ev.payload)) continue;
    const pl = ev.payload;
    if (typeof pl.claim !== 'string' || typeof pl.record !== 'string') continue;
    const group = groupOf(ev.mode);
    const k = pkey(group, ev.subject, pl.claim, pl.record);
    if (ev.type === 'claim.propose') {
      out.set(k, { seq: ev.seq, group, subject: ev.subject, claim: pl.claim, record: pl.record, values: isObj(pl.values) ? pl.values : {}, at: String(ev.at ?? ''), project: ev.project });
    } else {
      out.delete(k);
    }
  }
  return out;
}

/** Whether a subject is in the import's range: its project has a row, and a task is of the project's current stage. */
export function inRange(ctx: Pick<DecideContext, 'spec' | 'effectivity' | 'stage'>, subject: string): boolean {
  const project = ownerOf(ctx.spec, subject);
  if (project === undefined || ctx.effectivity(project) === undefined) return false;
  if (new RegExp(ctx.spec.shapes.task).test(subject)) return subject.split('/')[1] === ctx.stage(project);
  return true;
}

/** A count's value with the latest frozen denominator: `a/b` becomes `a/n`. */
function withDenominators(spec: LedgerSpec, task: string, progress: Record<string, unknown>, dens: Carry['denominators']): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(progress)) {
    const r = splitRef(spec, k);
    const n = dens[r?.task ?? task]?.[r?.crit ?? k];
    const m = typeof v === 'string' ? /^([0-9]+)\/([0-9]+)$/.exec(v) : null;
    out[k] = m && n !== undefined ? `${m[1]}/${n}` : v;
  }
  return out;
}

const copyCarry = (c: Carry): Carry => ({
  held: c.held.map(h => ({ ...h })),
  denominators: Object.fromEntries(Object.entries(c.denominators).map(([t, d]) => [t, { ...d }])),
  recorded: { ...c.recorded },
});

/** What the reconciler writes for one commit, or why it holds. */
export function decideMerge(ctx: DecideContext, input: MergeInput, carryIn: Carry): Decision {
  const { spec } = ctx;
  const carry = copyCarry(carryIn);
  const pending = pendingClaims(ctx.events);
  const drafts: Omit<ReconcileDraft, 'id'>[] = [];
  const short = input.commit.slice(0, 12);
  const modeOf = (project: string) => modeFor(ctx.effectivity(project), 'reconciler');
  const groupOfProject = (project: string): 'main' | 'shadow' => groupOf(modeOf(project) ?? 'shadow');
  // The criteria each task holds effective, as the commit's events go on.
  const checkedNow = new Map<string, Set<string>>();
  const checked = (task: string): Set<string> => {
    let s = checkedNow.get(task);
    if (!s) {
      const g = ctx.state.groups[groupOfProject(ownerOf(spec, task) ?? '')];
      s = new Set(Object.hasOwn(g.tasks, task) ? g.tasks[task].checked : []);
      checkedNow.set(task, s);
    }
    return s;
  };
  const confirm = (project: string, subject: string, claim: string, record: string, values: Record<string, unknown>, commit = input.commit) =>
    drafts.push({ type: 'claim.confirm', project, subject, payload: { claim, record, values, commit } });
  const reject = (project: string, subject: string, claim: string, record: string, values: Record<string, unknown>, reason: string) =>
    drafts.push({ type: 'claim.reject', project, subject, payload: { claim, record, values, reason } });
  const applyChecked = (task: string, values: Record<string, unknown>) => {
    for (const c of strList(values.criteria_checked)) checked(task).add(c);
    for (const ref of strList(values.criteria_others)) {
      const r = splitRef(spec, ref);
      if (r) checked(r.task).add(r.crit);
    }
  };
  const closeReady = (task: string, plan: ReconcilePlan): boolean | undefined => {
    const crit = plan.criteria(task);
    if (crit === undefined) return undefined;
    const have = checked(task);
    return crit.every(c => have.has(c));
  };
  const hold = (r: GuardRefusal | { code: string; reason: string }): Decision => ({ kind: 'hold', code: r.code, reason: `${input.commit.slice(0, 8)}: ${r.reason}` });

  for (const r of [...input.readings].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))) {
    if (ctx.effectivity(r.dir) === undefined) continue; // a project not imported: nothing of its records
    // Denominators the record freezes count from this record on (its own counts too).
    for (const [t, d] of Object.entries(r.denominators)) carry.denominators[t] = { ...(carry.denominators[t] ?? {}), ...d };
    const consumed = new Set<string>();
    for (const c of r.claims) {
      if (!inRange(ctx, c.subject)) continue;
      const project = ownerOf(spec, c.subject)!;
      const group = groupOfProject(project);
      const k = pkey(group, c.subject, c.claim, r.path);
      const p = pending.get(k);
      if (p) consumed.add(k);
      const values = c.claim === 'progress' && isObj(c.values.criteria_progress)
        ? { criteria_progress: withDenominators(spec, c.subject, c.values.criteria_progress, carry.denominators) }
        : c.values;
      // The guards, after the cutover only.
      let why: GuardRefusal | null = null;
      if (ctx.effectivity(project) === '台账') {
        if (c.claim === 'start') why = startGuard(input.plan, c.subject);
        if (c.claim === 'finding') why = dispositionGuard(spec, ctx.findings, { kind: r.kind, task: r.task, dir: r.dir, findings: r.findings, basis: r.basis, finding: c.subject });
        if (why?.code === 'plan-unknown') return hold(why);
      }
      if (why) {
        reject(project, c.subject, c.claim, r.path, p ? p.values : values, `${why.code}: ${why.reason}`);
        continue;
      }
      if (c.claim === 'close') {
        if (p && jcs(p.values) !== jcs(values)) reject(project, c.subject, c.claim, r.path, p.values, 'the merged record carries other values');
        const ready = closeReady(c.subject, input.plan);
        if (ready === undefined) return hold({ code: 'plan-unknown', reason: `the criteria of ${c.subject} are not known (the plan view is not wired)` });
        if (ready) confirm(project, c.subject, c.claim, r.path, values);
        else carry.held.push({ commit: input.commit, record: r.path, subject: c.subject, values });
        continue;
      }
      if (p && jcs(p.values) !== jcs(values)) reject(project, c.subject, c.claim, r.path, p.values, 'the merged record carries other values');
      confirm(project, c.subject, c.claim, r.path, values);
      if (c.claim === 'checked') applyChecked(c.subject, values);
    }
    // Pending claims of this record that it does not carry.
    for (const [k, p] of pending) {
      if (p.record !== r.path || consumed.has(k) || !inRange(ctx, p.subject)) continue;
      if (p.group !== groupOfProject(p.project)) continue;
      reject(p.project, p.subject, p.claim, r.path, p.values, 'the merged record does not carry it');
      consumed.add(k);
    }
    // A plan change: reopened criteria, and the pending claims of tasks the plan cancels.
    for (const e of r.reopen) {
      if (!inRange(ctx, e.task)) continue;
      confirm(ownerOf(spec, e.task)!, e.task, 'merged', r.path, { criteria_reopened: [e.entry] });
      for (const crit of strList(e.entry.criteria)) checked(e.task).delete(crit);
    }
    for (const t of r.tasks) {
      if (!inRange(ctx, t)) continue;
      const cancelled = input.plan.cancelled(t);
      if (cancelled === undefined) return hold({ code: 'plan-unknown', reason: `whether ${t} is cancelled is not known (the plan view is not wired)` });
      if (!cancelled) continue;
      for (const [k, p] of pending) {
        if (p.subject !== t || consumed.has(k)) continue;
        reject(p.project, p.subject, p.claim, p.record, p.values, `${t} is cancelled by ${r.path}`);
        consumed.add(k);
      }
      carry.held = carry.held.filter(h => h.subject !== t);
    }
    for (const d of r.decisions) carry.recorded[d] = r.path;
    drafts.push({ type: 'record.merged', project: r.dir, subject: r.path, payload: { commit: input.commit } });
  }
  for (const a of [...input.adrs].sort((x, y) => (x.path < y.path ? -1 : 1))) for (const d of a.concludes) carry.recorded[d] = a.path;

  // Closes held from earlier commits: confirmed once every criterion is effective.
  const stillHeld: Held[] = [];
  for (const h of carryIn.held) {
    if (!inRange(ctx, h.subject) || !carry.held.some(x => x.record === h.record && x.subject === h.subject)) continue;
    const ready = closeReady(h.subject, input.plan);
    if (ready === undefined) return hold({ code: 'plan-unknown', reason: `the criteria of ${h.subject} are not known (the plan view is not wired)` });
    if (ready) confirm(ownerOf(spec, h.subject)!, h.subject, 'close', h.record, h.values, h.commit);
    else stillHeld.push(h);
  }
  carry.held = [...stillHeld, ...carry.held.filter(x => !carryIn.held.some(h => h.record === x.record && h.subject === x.subject))];

  return { kind: 'write', drafts: drafts.map((d, i) => ({ ...d, id: `rc-${short}-${String(i + 1).padStart(3, '0')}` })), carry };
}
