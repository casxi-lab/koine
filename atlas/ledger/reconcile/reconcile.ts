// The reconciler (koine/0.3/A05/T01 D1; ADR-0076 decision 3; koine's docs/governance/metadata.md,
// 宣称与证据键 and 导出、对账与重建): it runs in the ledger agent's process (its events have
// `source: reconciler` and the agent signs them) and follows koine's main.
//
// - At its first start (and after its state is lost) it primes: it walks main's first-parent history
//   from the root to its start (the import's commit) and keeps what carries regardless of the ledger
//   (the frozen denominators, where each decision is recorded, which batch checked each criterion),
//   writing nothing (review 1, M3). Closes merged before the start with criteria not all effective
//   are the import's: it lists them (ledger/import/), and the first start reads them into `held`
//   after the prime, waiting until the import is done (DD-224, koine/0.3/A05/T02). When the
//   ledger already holds its events (the state lost), it then rebuilds the state as `recompute`
//   computes it, up to the last commit whose events the ledger holds, writing nothing (verification
//   1, N1).
// - Every minute (0.3: `git ls-remote`, inventory row 3) it asks whether main moved; only then it
//   fetches the agent's clone and walks the first-parent history from the last commit it reconciled
//   to main's head, one commit at a time: the records and ADRs each adds or changes are read
//   (records.ts), the effectivity table on the commit's first parent gives each project's state and
//   stage (H1), and decide.ts gives the events, on the plan and findings views of the ledger as it is
//   (H2), which the agent signs and posts in turn with the sessions' requests. A commit it cannot
//   decide (the plan view does not know), whose events are refused, or a main that no longer holds
//   the last commit reconciled (rewritten, L2) stops it there, with an alarm; so does a read of git
//   that fails (the alarm `git`, the table on the first parent's included: a failed read, git.ts's or the
//   plan's through tree.ts, is never taken for a file or a parent that is not there, koine/0.3/A05/T08 D2
//   and koine/0.3/A05/T09 D2). With the import's mirror (koine/0.3/A05/T02), a commit waits until the
//   mirror has imported the one before it (`stopped: mirror`, no alarm): the agent alternates the two,
//   one commit at a time.
// - Any other error thrown in a round (a view that throws while a commit's events are computed, the agent while they are
//   sent, a state that does not save) stops it with the alarm `unexpected`, as the mirror's does (DD-471; DD-530): the
//   commit being read, or the step, and the error. The next round tries again, skipping what is stored by then; the alarm
//   goes once the reconciler is past that commit or step.
// - Starts proposed again (`proposedStarts`, DD-498): a start the guard rejected when its record merged is in no
//   later commit, since a record already on the first parent claims only what is new. So once main is followed to
//   its head, each start still pending on a record main holds, which claims it there, is judged by the guard of the
//   merge on the ledger as it is and the plan at the last commit reconciled: confirmed with the commit that merged
//   the record, or left pending. Its event is no commit's, as the pull requests' below: the self-check, a state
//   rebuilt and the periodic review apply it and compute every commit's own events as before.
// - Pull requests closed without a merge (github.ts, OD-D279 question 3): a pending claim of a record
//   such a pull request changed, proposed before it closed, with no open pull request changing the
//   record, is rejected.
// - Every hour (inventory row 15) it checks that the claims can be computed again from main: from its
//   start (with the primed carry) to the last commit reconciled, it computes each commit's events on
//   the ledger as it was before that commit's first event, and compares them with the events the
//   ledger holds (`recompute`, keeping the projection as it goes, L8). A read of git that fails is no
//   difference, the plan's reads included: the check says the claims cannot be computed again, with the
//   commit and the reason, and computes them at its next hour (koine/0.3/A05/T08 D2, koine/0.3/A05/T09
//   D3). The same function serves the import (koine/0.3/A05/T02) and the periodic review (D4).
//
// What it keeps is its own file in the agent's state directory: where it started and reached, the
// seq each commit's events reach (HEAD.json's `reconciled_through` is the last commit whose events
// the export has written, L3), the last pull requests handled, the closes held, the frozen
// denominators, where each decision is recorded (DD-222), the alarms (one per source, L5) and the
// last check.

import type { Actor, Kept, Outcome } from '../agent/agent.ts';
import { effectivityReader, type EffectivityRow } from '../agent/effectivity.ts';
import { FactsIndexer, type IndexSource } from '../../shared/ledger/facts.ts';
import type { FindingView } from '../../shared/ledger/guards.ts';
import { closedWithoutMergeReason } from '../../shared/ledger/reasons.ts';
import { hasDecisionBasis, startGuard } from '../../shared/ledger/guards.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { applyEvent, emptyProjection, replay, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { sameDirectory } from '../../shared/single.ts';
import { splitFrontMatter } from '../../parse/frontmatter.ts';
import {
  advanceCarry, applyPending, copyCarry, decideMerge, draftIds, emptyCarry, inRange, NO_TABLE, pendingClaims,
  type Carry, type CommitTable, type Held, type MergeInput, type Pending, type ReconcileDraft, type ReconcilePlan,
} from './decide.ts';
import { GitReadError, type ReconcileGit } from './git.ts';
import { RateLimited, type PullsReader } from './github.ts';
import { adrConcludes, isOld, readHead, readRecord, startsTask } from './records.ts';

export const RECONCILER_ACTOR: Actor = { session: 'project', label: 'ledger-reconciler' };

export type AlarmSource = 'git' | 'main' | 'starts' | 'github' | 'self-check' | 'unexpected';
export interface Alarm { code: string; reason: string; at: string }

