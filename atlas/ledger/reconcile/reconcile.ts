// The reconciler (koine/0.3/A05/T01 D1; ADR-0076 decision 3; koine's docs/governance/metadata.md,
// 宣称与证据键 and 导出、对账与重建): it runs in the ledger agent's process (its events have
// `source: reconciler` and the agent signs them) and follows koine's main.
//
// - Every minute (0.3: `git ls-remote`, inventory row 3) it asks whether main moved; only then it
//   fetches the agent's clone and walks the first-parent history from the last commit it reconciled
//   (`reconciled_through`, which the export writes into HEAD.json) to main's head, one commit at a
//   time: the records and ADRs each adds or changes are read (records.ts), and decide.ts gives the
//   events, which the agent signs and posts in turn with the sessions' requests. A commit it cannot
//   decide (the plan view does not know), or whose events are refused, stops it there, with an alarm.
// - Pull requests closed without a merge (github.ts, OD-D279 question 3): a pending claim of a record
//   such a pull request changed, proposed before it closed, with no open pull request changing the
//   record, is rejected.
// - Every hour (inventory row 15) it checks that the claims can be computed again from main: from its
//   start (the import's commit) to `reconciled_through`, it computes each commit's events on the ledger
//   as it was before that commit's first event, and compares them with the events the ledger holds
//   (`recompute`). The same function serves the import (koine/0.3/A05/T02) and the periodic review (D4).
//
// What it keeps is its own file in the agent's state directory: where it started and reached, the
// last pull request handled, the closes held, the frozen denominators, where each decision is
// recorded (DD-222), the alarm and the last check.

import type { Actor, Outcome } from '../agent/agent.ts';
import type { FindingView, LedgerState } from '../../shared/ledger/guards.ts';
import { hasDecisionBasis } from '../../shared/ledger/guards.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { splitFrontMatter } from '../../parse/frontmatter.ts';
import { decideMerge, emptyCarry, pendingClaims, type Carry, type MergeInput, type ReconcileDraft, type ReconcilePlan } from './decide.ts';
import type { ReconcileGit } from './git.ts';
import type { PullsReader } from './github.ts';
import { adrConcludes, isOld, readHead, readRecord } from './records.ts';

export const RECONCILER_ACTOR: Actor = { session: 'project', label: 'ledger-reconciler' };

export interface ReconcileState extends Carry {
  /** The commit reconciling started after (the import's commit). */
  start: string;
  /** The last first-parent commit of main reconciled (HEAD.json's `reconciled_through`). */
  through: string;
  /** The `closed_at` of the last closed pull request handled. */
  closedAt?: string;
  alarm?: { code: string; reason: string; at: string };
  check?: { at: string; ok: boolean; problems: string[] };
}

/** Where the state is kept (`reconcile.json` in the agent's state directory, replaced whole; Store). */
export interface StateFile {
  load(): ReconcileState | undefined;
  save(s: ReconcileState): void;
}

export interface ReconcilerDeps {
  spec(): LedgerSpec;
  git: ReconcileGit;
  pulls?: PullsReader;
  /** The agent's stored events (its mirror). */
  events(): readonly LedgerEvent[];
  /** Sign and post computed drafts in turn with the sessions (Agent.runInternal). */
  write(compute: (events: readonly LedgerEvent[]) => ReconcileDraft[] | undefined): Promise<'busy' | 'held' | Outcome[]>;
  planAt(commit: string): ReconcilePlan;
  findings: FindingView;
  effectivity(project: string): LedgerState | undefined;
  stage(project: string): string | undefined;
  /** The first day of the new keys (`SPEC_GATE_FROM`); undefined while it is not written. */
  effectiveDay(): string | undefined;
  state: StateFile;
  /** The commit to start after when there is no state yet (the import's commit); undefined: not started. */
  since?: string;
  now(): string;
  log?(m: string): void;
}

export interface TickResult {
  /** Commits reconciled in this tick. */
  reconciled: number;
  /** Pull requests closed without a merge handled in this tick. */
  closed: number;
  stopped?: string;
}

/** The records and ADRs one commit adds or changes, read at the commit and (when changed) at its first parent. */
export async function readMerge(spec: LedgerSpec, git: ReconcileGit, commit: string, plan: ReconcilePlan, effectiveDay: string | undefined): Promise<MergeInput> {
  const changes = await git.changes(commit);
  const parent = await git.parent(commit);
  const readings: MergeInput['readings'] = [];
  const adrs: MergeInput['adrs'] = [];
  for (const c of changes) {
    const text = await git.show(commit, c.path);
    if (text === undefined) continue;
    if (c.path.startsWith('docs/decisions/')) {
      adrs.push({ path: c.path, concludes: adrConcludes(spec, readHead(text)) });
      continue;
    }
    if (!new RegExp(spec.shapes.recordPath).test(c.path)) continue;
    const head = readHead(text);
    if (!head) continue;
    let before: Record<string, unknown> | undefined;
    if (c.status === 'M' && parent) before = readHead(await git.show(parent, c.path)) ?? {};
    const r = readRecord(spec, c.path, head, before, isOld(c.path, effectiveDay));
    readings.push({ ...r, basis: hasDecisionBasis(spec, r.dir, splitFrontMatter(text).body) });
  }
  return { commit, readings, adrs, plan };
}

