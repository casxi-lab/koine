// What the reconciler writes for one first-parent commit of main (koine/0.3/A05/T01 D1 and D2; koine's
// docs/governance/metadata.md, 宣称与证据键): a pure function of the ledger before it (its projection
// and pending claims), the records the commit added or changed, the effectivity table on the commit's
// first parent, and the plan and findings views on that ledger, so the hourly self-check and the
// periodic review compute the same events again (the start record, D1: 重放与自检; review 1, H1, H2).
//
// For the commit:
// - where each decision is recorded (DD-222; OD-D287): the first record or ADR on main that lists it
//   keeps it; an ADR and a record each count only the items new against the first parent, and within
//   one commit an ADR comes before the records (the decision's text is the ADR's).
// - a plan change's `criteria_reopened`, before the commit's other claims (review 1, L1): confirmed for
//   each task it names (`claim: merged`), read with `after_batch` (a criterion a record of a later
//   batch checked again in an earlier commit is not reopened).
// Then each record, in path order:
// - its claims (records.ts) are matched with the ledger's pending claims of the same subject, claim
//   and record: the same values are confirmed (`claim.confirm`, the merge commit and the record as
//   evidence); other values reject the pending claim and confirm the record's; a claim the ledger
//   does not hold is confirmed all the same (以记录为准). A pending claim of the record that the
//   record does not carry is rejected.
// - after a project's cutover (its row reads 台账 on the first parent), the start's and a finding's
//   disposition are judged again by the guards of atlas/shared (ADR-0080 decision 2, ADR-0082
//   decision 6); one that fails is rejected, and a record without a pending claim is rejected all the
//   same (设计定). Before the cutover they are not judged (no 34). A single record's start, and a start
//   record's converted from one, is judged on the acceptance dependencies only, not the slot (ADR-0083
//   decision 5; koine/0.3/A03/T00 inventory no 36).
// - a start record converted from a single record (ADR-0083 decision 9: only `kind`, the title and the
//   file name's ending change, `-single.md` to `-start.md`) is told by the ledger, not by its text: its
//   task has a start claim pending on a single record's path in the same history directory
//   (shared/single.ts). The claims pending on that path are read as the converted record's: each is
//   compared with the record's claim of the same subject and claim as if proposed on the new path, the
//   record's claim is confirmed on the new path (the review re-reads it there), and the claim pending on
//   the old path is rejected, its reason naming the conversion, so that nothing stays pending on a
//   path main never holds; a claim pending there that the record does not carry is rejected too.
// - a close is confirmed when every criterion of the task is effective with it; else it is held and
//   judged again after each later commit.
// - a count (`criteria_progress`) is compared with the pending claim as the record writes it, and
//   confirmed with the denominator of the latest record that froze one (review 1, L6).
// - the pending claims of tasks a plan change cancels are rejected.
// - `record.merged` for the record, in the record's project (records.ts: a maintenance record's by its
//   numbers).
// What carries to the next commit regardless of the effectivity table (the denominators, where each
// decision is recorded, which batch checked each criterion) is `advanceCarry`, which the prime
// (reconcile.ts, from the root to the start) uses alone.
// A question the plan view or the findings view cannot answer (`plan-unknown`) holds the whole commit:
// nothing is written and the reconciler stays before it (it does not guess).
// Only the import's range is reconciled: projects with a row in the table on the first parent, tasks
// of the stage it gives. Each event's mode follows that row too, and its id is the commit's and a
// digest of its content (review 1, M1).

import { createHash } from 'node:crypto';
import { dispositionGuard, startGuard, type FindingView, type GuardRefusal, type LedgerState, type PlanView } from '../../shared/ledger/guards.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { groupOf, ownerOf, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { modeFor } from '../agent/effectivity.ts';
import { sameDirectory } from '../../shared/single.ts';
import { splitRef, type RecordReading } from './records.ts';