/**
 * A reconciled commit and the seq its events reach (`id`: the last of them, while it waits in the agent's queue: marks of
 * a state saved before DD-404, when the agent answered `queued`; it answers `busy` now, Agent.runInternal).
 */
export interface Mark { commit: string; seq?: number; id?: string }

export interface ReconcileState extends Carry {
  /** The commit reconciling started after (the import's commit). */
  start: string;
  /** The last first-parent commit of main reconciled. */
  through: string;
  /** Whether the prime (the root to `start`) is done; `base` is the carry it gave, the self-check's start. */
  primed?: boolean;
  base?: Carry;
  /** Whether the state is rebuilt from the ledger's events after the prime (or there was nothing to rebuild). */
  restored?: boolean;
  /** The commits reconciled not yet known to be exported, oldest first (the first is the last one known). */
  marks: Mark[];
  /** The `closed_at` of the last closed pull request handled, and the numbers handled at that time. */
  closedAt?: string;
  closedDone?: number[];
  /** GitHub asked to wait until then. */
  pullsAfter?: string;
  /** One alarm per source: `git` (reading the clone), `main` (a commit that stops it), `starts` (proposedStarts), `github`, `self-check`, `unexpected` (an error thrown in a round). */
  alarms: Partial<Record<AlarmSource, Alarm>>;
  /** The last check; `notComputed`: why it could not compute the claims again (a read of git failed), nothing compared. */
  check?: { at: string; ok: boolean; problems: string[]; notComputed?: string };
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
  /** Sign and post computed drafts (Agent.runInternal); `kept`: the projection the agent keeps of the same events (DD-217), read instead of a replay. */
  write(compute: (events: readonly LedgerEvent[], kept?: Kept) => ReconcileDraft[] | undefined): Promise<'busy' | 'held' | Outcome[]>;
  /**
   * The plan view at a commit, on the ledger's projection then and its events (koine/0.3/A03/T01:
   * ledger/plan.ts, after `planReady`; H2).
   */
  planAt(commit: string, state: Projection, events?: IndexSource): ReconcilePlan;
  /**
   * Read the plan at a commit before planAt is asked about it (git, asynchronous), with the stages of the table the commit
   * is reconciled on (`table`; views.ts, koine/0.3/A05/T10 D4); absent: planAt needs nothing read.
   */
  planReady?(commit: string, table: CommitTable): Promise<unknown>;
  /** What the self-check reads the plans with (views.ts); absent: the two above. */
  check?: Pick<ReconcilerDeps, 'planAt' | 'planReady'>;
  /** The findings view on the ledger's projection then (koine/0.3/A03/T01 wires it in its batch 2; H2). */
  findingsAt(state: Projection): FindingView;
  /** The first day of the new keys (`SPEC_GATE_FROM`); undefined while it is not written. */
  effectiveDay(): string | undefined;
  state: StateFile;
  /** The commit to start after when there is no state yet (the import's commit); undefined: not started. */
  since?: string;
  /**
   * The closes the import found merged before its commit with criteria not all effective (DD-224;
   * koine/0.3/A05/T02 D1, ledger/import/): read into `held` at the first start, after the prime.
   * Absent: no import hands any over; undefined: the import is not done yet, and the first start waits.
   */
  imported?(): readonly Held[] | undefined;
  /**
   * The last commit the import's mirror imported (ledger/import/mirror.ts): a commit is reconciled only
   * once the mirror holds the one before it, so the two go one commit at a time (review 1 M1). Absent:
   * no mirror runs.
   */
  mirroredThrough?(): string | undefined;
  now(): string;
  log?(m: string): void;
}

/** `notComputed`: which commit was not read, and why; then nothing was compared. */
export interface SelfCheck { ok: boolean; problems: string[]; notComputed?: string }

export interface TickResult {
  /** Commits reconciled in this tick. */
  reconciled: number;
  /** Pull requests closed without a merge handled in this tick. */
  closed: number;
  stopped?: string;
}

/** The self-check's interval (inventory row 15): every hour. */
export const SELF_CHECK_MS = 3_600_000;

/** `reconcile.everySeconds` (default 60, inventory row 3): a whole number of seconds from 10 to 3600. */
export function reconcileEveryMs(value: unknown): number {
  const s = value === undefined ? 60 : value;
  if (typeof s !== 'number' || !Number.isInteger(s) || s < 10 || s > 3600) throw new Error(`reconcile.everySeconds is a whole number from 10 to 3600, not ${JSON.stringify(s)}`);
  return s * 1000;
}

const TRACKING = 'docs/governance/tracking.md';
const METADATA = 'docs/governance/metadata.md';
const MARKS = 500;
/** A reconciler event's id names its commit (decide.ts, draftIds); those of the pull requests' rejections (`rc-pr<n>-`) and of the starts proposed again (`rc-start-`) do not. */
const COMMIT_ID = /^rc-([0-9a-f]{12})-/;

/** An effectivity table whose rows do not read (not a read of git that failed): the alarm `effectivity`. */
export class EffectivityTableError extends Error {
  constructor(m: string) {
    super(m);
    this.name = 'EffectivityTableError';
  }
}

/** The effectivity table on a commit's first parent (H1): its tracking.md read with its metadata.md. */
export class TableReader {
  private readonly rows = effectivityReader();

  constructor(private readonly git: ReconcileGit) {}

  /**
   * No first parent, or no 台账生效表 section on it (no tracking.md or metadata.md there): no project has a
   * row. A table whose rows do not read throws EffectivityTableError; a read of git that fails throws as git does.
   */
  async at(commit: string): Promise<CommitTable> {
    const parent = await this.git.parent(commit);
    return parent === undefined ? NO_TABLE : this.on(parent);
  }