export class Reconciler {
  private s: ReconcileState | undefined;
  private busy = false;

  constructor(private readonly d: ReconcilerDeps) {
    this.s = d.state.load();
    if (!this.s && d.since) this.s = { start: d.since, through: d.since, ...emptyCarry() };
  }

  /** The state (a copy), for status and the export. */
  status(): ReconcileState | undefined {
    return this.s ? (JSON.parse(JSON.stringify(this.s)) as ReconcileState) : undefined;
  }

  /** HEAD.json's `reconciled_through`: the last commit reconciled, 0 before the reconciler starts. */
  reconciledThrough(): string | number {
    return this.s?.through ?? 0;
  }

  /** Where a decision is recorded (DD-222): a record's path, an ADR's, or undefined. */
  recordedIn(decision: string): string | undefined {
    return this.s && Object.hasOwn(this.s.recorded, decision) ? this.s.recorded[decision] : undefined;
  }

  private save(): void {
    if (this.s) this.d.state.save(this.s);
  }

  private alarm(code: string, reason: string): void {
    if (!this.s) return;
    this.s.alarm = { code, reason, at: this.d.now() };
    this.d.log?.(`ledger reconciler: ${JSON.stringify(code)} ${JSON.stringify(reason)}`);
    this.save();
  }

  /** One round: main, then closed pull requests. One round at a time. */
  async tick(): Promise<TickResult> {
    if (!this.s || this.busy) return { reconciled: 0, closed: 0 };
    this.busy = true;
    try {
      const r = await this.followMain();
      const closed = r.stopped ? 0 : await this.closedPulls();
      return { ...r, closed };
    } finally {
      this.busy = false;
    }
  }

  private async followMain(): Promise<TickResult> {
    const s = this.s!;
    let head: string;
    try {
      const remote = await this.d.git.remoteMain();
      if (s.alarm?.code === 'git') {
        delete s.alarm;
        this.save();
      }
      if (remote === s.through) return { reconciled: 0, closed: 0 };
      head = await this.d.git.head();
      if (head !== remote) {
        await this.d.git.fetch();
        head = await this.d.git.head();
      }
    } catch (e) {
      this.alarm('git', (e as Error).message);
      return { reconciled: 0, closed: 0, stopped: 'git' };
    }
    const commits = await this.d.git.firstParents(s.through, head);
    let n = 0;
    for (const commit of commits) {
      const plan = this.d.planAt(commit);
      const input = await readMerge(this.d.spec(), this.d.git, commit, plan, this.d.effectiveDay());
      let carry: Carry | undefined;
      let held: { code: string; reason: string } | undefined;
      const out = await this.d.write(events => {
        const d = decideMerge(this.context(events), input, s);
        if (d.kind === 'hold') {
          held = d;
          return undefined;
        }
        carry = d.carry;
        return d.drafts;
      });
      if (out === 'busy') return { reconciled: n, closed: 0, stopped: 'busy' };
      if (out === 'held') {
        this.alarm(held!.code, held!.reason);
        return { reconciled: n, closed: 0, stopped: held!.code };
      }
      const refused = out.find(o => o.status === 'refused');
      if (refused) {
        this.alarm(refused.code ?? 'refused', `${commit.slice(0, 8)}: ${refused.reason ?? ''}`);
        return { reconciled: n, closed: 0, stopped: 'refused' };
      }
      Object.assign(s, carry!, { through: commit });
      if (s.alarm?.code !== 'self-check') delete s.alarm;
      this.save();
      n++;
    }
    return { reconciled: n, closed: 0 };
  }

  private context(events: readonly LedgerEvent[]) {
    return { spec: this.d.spec(), events, state: replay(this.d.spec(), events), effectivity: this.d.effectivity, stage: this.d.stage, findings: this.d.findings };
  }