/** The plan at a commit, as the reconciler reads it (koine/0.3/A03/T01: ledger/plan.ts over shared/ledger/next.ts); undefined: not known. */
export interface ReconcilePlan extends PlanView {
  /** The task's criteria keys (D1–Dn of its task row). */
  criteria(task: string): readonly string[] | undefined;
  /** The task is cancelled (取消的任务). */
  cancelled(task: string): boolean | undefined;
}

/** The effectivity table (T55) on a commit's first parent: a project's state and stage; undefined: no row. */
export interface CommitTable {
  effectivity(project: string): LedgerState | undefined;
  stage(project: string): string | undefined;
  /** The projects that have a row (the import and the mirror read it; koine/0.3/A05/T02). */
  projects?(): readonly string[];
}

export const NO_TABLE: CommitTable = { effectivity: () => undefined, stage: () => undefined };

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
  /** Decision → where it is recorded (a record's `resolves`, an ADR's `concludes`; DD-222, OD-D287). */
  recorded: Record<string, string>;
  /** task → criterion key → the highest batch of the records that checked it (a start record's is 0; L1, N2). */
  checkedBy: Record<string, Record<string, number>>;
}

export const emptyCarry = (): Carry => ({ held: [], denominators: {}, recorded: {}, checkedBy: {} });

export const copyCarry = (c: Carry): Carry => ({
  held: c.held.map(h => ({ ...h })),
  denominators: Object.fromEntries(Object.entries(c.denominators).map(([t, d]) => [t, { ...d }])),
  recorded: { ...c.recorded },
  checkedBy: Object.fromEntries(Object.entries(c.checkedBy ?? {}).map(([t, d]) => [t, { ...d }])),
});

/** An event the reconciler asks the agent to sign and post. */
export interface ReconcileDraft {
  id: string;
  type: 'claim.confirm' | 'claim.reject' | 'record.merged';
  project: string;
  subject: string;
  /** From the project's row on the commit's first parent (H1); `derived` in the import's replay (DecideContext.derived). */
  mode: 'shadow' | 'ledger' | 'derived';
  payload: Record<string, unknown>;
}

export interface MergeInput {
  commit: string;
  /** The records the commit added or changed (records.ts), each with whether its body names a decision as a basis. */
  readings: (RecordReading & { basis: boolean })[];
  /** The ADRs it added or changed, with the decisions each concludes that its first parent's did not. */
  adrs: { path: string; concludes: string[] }[];
}