  /** The table on the commit itself (the import reads the rows its own pull request added; koine/0.3/A05/T02). */
  async on(commit: string): Promise<CommitTable> {
    const tracking = await this.git.show(commit, TRACKING);
    if (tracking === undefined || !/^## 台账生效表[ \t]*$/m.test(tracking)) return NO_TABLE;
    const metadata = await this.git.show(commit, METADATA);
    if (metadata === undefined) return NO_TABLE;
    let rows: EffectivityRow[];
    try {
      rows = this.rows(tracking, metadata);
    } catch (e) {
      throw new EffectivityTableError(message(e));
    }
    const byProject = new Map(rows.map(r => [r.project, r]));
    return { effectivity: p => byProject.get(p)?.state, stage: p => byProject.get(p)?.stage, projects: () => rows.map(r => r.project) };
  }
}

/**
 * The records and ADRs one commit adds or changes, read at the commit and (when changed) at its first parent.
 * A path `changes` lists that git does not give there throws a GitReadError, as a read that fails does
 * (koine/0.3/A05/T08 D2; the mirror tells it by its type, koine/0.3/A05/T09 D4).
 */
export async function readMerge(spec: LedgerSpec, git: ReconcileGit, commit: string, effectiveDay: string | undefined): Promise<MergeInput> {
  const changes = await git.changes(commit);
  const parent = await git.parent(commit);
  const readings: MergeInput['readings'] = [];
  const adrs: MergeInput['adrs'] = [];
  for (const c of changes) {
    const text = await git.show(commit, c.path);
    if (text === undefined) throw new GitReadError(['show', `${commit}:${c.path}`], 'not there', `${c.path} is listed as added or changed at ${commit.slice(0, 8)}, and git does not give it there`);
    const was = c.status === 'M' && parent ? await git.show(parent, c.from ?? c.path) : undefined;
    if (c.status === 'M' && parent && was === undefined) throw new GitReadError(['show', `${parent}:${c.from ?? c.path}`], 'not there', `${c.from ?? c.path} is listed as changed at ${commit.slice(0, 8)}, and git does not give it on its first parent ${parent.slice(0, 8)}`);
    if (c.path.startsWith('docs/decisions/')) {
      // Only what the ADR concludes that its first parent's did not (OD-D287).
      const had = adrConcludes(spec, readHead(was));
      adrs.push({ path: c.path, concludes: adrConcludes(spec, readHead(text)).filter(d => !had.includes(d)) });
      continue;
    }
    if (!new RegExp(spec.shapes.recordPath).test(c.path)) continue;
    const head = readHead(text);
    if (!head) continue;
    const before = c.status === 'M' && parent ? (readHead(was) ?? {}) : undefined;
    const r = readRecord(spec, c.path, head, before, isOld(c.path, effectiveDay));
    readings.push({ ...r, basis: hasDecisionBasis(spec, r.project, splitFrontMatter(text).body) });
  }
  return { commit, readings, adrs };
}

/** What carries from the root to `start` (the prime, M3): the commits' readings, nothing written. */
export async function primeCarry(spec: LedgerSpec, git: ReconcileGit, start: string, effectiveDay: string | undefined): Promise<Carry> {
  let carry = emptyCarry();
  for (const commit of await git.firstParents(undefined, start)) carry = advanceCarry(await readMerge(spec, git, commit, effectiveDay), carry);
  return carry;
}

const freshState = (since: string): ReconcileState => ({ start: since, through: since, ...emptyCarry(), marks: [{ commit: since, seq: 0 }], alarms: {} });
const lastSeq = (events: readonly LedgerEvent[]) => events[events.length - 1]?.seq ?? 0;
const message = (e: unknown) => (e as Error).message;

/** The steps of a round, in order: main followed (the prime and a lost state rebuilt with it), the starts proposed again, the pull requests closed without a merge. */
type Step = 'main' | 'starts' | 'pulls';

export class Reconciler {
  private s: ReconcileState | undefined;
  private busy = false;
  /** The self-check being computed. */
  private checking: Promise<SelfCheck> | undefined;
  /** The step the round is at, and what it does there (the commit it reads, say), for the alarm of an error thrown. */
  private step: Step = 'main';
  private doing = '';
  /** The step whose error the alarm `unexpected` is (unknown after a restart). */
  private thrownIn: Step | undefined;
  /** What the round did so far, told also when an error ends it. */
  private moved = { reconciled: 0, closed: 0 };
  private readonly tables: TableReader;

  constructor(private readonly d: ReconcilerDeps) {
    this.s = d.state.load();
    if (!this.s && d.since) this.s = freshState(d.since);
    if (this.s) {
      this.s.marks ??= [{ commit: this.s.through, seq: 0 }];
      this.s.alarms ??= {};
      this.s.checkedBy ??= {};
      if (this.s.primed && this.s.restored === undefined) this.s.restored = true;
    }
    this.tables = new TableReader(d.git);
  }

  /** The state (a copy, without the primed carry), for status. */
  status(): Omit<ReconcileState, 'base'> | undefined {
    if (!this.s) return undefined;
    const { base: _base, ...rest } = this.s;
    return JSON.parse(JSON.stringify(rest)) as Omit<ReconcileState, 'base'>;
  }