  /** Pending claims of records changed by pull requests closed without a merge: rejected (inventory row 7). */
  private async closedPulls(): Promise<number> {
    const s = this.s!;
    if (!this.d.pulls) return 0;
    let closed;
    try {
      closed = await this.d.pulls.closedUnmerged(s.closedAt);
    } catch (e) {
      this.alarm('github', (e as Error).message);
      return 0;
    }
    let open: Set<string> | undefined;
    let n = 0;
    for (const pr of closed) {
      // The candidates come from the ledger as the agent reads it now; the open pull requests' files
      // are asked for only when there is a candidate, then the round is computed again.
      for (;;) {
        let needOpen = false;
        const out = await this.d.write(events => {
          const drafts: ReconcileDraft[] = [];
          for (const p of pendingClaims(events).values()) {
            if (!pr.files.includes(p.record) || p.at === '' || p.at >= pr.closedAt) continue;
            if (open === undefined) {
              needOpen = true;
              return undefined;
            }
            if (open.has(p.record)) continue;
            drafts.push({
              id: `rc-pr${pr.number}-${String(drafts.length + 1).padStart(3, '0')}`, type: 'claim.reject', project: p.project, subject: p.subject,
              payload: { claim: p.claim, record: p.record, values: p.values, reason: `the pull request koine#${pr.number} was closed without merging` },
            });
          }
          return drafts;
        });
        if (out === 'held' && needOpen) {
          try {
            open = await this.d.pulls.openFiles();
          } catch (e) {
            this.alarm('github', (e as Error).message);
            return n;
          }
          continue;
        }
        if (out === 'busy' || out === 'held') return n;
        const refused = out.find(o => o.status === 'refused');
        if (refused) {
          this.alarm(refused.code ?? 'refused', `koine#${pr.number}: ${refused.reason ?? ''}`);
          return n;
        }
        break;
      }
      s.closedAt = pr.closedAt;
      this.save();
      n++;
    }
    return n;
  }

  /**
   * The hourly check (inventory row 15): the claims computed again from main, from the start to
   * `reconciled_through`, compared with the ledger's. Problems are an error in the log and the status;
   * the project session registers a DD.
   */
  async selfCheck(): Promise<{ ok: boolean; problems: string[] }> {
    if (!this.s) return { ok: true, problems: [] };
    const problems = await recompute({
      spec: this.d.spec(), git: this.d.git, events: this.d.events(), planAt: c => this.d.planAt(c), findings: this.d.findings,
      effectivity: this.d.effectivity, stage: this.d.stage, effectiveDay: this.d.effectiveDay(), start: this.s.start, through: this.s.through,
    });
    this.s.check = { at: this.d.now(), ok: problems.length === 0, problems: problems.slice(0, 20) };
    if (problems.length > 0) this.alarm('self-check', `${problems.length} difference(s); first: ${problems[0]}`);
    else this.save();
    return { ok: problems.length === 0, problems };
  }
}

export interface RecomputeInput {
  spec: LedgerSpec;
  git: ReconcileGit;
  events: readonly LedgerEvent[];
  planAt(commit: string): ReconcilePlan;
  findings: FindingView;
  effectivity(project: string): LedgerState | undefined;
  stage(project: string): string | undefined;
  effectiveDay: string | undefined;
  start: string;
  through: string;
}

const comparable = (e: { type: string; project: string; subject: string; payload: unknown }) => jcs({ type: e.type, project: e.project, subject: e.subject, payload: e.payload });

/**
 * The reconciler's events computed again from main (start, through], each commit's on the ledger as it
 * was before that commit's first event, and compared with the events the ledger holds for the commit
 * (their ids carry it). The pull-request rejections are not from main and are not compared. Returns
 * the differences.
 */
export async function recompute(r: RecomputeInput): Promise<string[]> {
  const problems: string[] = [];
  let carry = emptyCarry();
  const commits = await r.git.firstParents(r.start, r.through);
  for (const commit of commits) {
    const prefix = `rc-${commit.slice(0, 12)}-`;
    const actual = r.events.filter(e => String(e.id ?? '').startsWith(prefix));
    const firstSeq = actual.length > 0 ? actual[0].seq : nextSeqAfter(r.events, commits, commit);
    const before = r.events.filter(e => e.seq < firstSeq);
    const input = await readMerge(r.spec, r.git, commit, r.planAt(commit), r.effectiveDay);
    // A project's state when the commit was reconciled, from the mode of its events then (a later
    // cutover does not apply the guards to commits reconciled before it); else the table's.
    const effectivity = (p: string): LedgerState | undefined => {
      const e = actual.find(x => x.project === p);
      if (!e) return r.effectivity(p);
      return e.mode === 'ledger' ? '台账' : '影子';
    };
    const d = decideMerge({ spec: r.spec, events: before, state: replay(r.spec, before), effectivity, stage: r.stage, findings: r.findings }, input, carry);
    if (d.kind === 'hold') {
      problems.push(`${commit.slice(0, 8)}: cannot be computed again (${d.code}: ${d.reason})`);
      break;
    }
    carry = d.carry;
    const want = d.drafts.map(comparable);
    const got = actual.map(comparable);
    for (let i = 0; i < Math.max(want.length, got.length); i++) {
      if (want[i] !== got[i]) {
        problems.push(`${commit.slice(0, 8)} event ${i + 1}: the ledger holds ${got[i] ?? 'nothing'}, main gives ${want[i] ?? 'nothing'}`);
        break;
      }
    }
  }
  return problems;
}

/** For a commit that wrote nothing: the seq of the next commit's first event, else after the last event. */
function nextSeqAfter(events: readonly LedgerEvent[], commits: string[], commit: string): number {
  for (const later of commits.slice(commits.indexOf(commit) + 1)) {
    const first = events.find(e => String(e.id ?? '').startsWith(`rc-${later.slice(0, 12)}-`));
    if (first) return first.seq;
  }
  return (events[events.length - 1]?.seq ?? 0) + 1;
}