export interface DecideContext {
  spec: LedgerSpec;
  /** The ledger's pending claims before the commit's events (pendingClaims). */
  pending: ReadonlyMap<string, Pending>;
  /** The projection of the ledger's events before the commit's events. */
  state: Projection;
  /** The effectivity table on the commit's first parent. */
  table: CommitTable;
  /** The plan view at the commit, on `state` (H2). */
  plan: ReconcilePlan;
  /** The findings view on `state` (H2). */
  findings: FindingView;
  /**
   * The import's replay (koine/0.3/A05/T02 D1 and D2): every event `derived`, in the main group, where
   * the import and the continuous mirror keep what git says; the guards are never judged (the
   * records are merged before the cutover, no 34). Absent: the mode of each project's row.
   */
  derived?: true;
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
const byPath = <T extends { path: string }>(xs: readonly T[]): T[] => [...xs].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

/** Apply one event to the pending claims (pendingClaims; the self-check keeps them as it goes, L8). */
export function applyPending(out: Map<string, Pending>, ev: LedgerEvent): void {
  if (!ev.type.startsWith('claim.') || !isObj(ev.payload)) return;
  const pl = ev.payload;
  if (typeof pl.claim !== 'string' || typeof pl.record !== 'string') return;
  const group = groupOf(ev.mode);
  const k = pkey(group, ev.subject, pl.claim, pl.record);
  if (ev.type === 'claim.propose') {
    out.set(k, { seq: ev.seq, group, subject: ev.subject, claim: pl.claim, record: pl.record, values: isObj(pl.values) ? pl.values : {}, at: String(ev.at ?? ''), project: ev.project });
  } else {
    out.delete(k);
  }
}

/** The pending claims of the events, by group, subject, claim and record. */
export function pendingClaims(events: readonly LedgerEvent[]): Map<string, Pending> {
  const out = new Map<string, Pending>();
  for (const ev of events) applyPending(out, ev);
  return out;
}

/** Whether a subject is in the import's range: its project has a row, and a task is of the stage the row gives. */
export function inRange(spec: LedgerSpec, table: CommitTable, subject: string): boolean {
  const project = ownerOf(spec, subject);
  if (project === undefined || table.effectivity(project) === undefined) return false;
  if (new RegExp(spec.shapes.task).test(subject)) return subject.split('/')[1] === table.stage(project);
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

/** Where the commit's decisions are recorded (OD-D287): the first listing keeps it; ADRs before records. */
function noteDecisions(carry: Carry, input: MergeInput): void {
  for (const a of byPath(input.adrs)) for (const d of a.concludes) if (!Object.hasOwn(carry.recorded, d)) carry.recorded[d] = a.path;
  for (const r of byPath(input.readings)) for (const d of r.decisions) if (!Object.hasOwn(carry.recorded, d)) carry.recorded[d] = r.path;
}

/** The denominators a record freezes count from this record on (its own counts too). */
function freeze(carry: Carry, r: RecordReading): void {
  for (const [t, d] of Object.entries(r.denominators)) carry.denominators[t] = { ...(carry.denominators[t] ?? {}), ...d };
}

/**
 * The highest batch that checked each criterion of the record's own task (batch numbers order records,
 * not merges; verification 1, N2); criteria_others carry no batch of the other task.
 */
function noteChecks(carry: Carry, r: RecordReading): void {
  for (const c of r.claims) {
    if (c.claim !== 'checked' || c.subject !== r.task) continue;
    const by = (carry.checkedBy[c.subject] ??= {});
    for (const k of strList(c.values.criteria_checked)) by[k] = Math.max(Object.hasOwn(by, k) ? by[k] : -1, r.batch ?? 0);
  }
}

/** What a commit carries whatever the effectivity table says (the prime walks only this). */
export function advanceCarry(input: MergeInput, carryIn: Carry): Carry {
  const carry = copyCarry(carryIn);
  noteDecisions(carry, input);
  for (const r of byPath(input.readings)) {
    freeze(carry, r);
    noteChecks(carry, r);
  }
  return carry;
}

/** An event's id: the commit's, and a digest of its content (the same events get the same ids, M1). */
export function draftIds<T extends Omit<ReconcileDraft, 'id'>>(prefix: string, drafts: readonly T[]): (T & { id: string })[] {
  const seen = new Map<string, number>();
  return drafts.map(d => {
    const h = createHash('sha256').update(jcs({ type: d.type, project: d.project, subject: d.subject, mode: d.mode, payload: d.payload })).digest('hex').slice(0, 16);
    const n = (seen.get(h) ?? 0) + 1;
    seen.set(h, n);
    return { ...d, id: `${prefix}-${h}${n > 1 ? `-${n}` : ''}` };
  });
}

/** What the reconciler writes for one commit, or why it holds. */
export function decideMerge(ctx: DecideContext, input: MergeInput, carryIn: Carry): Decision {
  const { spec, table, pending } = ctx;
  const carry = copyCarry(carryIn);
  const drafts: Omit<ReconcileDraft, 'id'>[] = [];
  const modeOf = (project: string): 'shadow' | 'ledger' | 'derived' =>
    (ctx.derived ? 'derived' : modeFor(table.effectivity(project), 'reconciler') === 'ledger' ? 'ledger' : 'shadow');
  const groupOfProject = (project: string): 'main' | 'shadow' => groupOf(modeOf(project));
  const ranged = (subject: string) => inRange(spec, table, subject);
  // The criteria each task holds effective, as the commit's events go on. In the shadow period the
  // main group holds what the import and the continuous mirror derived from git (koine/0.3/A05/T02),
  // so a task's effective criteria there are those of both groups: a close merged before the import,
  // held until a record merged after it checks the last criteria, is confirmed then (DD-224).
  const checkedNow = new Map<string, Set<string>>();
  const checked = (task: string): Set<string> => {
    let s = checkedNow.get(task);
    if (!s) {
      const group = groupOfProject(ownerOf(spec, task) ?? '');
      s = new Set<string>();
      for (const name of group === 'shadow' ? (['main', 'shadow'] as const) : [group]) {
        const g = ctx.state.groups[name];
        for (const c of Object.hasOwn(g.tasks, task) ? g.tasks[task].checked : []) s.add(c);
      }
      checkedNow.set(task, s);
    }
    return s;
  };
  const confirm = (project: string, subject: string, claim: string, record: string, values: Record<string, unknown>, commit = input.commit) =>
    drafts.push({ type: 'claim.confirm', project, subject, mode: modeOf(project), payload: { claim, record, values, commit } });
  const reject = (project: string, subject: string, claim: string, record: string, values: Record<string, unknown>, reason: string) =>
    drafts.push({ type: 'claim.reject', project, subject, mode: modeOf(project), payload: { claim, record, values, reason } });
  const applyChecked = (task: string, values: Record<string, unknown>) => {
    for (const c of strList(values.criteria_checked)) checked(task).add(c);
    for (const ref of strList(values.criteria_others)) {
      const r = splitRef(spec, ref);
      if (r) checked(r.task).add(r.crit);
    }
  };
  const closeReady = (task: string): boolean | undefined => {
    const crit = ctx.plan.criteria(task);
    if (crit === undefined) return undefined;
    const have = checked(task);
    return crit.every(c => have.has(c));
  };
  const hold = (r: GuardRefusal | { code: string; reason: string }): Decision => ({ kind: 'hold', code: r.code, reason: `${input.commit.slice(0, 8)}: ${r.reason}` });
  // A start record converted from a single record (ADR-0083 decision 9), told by the ledger: the single record's path
  // (in the same history directory) its task's start claim is pending on, in the task's project's group; else undefined.
  const convertedFrom = (r: RecordReading): string | undefined => {
    if (r.kind !== 'start' || r.task === undefined || !ranged(r.task)) return undefined;
    const group = groupOfProject(ownerOf(spec, r.task)!);
    const paths = [...pending.values()].filter(p => p.group === group && p.subject === r.task && p.claim === 'start' && p.record !== r.path && sameDirectory(p.record, r.path)).map(p => p.record).sort();
    return paths[0];
  };
  const readings = byPath(input.readings);

  noteDecisions(carry, input);

  // Reopens first: a record of the same commit that checks a criterion again comes after (L1). A
  // criterion that a record of a batch after `after_batch` checked again in an earlier commit stays.
  for (const r of readings) {
    for (const e of r.reopen) {
      if (!ranged(e.task)) continue;
      const after = typeof e.entry.after_batch === 'number' ? e.entry.after_batch : undefined;
      const all = strList(e.entry.criteria);
      const kept = after === undefined ? all : all.filter(c => !((carryIn.checkedBy?.[e.task]?.[c] ?? -1) > after));
      if (kept.length === 0) continue;
      const entry = kept.length === all.length ? e.entry : { ...e.entry, criteria: kept };
      confirm(ownerOf(spec, e.task)!, e.task, 'merged', r.path, { criteria_reopened: [entry] });
      for (const crit of kept) checked(e.task).delete(crit);
    }
  }

  for (const r of readings) {
    freeze(carry, r);
    noteChecks(carry, r);
    if (table.effectivity(r.project) === undefined) continue; // a project not imported: nothing of its records
    const consumed = new Set<string>();
    // A start record converted from a single record: the single record's path its task's start is pending on.
    const was = convertedFrom(r);
    for (const c of r.claims) {
      if (!ranged(c.subject)) continue;
      const project = ownerOf(spec, c.subject)!;
      const group = groupOfProject(project);
      const k = pkey(group, c.subject, c.claim, r.path);
      const old = was === undefined ? undefined : pkey(group, c.subject, c.claim, was);
      const own = pending.get(k);
      // The claim pending on the record's path, else on the single record's it was converted from.
      const p = own ?? (old === undefined ? undefined : pending.get(old));
      const pk = own ? k : old;
      if (p) consumed.add(pk!);
      // Compared as the record writes it; confirmed with the frozen denominators (L6).
      const values = c.claim === 'progress' && isObj(c.values.criteria_progress)
        ? { criteria_progress: withDenominators(spec, c.subject, c.values.criteria_progress, carry.denominators) }
        : c.values;
      const differs = p !== undefined && jcs(p.values) !== jcs(c.values);
      // The guards, after the cutover only, on the views of the ledger before the commit (H2).
      let why: GuardRefusal | null = null;
      if (table.effectivity(project) === '台账') {
        if (c.claim === 'start') why = startGuard(ctx.plan, c.subject, { dependenciesOnly: r.kind === 'single' || was !== undefined });
        if (c.claim === 'finding') {
          why = dispositionGuard(spec, ctx.findings, { kind: r.kind, task: r.task, dir: r.project, owners: r.owners, findings: r.findings, basis: r.basis, finding: c.subject });
        }
        if (why?.code === 'plan-unknown') return hold(why);
      }
      if (why) {
        reject(project, c.subject, c.claim, p ? p.record : r.path, p ? p.values : values, `${why.code}: ${why.reason}`);
        continue;
      }
      if (differs) reject(project, c.subject, c.claim, p!.record, p!.values, 'the merged record carries other values');
      else if (p && p.record !== r.path) reject(project, c.subject, c.claim, p.record, p.values, `${p.record} was converted into ${r.path} (ADR-0083 decision 9): confirmed there`);
      if (c.claim === 'close') {
        // Judged after the commit's other records (one of them may check the last criteria).
        carry.held.push({ commit: input.commit, record: r.path, subject: c.subject, values });
        continue;
      }
      confirm(project, c.subject, c.claim, r.path, values);
      if (c.claim === 'checked') applyChecked(c.subject, values);
    }
    // Pending claims of this record (or of the single record it was converted from) that it does not carry.
    for (const [k, p] of pending) {
      if ((p.record !== r.path && p.record !== was) || consumed.has(k) || !ranged(p.subject)) continue;
      if (p.group !== groupOfProject(p.project)) continue;
      reject(p.project, p.subject, p.claim, p.record, p.values, p.record === r.path ? 'the merged record does not carry it' : `${p.record} was converted into ${r.path} (ADR-0083 decision 9)`);
      consumed.add(k);
    }
    // A plan change: the pending claims of tasks the plan cancels.
    for (const t of r.tasks) {
      if (!ranged(t)) continue;
      const cancelled = ctx.plan.cancelled(t);
      if (cancelled === undefined) return hold({ code: 'plan-unknown', reason: `whether ${t} is cancelled is not known (the plan view is not wired)` });
      if (!cancelled) continue;
      for (const [k, p] of pending) {
        if (p.subject !== t || consumed.has(k)) continue;
        reject(p.project, p.subject, p.claim, p.record, p.values, `${t} is cancelled by ${r.path}`);
        consumed.add(k);
      }
      carry.held = carry.held.filter(h => h.subject !== t);
    }
    drafts.push({ type: 'record.merged', project: r.project, subject: r.path, mode: modeOf(r.project), payload: { commit: input.commit } });
  }

  // Held closes, from earlier commits and this one: confirmed once every criterion is effective.
  const stillHeld: Held[] = [];
  for (const h of carry.held) {
    if (!ranged(h.subject)) continue;
    const ready = closeReady(h.subject);
    if (ready === undefined) return hold({ code: 'plan-unknown', reason: `the criteria of ${h.subject} are not known (the plan view is not wired)` });
    if (ready) confirm(ownerOf(spec, h.subject)!, h.subject, 'close', h.record, h.values, h.commit);
    else stillHeld.push(h);
  }
  carry.held = stillHeld;

  return { kind: 'write', drafts: draftIds(`rc-${input.commit.slice(0, 12)}`, drafts), carry };
}