  /**
   * HEAD.json's `reconciled_through` for an export that reaches `seq` (L3): the last commit whose
   * events are all at or below it; 0 before the reconciler starts; undefined while a fresh state is
   * not yet primed and rebuilt (the export keeps what it wrote last; N1, V3). Without `seq`, the last
   * commit reconciled. The export asks with growing seqs, so marks before the answer are let go.
   */
  reconciledThrough(seq?: number): string | number | undefined {
    const s = this.s;
    if (!s) return 0;
    if (seq === undefined) return s.through;
    if (!s.primed || !s.restored) return undefined;
    let events: readonly LedgerEvent[] | undefined;
    for (let i = s.marks.length - 1; i >= 0; i--) {
      const m = s.marks[i];
      if (m.seq === undefined && m.id !== undefined) {
        events ??= this.d.events();
        const found = events.find(e => e.id === m.id);
        if (found) {
          m.seq = found.seq;
          delete m.id;
        }
      }
      if (m.seq !== undefined && m.seq <= seq) {
        s.marks.splice(0, i);
        return m.commit;
      }
    }
    return 0;
  }

  /** Where a decision is recorded (DD-222, OD-D287): a record's path, an ADR's, or undefined. */
  recordedIn(decision: string): string | undefined {
    return this.s && Object.hasOwn(this.s.recorded, decision) ? this.s.recorded[decision] : undefined;
  }

  private save(): void {
    if (this.s) this.d.state.save(this.s);
  }

  private alarm(source: AlarmSource, code: string, reason: string): void {
    if (!this.s) return;
    const was = this.s.alarms[source];
    if (was?.code === code && was.reason === reason) return; // raised already: not logged again each round
    this.s.alarms[source] = { code, reason, at: this.d.now() };
    this.d.log?.(`ledger reconciler: ${JSON.stringify(code)} ${JSON.stringify(reason)}`);
    this.save();
  }

  private clear(source: AlarmSource): void {
    if (this.s?.alarms[source] === undefined) return;
    delete this.s.alarms[source];
    this.save();
  }

  /**
   * One round: the prime when not done, main, then the starts proposed again and the closed pull requests. One round at a
   * time. Never rejects: an error thrown in it is the alarm `unexpected` (DD-530).
   */
  async tick(): Promise<TickResult> {
    if (!this.s || this.busy) return { reconciled: 0, closed: 0 };
    this.busy = true;
    this.moved = { reconciled: 0, closed: 0 };
    this.step = 'main';
    try {
      if (!this.s.primed) {
        this.doing = 'the prime';
        if (this.d.imported && this.d.imported() === undefined) return { reconciled: 0, closed: 0, stopped: 'import' };
        if (!(await this.prime())) return { reconciled: 0, closed: 0, stopped: 'git' };
      }
      if (!this.s.restored) {
        this.doing = 'rebuilding the state';
        const stopped = await this.restore();
        if (stopped) return { reconciled: 0, closed: 0, stopped };
        this.passed();
      }
      this.doing = `main from ${this.s.through.slice(0, 8)}`;
      const r = await this.followMain();
      if (r.stopped) return r;
      this.passed();
      this.step = 'starts';
      this.doing = `the starts proposed again, on ${this.s.through.slice(0, 8)}`;
      await this.proposedStarts();
      this.step = 'pulls';
      this.doing = 'the pull requests closed without a merge';
      return { ...r, closed: await this.closedPulls() };
    } catch (e) {
      this.thrownIn = this.step;
      try {
        this.alarm('unexpected', 'unexpected', `${this.doing}: ${message(e)}`);
      } catch (x) {
        this.d.log?.(`ledger reconciler: the state with that alarm does not save: ${JSON.stringify(message(x))}`);
      }
      return { ...this.moved, stopped: 'unexpected' };
    } finally {
      this.busy = false;
    }
  }

  /**
   * The step under way went on, or through: the alarm of an error thrown in it before goes, once the state saves without
   * it. Not before: raised again each round, it would be logged each time. One of another step stands.
   */
  private passed(): void {
    const s = this.s!;
    const { unexpected, ...others } = s.alarms;
    if (!unexpected || (this.thrownIn ?? this.step) !== this.step) return;
    s.alarms = others;
    try {
      this.save();
    } catch {
      s.alarms.unexpected = unexpected;
    }
  }

  private async prime(): Promise<boolean> {
    const s = this.s!;
    // The import's held closes (DD-224) come with the prime; until the import is done, the first start waits.
    const imported = this.d.imported ? this.d.imported() : [];
    if (imported === undefined) return false;
    let carry: Carry;
    try {
      // The clone may not hold the start yet (a fresh clone, an import merged after its last fetch).
      if (!(await this.d.git.has(s.start))) await this.d.git.fetch();
      carry = await primeCarry(this.d.spec(), this.d.git, s.start, this.d.effectiveDay());
    } catch (e) {
      this.alarm('git', 'git', `the prime (the root to ${s.start.slice(0, 8)}): ${message(e)}`);
      return false;
    }
    carry.held = [...carry.held, ...imported.map(h => ({ ...h, values: { ...h.values } }))];
    Object.assign(s, copyCarry(carry), { base: carry, primed: true });
    this.clear('git');
    this.save();
    return true;
  }

  /**
   * After the prime of a fresh state: when the ledger holds this reconciler's events already (the
   * state lost), the state is rebuilt as `recompute` computes it, writing nothing, from the start to
   * the last commit of main's first-parent history whose events the ledger holds: each commit on the
   * ledger as it was before that commit's first event, giving the carry (the held closes and the
   * batches that checked included) and the marks; reconciling goes on after that commit (N1).
   * Events of commits not on that history (main rewritten, another start) stop it: `state-lost`.
   */
  private async restore(): Promise<string | undefined> {
    const s = this.s!;
    // The ledger as the server holds it: read through the agent, which syncs its mirror first.
    let events: readonly LedgerEvent[] = [];
    const read = await this.d.write(evs => ((events = evs), []));
    if (read === 'busy') return 'busy';
    const ours = new Set<string>();
    for (const e of events) {
      const m = COMMIT_ID.exec(String(e.id ?? ''));
      if (m) ours.add(m[1]);
    }
    let rebuilt: Awaited<ReturnType<typeof recomputeState>> | undefined;
    let through = s.start;
    try {
      if (ours.size > 0) {
        // main as the remote has it now (the clone may be behind)
        const remote = await this.d.git.remoteMain();
        let head = await this.d.git.head();
        if (head !== remote) {
          await this.d.git.fetch();
          head = await this.d.git.head();
        }
        const commits = await this.d.git.firstParents(s.start, head);
        const found = { commits, missing: [...ours].filter(h => !commits.some(c => c.startsWith(h))) };
        if (found.missing.length > 0) {
          this.alarm('main', 'state-lost', `the ledger holds the reconciler's events of ${found.missing.length} commit(s) not on main's first-parent history after ${s.start.slice(0, 8)} (main rewritten, or another start), e.g. ${found.missing[0]}: the state is not rebuilt`);
          return 'state-lost';
        }
        through = [...found.commits].reverse().find(c => ours.has(c.slice(0, 12)))!;
        rebuilt = await recomputeState({
          spec: this.d.spec(), git: this.d.git, events, planAt: (c, st, ev) => this.d.planAt(c, st, ev), planReady: this.d.planReady ? (c, t) => this.d.planReady!(c, t) : undefined, findingsAt: st => this.d.findingsAt(st),
          effectiveDay: this.d.effectiveDay(), start: s.start, through, base: s.base, tables: this.tables,
        });
      }
    } catch (e) {
      this.alarm('git', 'git', `rebuilding the state: ${message(e)}`);
      return 'git';
    }
    if (rebuilt?.hold) {
      this.alarm('main', rebuilt.hold.code, rebuilt.hold.reason);
      return rebuilt.hold.code;
    }
    if (rebuilt) {
      Object.assign(s, copyCarry(rebuilt.carry), { through, marks: rebuilt.marks.slice(-MARKS) });
      this.d.log?.(`ledger reconciler: the state rebuilt from the ledger up to ${through.slice(0, 8)}`);
      if (rebuilt.problems.length > 0) {
        s.check = { at: this.d.now(), ok: false, problems: rebuilt.problems.slice(0, 20) };
        this.alarm('self-check', 'self-check', `${rebuilt.problems.length} difference(s); first: ${rebuilt.problems[0]}`);
      }
    }
    s.restored = true;
    this.clear('git');
    this.save();
    return undefined;
  }

  private async followMain(): Promise<TickResult> {
    const s = this.s!;
    const spec = this.d.spec();
    let head: string;
    let commits: string[];
    try {
      const remote = await this.d.git.remoteMain();
      if (remote === s.through) {
        this.clear('git');
        return { reconciled: 0, closed: 0 };
      }
      head = await this.d.git.head();
      if (head !== remote) {
        await this.d.git.fetch();
        head = await this.d.git.head();
      }
      if (!(await this.d.git.isAncestor(s.through, head))) {
        this.clear('git');
        this.alarm('main', 'main-rewritten', `${s.through.slice(0, 8)}, the last commit reconciled, is not on main (${head.slice(0, 8)}) any more: main was rewritten, and the reconciler stays there`);
        return { reconciled: 0, closed: 0, stopped: 'main-rewritten' };
      }
      commits = await this.d.git.firstParents(s.through, head);
    } catch (e) {
      this.alarm('git', 'git', message(e));
      return { reconciled: 0, closed: 0, stopped: 'git' };
    }
    let n = 0;
    for (const commit of commits) {
      this.doing = commit.slice(0, 8);
      // One commit at a time with the import's mirror (koine/0.3/A05/T02, review 1 M1): the main group
      // the shadow period's effective criteria are read from must hold the commits before this one. The
      // mirror is ahead only after both states were rebuilt from the ledger (a commit the mirror wrote
      // and the reconciler did not): it holds them too.
      if (this.d.mirroredThrough) {
        const m = this.d.mirroredThrough();
        let behind = m === undefined;
        if (m !== undefined && m !== s.through) {
          try {
            behind = !(await this.d.git.isAncestor(s.through, m));
          } catch (e) {
            this.alarm('git', 'git', `${commit.slice(0, 8)}: ${message(e)}`);
            return { reconciled: n, closed: 0, stopped: 'git' };
          }
        }
        if (behind) {
          this.clear('git');
          return { reconciled: n, closed: 0, stopped: 'mirror' };
        }
      }
      let input: MergeInput;
      try {
        input = await readMerge(spec, this.d.git, commit, this.d.effectiveDay());
      } catch (e) {
        this.alarm('git', 'git', `${commit.slice(0, 8)}: ${message(e)}`);
        return { reconciled: n, closed: 0, stopped: 'git' };
      }
      let table: CommitTable;
      try {
        table = await this.tables.at(commit);
      } catch (e) {
        if (!(e instanceof EffectivityTableError)) {
          // A read of git that failed: the table is read again at the next round (koine/0.3/A05/T08 D2).
          this.alarm('git', 'git', `${commit.slice(0, 8)}: the effectivity table on its first parent: ${message(e)}`);
          return { reconciled: n, closed: 0, stopped: 'git' };
        }
        this.alarm('main', 'effectivity', `${commit.slice(0, 8)}: the effectivity table on its first parent does not read: ${message(e)}`);
        return { reconciled: n, closed: 0, stopped: 'effectivity' };
      }
      try {
        await this.d.planReady?.(commit, table);
      } catch (e) {
        this.alarm('git', 'git', `${commit.slice(0, 8)}: the plan does not read: ${message(e)}`);
        return { reconciled: n, closed: 0, stopped: 'git' };
      }
      let carry: Carry | undefined;
      let held: { code: string; reason: string } | undefined;
      const out = await this.d.write((events, kept) => {
        // The agent's kept projection of these events when it is under this spec (DD-217); else a replay.
        const k = kept?.spec === spec ? kept : undefined;
        const state = k ? k.state : replay(spec, events);
        const d = decideMerge({ spec, pending: pendingClaims(events), state, table, plan: this.d.planAt(commit, state, k ? () => k.index() : events), findings: this.d.findingsAt(state) }, input, s);
        if (d.kind === 'hold') {
          held = d;
          return undefined;
        }
        carry = d.carry;
        return d.drafts;
      });
      if (out === 'busy') return { reconciled: n, closed: 0, stopped: 'busy' };
      if (out === 'held') {
        this.alarm('main', held!.code, held!.reason);
        return { reconciled: n, closed: 0, stopped: held!.code };
      }
      const refused = out.find(o => o.status === 'refused');
      if (refused) {
        this.alarm('main', refused.code ?? 'refused', `${commit.slice(0, 8)}: ${refused.reason ?? ''}`);
        return { reconciled: n, closed: 0, stopped: 'refused' };
      }
      // Every event of the commit stored and read back, or skipped (runInternal answers `busy` for one queued, DD-404):
      // the mark is the seq they reach.
      const mark: Mark = { commit, seq: lastSeq(this.d.events()) };
      Object.assign(s, carry!, { through: commit });
      s.marks.push(mark);
      if (s.marks.length > MARKS) s.marks.splice(0, s.marks.length - MARKS);
      delete s.alarms.main;
      this.moved.reconciled = ++n;
      this.save();
      this.passed();
    }
    this.clear('git');
    return { reconciled: n, closed: 0 };
  }

  /**
   * The starts pending on a record main holds already (DD-498): proposed again after the guard rejected them when the
   * record merged (the task pushed out of its slot meanwhile, a dependency not COMPLETE). Of a project whose row reads
   * 台账 on the last commit reconciled (the table the next commit is judged on), a start its record claims, where it
   * merged and on main now, is judged by the guard of that merge, on the plan at that commit and the ledger when it is
   * written: confirmed, the merge its evidence, or left pending without an event (refused, or not known yet). One write
   * for each, so that a second is judged on the ledger the first left; one refused is the alarm, and the rest are
   * still judged. The agent's `busy` leaves it to the next round.
   */
  private async proposedStarts(): Promise<void> {
    const s = this.s!;
    const spec = this.d.spec();
    const events = this.d.events();
    const merges = (record: string) => events.filter(e => e.type === 'record.merged' && e.subject === record).map(e => String(e.payload.commit));
    const waiting = [...pendingClaims(events).values()].filter(p => p.group === 'main' && p.claim === 'start' && merges(p.record).length > 0).sort((a, b) => a.seq - b.seq);
    const starts: { pending: Pending; commit: string; dependenciesOnly: boolean }[] = [];
    try {
      const table = waiting.length > 0 ? await this.tables.on(s.through) : NO_TABLE;
      for (const p of waiting) {
        if (!inRange(spec, table, p.subject) || table.effectivity(p.project) !== '台账') continue;
        if (!startsTask(readHead(await this.d.git.show(s.through, p.record)), p.subject)) continue;
        // The evidence: the first merge of the record whose head claims the start.
        for (const commit of merges(p.record)) {
          const head = readHead(await this.d.git.show(commit, p.record));
          if (!startsTask(head, p.subject)) continue;
          starts.push({ pending: p, commit, dependenciesOnly: head?.kind === 'single' || convertedAt(events, commit, p) });
          break;
        }
      }
      if (starts.length > 0) await this.d.planReady?.(s.through, table);
    } catch (e) {
      this.alarm('starts', e instanceof EffectivityTableError ? 'effectivity' : 'git', `the starts proposed again, on ${s.through.slice(0, 8)}: ${message(e)}`);
      return;
    }
    let clear = true;
    for (const { pending: p, commit, dependenciesOnly } of starts) {
      const out = await this.d.write((evs, kept) => {
        const k = kept?.spec === spec ? kept : undefined;
        const state = k ? k.state : replay(spec, evs);
        // Still pending. A task another record started meanwhile is judged alike, as a second start record is when it
        // merges: left out, its claim would stay pending until the task closes.
        const now = [...pendingClaims(evs).values()].some(q => q.group === 'main' && q.claim === 'start' && q.subject === p.subject && q.record === p.record);
        if (!now) return [];
        if (startGuard(this.d.planAt(s.through, state, k ? () => k.index() : evs), p.subject, { dependenciesOnly })) return [];
        return draftIds('rc-start', [{ type: 'claim.confirm', project: p.project, subject: p.subject, mode: 'ledger', payload: { claim: 'start', record: p.record, values: {}, commit } }]);
      });
      if (out === 'busy' || out === 'held') return;
      const refused = out.find(o => o.status === 'refused');
      if (refused) {
        this.alarm('starts', refused.code ?? 'refused', `the start of ${p.subject} proposed again on ${p.record}: ${refused.reason ?? ''}`);
        clear = false;
      }
    }
    if (clear) this.clear('starts');
    this.passed();
  }

  /** Pending claims of records changed by pull requests closed without a merge: rejected (inventory row 7). */
  private async closedPulls(): Promise<number> {
    const s = this.s!;
    const pulls = this.d.pulls;
    if (!pulls) return 0;
    if (s.pullsAfter !== undefined && this.d.now() < s.pullsAfter) return 0;
    const waitOr = (e: unknown, what: string): number => {
      if (e instanceof RateLimited) {
        s.pullsAfter = e.until(this.d.now());
        this.d.log?.(`ledger reconciler: ${e.message}; asking again after ${s.pullsAfter}`);
        this.save();
      } else {
        this.alarm('github', 'github', `${what}: ${message(e)}`);
      }
      return 0;
    };
    if (s.closedAt === undefined) {
      // From the start's time: pull requests closed before the import are the import's.
      try {
        s.closedAt = await this.d.git.commitTime(s.start);
      } catch (e) {
        this.alarm('git', 'git', message(e));
        return 0;
      }
      s.closedDone = [];
      this.save();
    }
    let closed;
    try {
      closed = await pulls.closedUnmerged(s.closedAt);
    } catch (e) {
      return waitOr(e, 'closed pull requests');
    }
    delete s.pullsAfter;
    this.clear('github');
    let open: Set<string> | undefined;
    let n = 0;
    for (const pr of closed) {
      if (pr.closedAt < s.closedAt! || (pr.closedAt === s.closedAt && (s.closedDone ?? []).includes(pr.number))) continue;
      this.doing = `koine#${pr.number}, closed without a merge`;
      // The candidates come from the ledger as the agent reads it now; the open pull requests' files
      // are asked for only when there is a candidate, then the round is computed again.
      for (;;) {
        let needOpen = false;
        const out = await this.d.write(events => {
          const drafts: Omit<ReconcileDraft, 'id'>[] = [];
          for (const p of pendingClaims(events).values()) {
            if (!pr.files.includes(p.record) || p.at === '' || p.at >= pr.closedAt) continue;
            if (open === undefined) {
              needOpen = true;
              return undefined;
            }
            if (open.has(p.record)) continue;
            drafts.push(closedReject(p, pr.number));
          }
          return draftIds(`rc-pr${pr.number}`, drafts);
        });
        if (out === 'held' && needOpen) {
          try {
            open = await pulls.openFiles();
          } catch (e) {
            return n + waitOr(e, 'open pull requests');
          }
          continue;
        }
        if (out === 'busy' || out === 'held') return n;
        const refused = out.find(o => o.status === 'refused');
        if (refused) {
          this.alarm('github', refused.code ?? 'refused', `koine#${pr.number}: ${refused.reason ?? ''}`);
          return n;
        }
        break;
      }
      if (pr.closedAt !== s.closedAt) {
        s.closedAt = pr.closedAt;
        s.closedDone = [];
      }
      (s.closedDone ??= []).push(pr.number);
      this.moved.closed = ++n;
      this.save();
    }
    this.passed();
    return n;
  }

  /**
   * The hourly check (inventory row 15): the claims computed again from main, from the start (with the
   * primed carry) to the last commit reconciled, compared with the ledger's. Problems are an error in
   * the log and the status; the project session registers a DD. A read of git that fails, the plan's
   * included, is no problem: `notComputed` says which commit and why, with the alarm `not-computed`
   * (koine/0.3/A05/T08 D2, koine/0.3/A05/T09 D3). One at a time: asked for while one is computed, it is that one,
   * which may take over an hour as main grows (koine/0.4/A00/T00 D6).
   */
  selfCheck(): Promise<SelfCheck> {
    return (this.checking ??= this.computeAgain().finally(() => (this.checking = undefined)));
  }

  private async computeAgain(): Promise<SelfCheck> {
    const s = this.s;
    if (!s || !s.primed) return { ok: true, problems: [] };
    let problems: string[];
    try {
      const plans = this.d.check ?? this.d;
      problems = await recompute({
        spec: this.d.spec(), git: this.d.git, events: this.d.events(), planAt: (c, st, ev) => plans.planAt(c, st, ev), planReady: plans.planReady ? (c, t) => plans.planReady!(c, t) : undefined, findingsAt: st => this.d.findingsAt(st),
        effectiveDay: this.d.effectiveDay(), start: s.start, through: s.through, base: s.base, tables: this.tables,
      });
    } catch (e) {
      // A read of main that failed (DD-430): nothing is compared, so no difference is told; computed again at the next hour.
      const notComputed = `the claims cannot be computed again from ${s.start.slice(0, 8)} to ${s.through.slice(0, 8)}: ${message(e)}`;
      s.check = { at: this.d.now(), ok: false, problems: [], notComputed };
      this.alarm('self-check', 'not-computed', notComputed);
      this.save();
      return { ok: false, problems: [], notComputed };
    }
    s.check = { at: this.d.now(), ok: problems.length === 0, problems: problems.slice(0, 20) };
    if (problems.length > 0) this.alarm('self-check', 'self-check', `${problems.length} difference(s); first: ${problems[0]}`);
    else delete s.alarms['self-check'];
    // Each time: the alarm saves only when it is new, and the check's time is the last one's (DD-454).
    this.save();
    return { ok: problems.length === 0, problems };
  }
}

/**
 * Whether `commit` merged the start record `p.record` as converted from a single record (ADR-0083 decision 9): it
 * rejected the task's start on a single record's path in the same directory (decide.ts, `convertedFrom`).
 */
const convertedAt = (events: readonly LedgerEvent[], commit: string, p: Pending): boolean => events.some(e =>
  e.type === 'claim.reject' && e.subject === p.subject && e.payload.claim === 'start' && String(e.id).startsWith(`rc-${commit.slice(0, 12)}-`) && sameDirectory(String(e.payload.record), p.record));

/** The rejection of a pending claim whose pull request closed without a merge. */
function closedReject(p: Pending, number: number): Omit<ReconcileDraft, 'id'> {
  return {
    type: 'claim.reject', project: p.project, subject: p.subject, mode: p.group === 'shadow' ? 'shadow' : 'ledger',
    payload: { claim: p.claim, record: p.record, values: p.values, reason: closedWithoutMergeReason(`koine#${number}`) },
  };
}

export interface RecomputeInput {
  spec: LedgerSpec;
  git: ReconcileGit;
  events: readonly LedgerEvent[];
  planAt(commit: string, state: Projection, events?: IndexSource): ReconcilePlan;
  planReady?(commit: string, table: CommitTable): Promise<unknown>;
  findingsAt(state: Projection): FindingView;
  effectiveDay: string | undefined;
  start: string;
  through: string;
  /** The carry at `start` (the prime); empty when not given. */
  base?: Carry;
  tables?: TableReader;
}

const comparable = (e: { type: string; project: string; subject: string; mode: string; payload: unknown }) =>
  jcs({ type: e.type, project: e.project, subject: e.subject, mode: e.mode, payload: e.payload });

/**
 * The reconciler's events computed again from main (start, through], each commit's on the ledger as it
 * was before that commit's first event, and compared with the events the ledger holds for the commit
 * (their ids carry it). The projection and the pending claims are kept as the events go (L8). The
 * pull-request rejections are not from main and are not compared, nor are the starts proposed again
 * (`proposedStarts`), which no commit gives. Returns the differences.
 */
export async function recompute(r: RecomputeInput): Promise<string[]> {
  return (await recomputeState(r)).problems;
}

/**
 * recompute, also giving what it computed: the carry after `through` and the marks (each commit and
 * the seq its events reach; one without events, its predecessor's), from which a lost state is rebuilt
 * (N1); `hold` when a commit cannot be computed again.
 */
export async function recomputeState(r: RecomputeInput): Promise<{ problems: string[]; carry: Carry; marks: Mark[]; hold?: { code: string; reason: string } }> {
  const problems: string[] = [];
  const tables = r.tables ?? new TableReader(r.git);
  let carry = r.base ? copyCarry(r.base) : emptyCarry();
  const marks: Mark[] = [{ commit: r.start, seq: 0 }];
  const commits = await r.git.firstParents(r.start, r.through);
  const byCommit = new Map<string, LedgerEvent[]>();
  for (const e of r.events) {
    const m = COMMIT_ID.exec(String(e.id ?? ''));
    if (m) byCommit.set(m[1], [...(byCommit.get(m[1]) ?? []), e]);
  }
  const state = emptyProjection();
  // The index beside the state, kept as the events are applied (DD-217; batch 1's review low 2): the
  // plan of each commit reads it, not a copy of the events up to there.
  const index = new FactsIndexer(r.spec);
  const pending = new Map<string, Pending>();
  let next = 0;
  for (const [i, commit] of commits.entries()) {
    const actual = byCommit.get(commit.slice(0, 12)) ?? [];
    const firstSeq = actual.length > 0 ? actual[0].seq : nextSeqAfter(r.events, byCommit, commits.slice(i + 1));
    while (next < r.events.length && r.events[next].seq < firstSeq) {
      applyEvent(r.spec, state, r.events[next]);
      index.add(r.events[next]);
      applyPending(pending, r.events[next]);
      next++;
    }
    let input: MergeInput;
    let table: CommitTable;
    try {
      input = await readMerge(r.spec, r.git, commit, r.effectiveDay);
      table = await tables.at(commit);
      await r.planReady?.(commit, table);
    } catch (e) {
      // A read that failed (koine/0.3/A05/T08 D2): the commit it stops at, for the self-check and the review.
      throw new Error(`${commit.slice(0, 8)}: ${message(e)}`, { cause: e });
    }
    const d = decideMerge({ spec: r.spec, pending, state, table, plan: r.planAt(commit, state, () => index.index()), findings: r.findingsAt(state) }, input, carry);
    if (d.kind === 'hold') {
      problems.push(`${commit.slice(0, 8)}: cannot be computed again (${d.code}: ${d.reason})`);
      return { problems, carry, marks, hold: { code: d.code, reason: d.reason } };
    }
    carry = d.carry;
    marks.push({ commit, seq: actual.length > 0 ? actual[actual.length - 1].seq : marks[marks.length - 1].seq });
    const want = d.drafts.map(comparable);
    const got = actual.map(e => comparable(e));
    for (let k = 0; k < Math.max(want.length, got.length); k++) {
      if (want[k] !== got[k]) {
        problems.push(`${commit.slice(0, 8)} event ${k + 1}: the ledger holds ${got[k] ?? 'nothing'}, main gives ${want[k] ?? 'nothing'}`);
        break;
      }
    }
  }
  return { problems, carry, marks };
}

/** For a commit that wrote nothing: the seq of a later commit's first event, else after the last event. */
function nextSeqAfter(events: readonly LedgerEvent[], byCommit: Map<string, LedgerEvent[]>, later: string[]): number {
  for (const c of later) {
    const first = byCommit.get(c.slice(0, 12))?.[0];
    if (first) return first.seq;
  }
  return lastSeq(events) + 1;
}
