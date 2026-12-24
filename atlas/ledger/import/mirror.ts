// The import and the continuous mirror in the ledger agent (koine/0.3/A05/T02 D1 and D2; ADR-0076
// decisions 11 and 13; koine's docs/governance/metadata.md, 三种模式 and 编号与租约). It runs in the
// agent's process, in turn with the reconciler (ledger/agent/main.ts, `alternate`: 设计定, the mirror
// follows the reconciler's poll of main), on the agent's koine clone, and writes through the agent
// (Agent.runInternal): genesis facts and the importer's claims `source: importer`, the replay of the
// records `source: reconciler`, all `derived`.
//
// - The import: at the reconciler's start commit (`reconcile.since`, the import pull request's merge,
//   which adds the projects' rows to the effectivity table as 影子), every project with a row on that
//   commit is imported whole (importer.ts). Its held closes (DD-224) are what the reconciler reads
//   into `held` at its first start; it waits until the import is written.
// - The mirror: after that, each first-parent commit of main up to the last one the reconciler
//   reconciled (never ahead of it) is imported again for each project whose row on the commit's first
//   parent reads 影子 or 已回退 (已回退 同 影子, inventory no 27), and only what differs is written
//   (write.ts): the facts that changed, the replay of that commit's records, each prefix's floor when it
//   rose (inventory no 24). A project whose row reads 台账 there is not mirrored (no 25): its records are
//   the reconciler's, in ledger mode. A project whose row first appears on a commit as 影子 is imported whole
//   at that commit; cut short there (the agent's `busy`, DD-404), it is written whole at a later round, the
//   ledger holding its facts of that commit only (`write`).
// - The cutover pull request's merge commit still reads 影子 on its first parent, so it is imported
//   again (with the numbers it registers in git) before the `cutover` event, whose guard asks
//   `mirrored` (no 26; ledger-review-notes.tsv row 6). Its status page is the pointer page there, so
//   only the floors and the replay of its records are read for that project, not the page's tables
//   and intros: their facts stay as mirrored on the first parent, none `removed` (DD-264).
// - A project founded on the ledger (its row first appears on a commit and reads 台账; OD-D676, koine/0.4/A05/T02)
//   has nothing to import: the mirror notes the commit (`founded`) and writes nothing, and its `cutover` names it.
// - The rollback pull request's merge commit reads 台账 on its first parent and 已回退 on itself: the
//   page it renders back is read there as the import reads it and what differs is written, so the
//   rendered page does not stay at the facts of the cutover until the next commit; its records are the
//   reconciler's (in ledger mode, by the first parent's row), not replayed here (DD-264).
//   Both readings take the change of the table's row and the change of the page in one first-parent
//   commit: the cutover and the rollback pull requests are merged with a merge commit or squashed. Merged
//   by rebase or fast-forward, the two can land on different commits, and one that reads the pointer page
//   as the project's page writes its facts `removed` (a cutover's page before its row; a rollback's row
//   before its page, written back on the next commit) (batch 5 review 1 M2: DD-271, OD-D346;
//   koine/0.3/C01/T00 writes the merge method into the cutover and rollback steps).
// - The mirror and the reconciler go one commit at a time (`alternate`, review 1 M1): the reconciler
//   takes a commit only once the mirror holds the one before it (`through`), so the shadow period's
//   effective criteria, read from both groups (decide.ts), never miss a reopen the mirror has yet to
//   write.
// - The state lost (import.json gone) while the ledger holds the import: rebuilt from the ledger and
//   main (`rebuild`, review 1 M2), so the reconciler's own rebuild goes on. An import cut short (the
//   agent stopped, a draft refused) is written whole first, and a commit after it the mirror wrote
//   part of stops it with `state-lost` (verification 1 N1).
// - main rewritten under the last commit mirrored stops it with `main-rewritten` (verification 1 N4).
// A commit the import or the replay cannot decide (the plan view does not know) holds the mirror there,
// with the alarm, and nothing of that commit is written.
// - A read of git that fails (git.ts, tree.ts or the plan's; the first import and the rebuild included) holds
//   the mirror there too, nothing of that commit written, with the alarm `git` and the commit and the error in
//   it (koine/0.3/A05/T09 D4; DD-455): the next round reads it again, and the alarm goes as every other one
//   does, when a commit is mirrored or the import or the rebuilt state is written.
// - Any other error thrown in a round holds it the same way (koine/0.4/A00/T00 D4; DD-471): the alarm is
//   `effectivity` for an effectivity table that does not read, the reconciler's own code, else `unexpected`. One
//   thrown while a write's events are computed leaves none of them written; one thrown while they are sent may
//   leave a part, and the next round writes the rest, skipping what is stored.
// - Each commit it follows starts from the projection the agent keeps of the stored events (DD-242: the
//   `Kept` its write hands the computation, under the same spec), a copy of it, as the reconciler reads it
//   (DD-217), not from a replay of the whole ledger; without it (another writer, another spec) a replay.
// - The answer files (koine/0.3/A05/T03 D1; answers.ts): the directories of the agent's config
//   (`import.answers`) are read again at each commit imported or followed, as the import reads them, so
//   a decision's answer file corrected since is written with the next commit followed. They are not in
//   git, so the rebuild does not compare a decision.row's two items from them (write.ts `answersAside`,
//   `asideId`): a file corrected since does not stop it with `state-lost`. An entry of them that may hold an
//   answer and is not read (a directory that does not list, a file that does not read, answers.ts
//   `notRead`) holds the commit with the alarm `answers-unread`, nothing written, and the directories are
//   read again at the next round: a fill is not written from what may not be the latest file.

import type { Kept, Outcome } from '../agent/agent.ts';
import type { IndexSource } from '../../shared/ledger/facts.ts';
import { applyEvent, cloneProjection, replay, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { copyCarry, decideMerge, emptyCarry, type Carry, type CommitTable, type Held, type MergeInput, type ReconcilePlan } from '../reconcile/decide.ts';
import { GitReadError, type ReconcileGit } from '../reconcile/git.ts';
import { EffectivityTableError, readMerge, TableReader } from '../reconcile/reconcile.ts';
import { answerInput, notRead, type AnswerInput, type AnswerSource } from './answers.ts';
import { factsAt, importAt, readAt, type Confirmed, type ImportRead, type ImportResult } from './importer.ts';
import { BlobCache, GitTree } from './tree.ts';
import { asideId, importDrafts, type WriteDraft } from './write.ts';

export interface MirrorState {
  /** The import's commit (the reconciler's start). */
  start: string;
  /** Each imported project and the commit it was imported whole at. */
  imported: Record<string, string>;
  /** The last commit mirrored. */
  through: string;
  /** Each project and the last commit it was imported (again) at. */
  last: Record<string, string>;
  /** Each project founded on the ledger and never imported, and the commit its row first appeared at (`founded`); none: absent. */
  founded?: Record<string, string>;
  /** The closes the first import found held (DD-224), for the reconciler. */
  held: Held[];
  /** The replay's carry (`derived`), as the mirror goes on. */
  carry: Carry;
  alarm?: { code: string; reason: string; at: string };
}

export interface MirrorDeps {
  spec(): LedgerSpec;
  /** The agent's koine clone. */
  repo: string;
  git: ReconcileGit;
  /**
   * Sign and post computed drafts in turn with the sessions (Agent.runInternal, `importer`); `kept`: the
   * projection the agent keeps of the same events (DD-217), whose copy a followed commit starts from (DD-242).
   */
  write(compute: (events: readonly LedgerEvent[], kept?: Kept) => WriteDraft[] | undefined): Promise<'busy' | 'held' | Outcome[]>;
  /** The plan view at a commit (koine/0.3/A03/T01: ledger/plan.ts, after `planReady`). */
  planAt(commit: string, state: Projection, events?: IndexSource): ReconcilePlan;
  /** Read the plan at a commit before planAt is asked about it; absent: planAt needs nothing read. */
  planReady?(commit: string, table?: CommitTable): Promise<unknown>;
  effectiveDay(): string | undefined;
  state: { load(): MirrorState | undefined; save(s: MirrorState): void };
  /** The import's commit: the reconciler's start (`reconcile.since`). */
  since: string;
  /** The last commit the reconciler reconciled; the mirror does not go past it. */
  target(): string | undefined;
  /** Values the projects confirmed for the candidate table (importer.ts, CONFIRMED_FIELDS). */
  confirmed?(): readonly Confirmed[];
  /** The directories of answer files (the agent's `import`; answers.ts), read at each commit; none: none read. */
  answers?: AnswerSource;
  now(): string;
  log?(m: string): void;
}

/** The alarm of an answer file that may hold an answer and is not read (answers.ts `notRead`): the commit is held, nothing written. */
export const ANSWERS_UNREAD = 'answers-unread';

/** The alarm of an error thrown in a round that has no alarm of its own (DD-471). */
export const UNEXPECTED = 'unexpected';

export interface MirrorTick { imported: string[]; mirrored: number; stopped?: string; rebuilt?: boolean }

/** A reconciler round, as `alternate` reads it (ledger/reconcile/reconcile.ts, TickResult). */
interface ReconcilerRound { reconciled: number; closed: number; stopped?: string }

/**
 * The agent's round (ledger/agent/main.ts; review 1 M1): the mirror and the reconciler in turn until
 * neither moves. The reconciler takes a commit only once the mirror holds the one before it
 * (`mirroredThrough`), and the mirror never goes past the reconciler, so they go one commit at a time
 * and the main group the shadow period's effective criteria read always holds the commits before.
 */
export async function alternate(mirror: { tick(): Promise<MirrorTick> }, reconciler: { tick(): Promise<ReconcilerRound> }, limit = 100_000): Promise<void> {
  for (let i = 0; i < limit; i++) {
    const m = await mirror.tick();
    const r = await reconciler.tick();
    if (m.imported.length === 0 && m.mirrored === 0 && !m.rebuilt && r.reconciled === 0 && r.closed === 0) return;
  }
}

/** The commit a mirror or import event id names (`ig-`, `im-`, `ic-` and its commit's first 12 hex digits). */
const IMPORT_ID = /^(?:ig|im|ic)-([0-9a-f]{12})-/;

/** The drafts as events on the ledger after `events` (seq going on), to compute what follows them. */
const appended = (events: readonly LedgerEvent[], drafts: readonly WriteDraft[]): LedgerEvent[] => {
  let seq = events.length > 0 ? events[events.length - 1].seq : 0;
  return [...events, ...drafts.map(d => ({ ...d, seq: ++seq }) as unknown as LedgerEvent)];
};

/**
 * What the mirror writes at a commit for the projects it follows there, on the ledger `events` as it
 * is, writing nothing: the commit's records replayed (`derived`), then the pages read on the result.
 * The confirmed waits of IN PROGRESS rows are not written again (not the import commit; verification 1 N2).
 * `kept`: the projection of `events` the agent keeps, under `spec` (DD-242): the computation starts from
 * a copy of it (the records' events are applied to the copy; the agent's own is left as it is), else
 * from a replay of `events`. Both give the same drafts, byte for byte. `unread`: the projects cut over at
 * the commit (`readHere`'s `cutover`, DD-264), whose pages are not read: only their floors are compared,
 * nothing of theirs is removed. `answers`: the answer files read for this commit (answers.ts); `aside`: the
 * rebuild's comparison, a decision.row's two items from them aside (write.ts `answersAside`).
 */
export function followDrafts(
  spec: LedgerSpec, commit: string, read: ImportRead, input: MergeInput, parent: CommitTable, plan: (state: Projection) => ReconcilePlan,
  events: readonly LedgerEvent[], carry: Carry, confirmed: readonly Confirmed[], kept?: Projection, unread: readonly string[] = [],
  answers?: AnswerInput, aside = false,
): { hold: { code: string; reason: string } } | { drafts: WriteDraft[]; carry: Carry } {
  // The projects cut over at this commit (DD-264): their pages are not read, only their floors.
  if (unread.length > 0) {
    const skip = new Set(read.projects.filter(p => unread.includes(p.project)).flatMap(p => [p.page, ...p.pages, ...p.closed]));
    read = { ...read, reads: new Map([...read.reads].filter(([path]) => !skip.has(path))) };
  }
  const state = kept ? cloneProjection(kept) : replay(spec, events);
  const d = decideMerge({ spec, pending: new Map(), state, table: parent, plan: plan(state), findings: { assignees: () => undefined }, derived: true }, input, carry);
  if (d.kind === 'hold') return { hold: { code: d.code, reason: d.reason } };
  const replayed = d.drafts.map(x => ({ ...x, id: x.id.replace(/^rc-/, 'im-'), source: 'reconciler' as const }));
  let seq = state.seq;
  for (const x of replayed) applyEvent(spec, state, { ...x, seq: ++seq } as unknown as LedgerEvent);
  const made = factsAt(spec, read, state, [...events, ...replayed], confirmed, d.carry.recorded, false, answers);
  // A close the importer closes is not held for a later confirmation as well (review 1 L1).
  const closed = new Set([
    ...events.filter(e => e.type === 'claim.confirm' && e.source === 'importer' && e.payload.claim === 'close').map(e => e.subject),
    ...made.claims.filter(c => c.claim === 'close').map(c => c.subject),
  ]);
  return {
    drafts: importDrafts({ spec, commit, projects: read.projects, facts: made.facts, replay: replayed, claims: made.claims, unread, answersAside: aside }, events),
    carry: { ...d.carry, held: d.carry.held.filter(h => !closed.has(h.subject)) },
  };
}

/** A table with only the rows the mirror follows (影子, 已回退). */
function shadowRows(t: CommitTable): CommitTable {
  const keep = (p: string) => t.effectivity(p) === '影子' || t.effectivity(p) === '已回退';
  return { effectivity: p => (keep(p) ? t.effectivity(p) : undefined), stage: p => (keep(p) ? t.stage(p) : undefined), projects: () => (t.projects?.() ?? []).filter(keep) };
}

/**
 * Which imported projects (`has`; not `fresh`, those imported whole at the commit) the mirror reads at a commit,
 * by the rows on its first parent (`parent`) and on itself (`own`), whole tables (DD-264):
 * - `follow`: the row on the first parent reads 影子 or 已回退: the commit's records replayed (`derived`), then
 *   the pages read;
 * - `cutover`: of `follow`, the row on the commit reads 台账 (the cutover pull request's merge): the page there
 *   is the pointer page, so only the floors are read, not the tables and intros (`followDrafts`' `unread`);
 * - `back`: the row on the first parent reads 台账 and on the commit 已回退 (the rollback pull request's
 *   merge): the page rendered back is read as the import reads it; the records are the reconciler's, not
 *   replayed (the first parent's row is not the mirror's).
 */
export function readHere(parent: CommitTable, own: CommitTable, has: (project: string) => boolean, fresh: readonly string[] = []): { follow: string[]; cutover: string[]; back: string[] } {
  const ours = (p: string) => has(p) && !fresh.includes(p);
  const follow = (shadowRows(parent).projects?.() ?? []).filter(ours);
  const cutover = follow.filter(p => own.effectivity(p) === '台账');
  const back = (parent.projects?.() ?? []).filter(p => ours(p) && parent.effectivity(p) === '台账' && own.effectivity(p) === '已回退');
  return { follow, cutover, back };
}

/**
 * The projects founded on the ledger as a commit leaves them (OD-D676), from those its first parent left (`was`):
 * one whose row first appears on the commit and reads 台账 there, none on the first parent (`parent`) and never
 * imported (`imported`), at this commit; one founded before, as long as its row goes on reading 台账. There is
 * nothing to import of it and nothing is written, no floor either: the founding pull request numbers its own from 01,
 * and the leases give those numbers after its merge. A founding taken back and merged again counts at the later commit;
 * a project whose row read 影子 first is imported, never founded.
 */
export function founded(was: Readonly<Record<string, string>>, commit: string, parent: CommitTable, own: CommitTable, imported: (project: string) => boolean): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of own.projects?.() ?? []) {
    if (own.effectivity(p) !== '台账' || imported(p)) continue;
    if (parent.effectivity(p) === undefined) out[p] = commit;
    else if (Object.hasOwn(was, p)) out[p] = was[p];
  }
  return out;
}

/** Merge a later import's carry into the mirror's (a project imported after the others). */
function mergeCarry(a: Carry, b: Carry): Carry {
  const c = copyCarry(a);
  const key = (h: Held) => `${h.commit}\u0000${h.record}\u0000${h.subject}`;
  const have = new Set(c.held.map(key));
  for (const h of b.held) if (!have.has(key(h))) c.held.push({ ...h, values: { ...h.values } });
  for (const [t, d] of Object.entries(b.denominators)) c.denominators[t] = { ...d, ...(c.denominators[t] ?? {}) };
  for (const [d, r] of Object.entries(b.recorded)) if (!Object.hasOwn(c.recorded, d)) c.recorded[d] = r;
  for (const [t, d] of Object.entries(b.checkedBy)) c.checkedBy[t] = { ...d, ...(c.checkedBy[t] ?? {}) };
  return c;
}

export class Mirror {
  private s: MirrorState | undefined;
  private busy = false;
  private readonly tables: TableReader;
  private readonly cache = new BlobCache();
  /** What the round reads now, for the alarm of an error thrown there. */
  private reading = '';

  constructor(private readonly d: MirrorDeps) {
    this.s = d.state.load();
    this.tables = new TableReader(d.git);
  }

  /** The held closes of the first import (DD-224); undefined until it is written. */
  held(): readonly Held[] | undefined {
    return this.s?.held;
  }

  /** The last commit mirrored (the reconciler's `mirroredThrough`, review 1 M1); undefined before the import. */
  through(): string | undefined {
    return this.s?.through;
  }

  /** The alarm the mirror stands at, if any (shown beside the reconciler's state: a stopped mirror holds it; verification 1 N5). */
  alarmNow(): MirrorState['alarm'] {
    return this.s?.alarm ?? this.early;
  }

  /** Whether the project was imported again at the commit, or founded there (the cutover's guard); undefined before the import. */
  mirrored(project: string, commit: string): boolean | undefined {
    if (!this.s) return undefined;
    return this.s.last[project] === commit || this.s.founded?.[project] === commit;
  }

  /** The state for the agent's `status` (without the carry; the held closes counted), or the alarm before the import. */
  status(): (Omit<MirrorState, 'carry' | 'held'> & { held: number }) | { alarm: MirrorState['alarm'] } | undefined {
    if (!this.s) return this.early ? { alarm: this.early } : undefined;
    const { carry: _c, held, ...rest } = this.s;
    return { ...(JSON.parse(JSON.stringify(rest)) as Omit<MirrorState, 'carry' | 'held'>), held: held.length };
  }

  /** The alarm raised before the first import is written (no state to keep it in yet). */
  private early: MirrorState['alarm'];

  private alarm(code: string, reason: string): void {
    const was = this.s?.alarm ?? this.early;
    if (was?.code === code && was.reason === reason) return; // raised already: not logged again each round
    this.d.log?.(`ledger import: ${JSON.stringify(code)} ${JSON.stringify(reason)}`);
    if (this.s) {
      this.s.alarm = { code, reason, at: this.d.now() };
      this.d.state.save(this.s);
    } else {
      this.early = { code, reason, at: this.d.now() };
    }
  }

  /**
   * Write a whole import's drafts (the findings' rows after the replay, write.ts `whole`; DD-384); the
   * outcome, or why not. A project the ledger already holds facts of
   * imported at another commit is not imported whole again (its facts would go back to that commit):
   * `state-lost` (the first import rebuilds the state instead, `rebuild`; this is the guard behind it),
   * unless `finish`: the same import at the same commit, cut short, written whole (the agent skips what it
   * holds). Facts of the project the ledger holds from this commit only (ids `ig-` and its first 12 hex
   * digits) are this import cut short before its state was saved (the agent's `busy` after a fact stored
   * and not read back, DD-404, or the agent stopped): it is written whole as `finish` writes it, so a
   * project whose row first appears on a commit the mirror follows does not stop the mirror there
   * (koine/0.3/A05/T06 batch 1, review 1 R1-1).
   */
  private async write(r: Pick<ImportResult, 'projects' | 'facts' | 'replay' | 'claims'>, commit: string, finish = false): Promise<string | undefined> {
    let again: string | undefined;
    const own = `ig-${commit.slice(0, 12)}-`;
    const out = await this.d.write(events => {
      again = finish ? undefined : r.projects.map(p => p.project)
        .find(p => events.some(e => e.type === 'genesis' && e.source === 'importer' && e.subject === p && !String(e.id ?? '').startsWith(own)));
      if (again !== undefined) return undefined;
      return importDrafts({ spec: this.d.spec(), commit, projects: r.projects, facts: r.facts, replay: r.replay, claims: r.claims, whole: true }, events);
    });
    if (out === 'busy') return 'busy';
    if (out === 'held') {
      this.alarm('state-lost', `the ledger holds facts of ${again} imported at another commit already: it is not imported whole again at ${commit.slice(0, 8)} (the import's state is lost)`);
      return 'state-lost';
    }
    const refused = out.find(o => o.status === 'refused');
    if (refused) {
      this.alarm(refused.code ?? 'refused', `${commit.slice(0, 8)}: ${refused.reason ?? ''}`);
      return 'refused';
    }
    return undefined;
  }

  private importAtCommit(commit: string, projects: readonly string[]): Promise<ImportResult> {
    return importAt({
      spec: this.d.spec(), tree: new GitTree(this.d.repo, commit, this.cache), git: this.d.git, projects, planAt: this.d.planAt, planReady: this.d.planReady,
      effectiveDay: this.d.effectiveDay, confirmed: this.d.confirmed?.(), answers: this.d.answers,
    });
  }

  private async importWhole(commit: string, projects: readonly string[], finish = false): Promise<ImportResult | string> {
    const r = await this.importAtCommit(commit, projects);
    if (r.hold) {
      this.alarm(r.hold.code, `the import at ${commit.slice(0, 8)}: ${r.hold.reason}`);
      return r.hold.code;
    }
    const missing = notRead(r.answers);
    if (missing) {
      this.alarm(ANSWERS_UNREAD, `the import at ${commit.slice(0, 8)}: ${missing}; nothing written, read again at the next round`);
      return ANSWERS_UNREAD;
    }
    const stopped = await this.write(r, commit, finish);
    return stopped ?? r;
  }

  /** The state of an import written whole at `since` (the first round, or an import cut short and finished). */
  private started(projects: readonly string[], r: ImportResult, verb: string): MirrorTick {
    this.s = {
      start: this.d.since, imported: Object.fromEntries(projects.map(p => [p, this.d.since])), through: this.d.since,
      last: Object.fromEntries(projects.map(p => [p, this.d.since])), held: r.held, carry: r.carry,
    };
    // An alarm raised before (the import held: an answer file not read) does not stand once it is written.
    this.early = undefined;
    this.d.state.save(this.s);
    this.d.log?.(`ledger import: ${projects.join(', ')} ${verb} at ${this.d.since.slice(0, 8)} (${r.facts.length} facts, ${r.replay.length} replayed events, ${r.claims.length} claims, ${r.candidates.length} candidates, ${r.held.length} held closes)`);
    return { imported: [...projects], mirrored: 0 };
  }

  /**
   * One round: the import when not done, then the commits up to the reconciler's. One round at a time. An error
   * thrown in it stops it with an alarm: `git` for a read of git that fails (koine/0.3/A05/T09 D4), `effectivity`
   * for a table that does not read, `unexpected` for any other (DD-471).
   */
  async tick(): Promise<MirrorTick> {
    if (this.busy) return { imported: [], mirrored: 0 };
    this.busy = true;
    const moved: MirrorTick = { imported: [], mirrored: 0 };
    try {
      if (!this.s) {
        this.reading = `the import at ${this.d.since.slice(0, 8)}`;
        if (!(await this.d.git.has(this.d.since))) await this.d.git.fetch();
        const table = shadowRows(await this.tables.on(this.d.since));
        const projects = table.projects?.() ?? [];
        if (projects.length === 0) {
          this.alarm('no-rows', `the effectivity table on ${this.d.since.slice(0, 8)} has no project in 影子: nothing to import`);
          return { imported: [], mirrored: 0, stopped: 'no-rows' };
        }
        // The state lost (import.json gone) while the ledger holds the import: rebuilt, nothing written (review 1 M2).
        let events: readonly LedgerEvent[] = [];
        const read = await this.d.write(evs => ((events = evs), []));
        if (read === 'busy') return { imported: [], mirrored: 0, stopped: 'busy' };
        const held = projects.filter(p => events.some(e => e.type === 'genesis' && e.source === 'importer' && e.subject === p));
        if (held.length > 0) return await this.rebuild(projects, events);
        const r = await this.importWhole(this.d.since, projects);
        if (typeof r === 'string') return { imported: [], mirrored: 0, stopped: r };
        return this.started(projects, r, 'imported');
      }
      return await this.follow(moved);
    } catch (e) {
      const table = e instanceof EffectivityTableError;
      const code = e instanceof GitReadError ? 'git' : table ? 'effectivity' : UNEXPECTED;
      this.alarm(code, `${this.reading}: ${table ? 'the effectivity table does not read: ' : ''}${e instanceof Error ? e.message : String(e)}`);
      return { ...moved, stopped: code };
    } finally {
      this.busy = false;
    }
  }

  /**
   * The state rebuilt from the ledger and main (review 1 M2): the import is the same at the same commit
   * and with the same answer files (no 1; koine/0.3/A05/T03 D1: the held closes and the carry do not
   * read them), so `importAt(since)` gives the held closes again and `importAt(through)` the replay's carry
   * there; `through` is the last commit of main after the start that an event of the mirror names (`ig-`,
   * `im-`, `ic-`; a commit that wrote nothing needs nothing written again), and each project's `imported`
   * and `last` follow from the effectivity tables of the commits up to it. Written whole first
   * (verification 1 N1): with no event of the mirror after the start, the import at the start is written
   * again (`importDrafts` on the ledger as it is; the agent skips what it holds), so one cut short is
   * finished; else the drafts of `through` are computed again on the ledger before its first event, as
   * `recompute` reads a commit, and one the ledger lacks stops it with `state-lost`, nothing rebuilt.
   */
  private async rebuild(projects: readonly string[], events: readonly LedgerEvent[]): Promise<MirrorTick> {
    const since = this.d.since;
    this.reading = `rebuilding the import's state at ${since.slice(0, 8)}`;
    const named = new Set<string>();
    for (const e of events) {
      const m = IMPORT_ID.exec(String(e.id ?? ''));
      if (m) named.add(m[1]);
    }
    const commits = await this.d.git.firstParents(since, await this.d.git.head());
    let through = since;
    for (const c of commits) if (named.has(c.slice(0, 12))) through = c;
    if (through === since) {
      // Nothing mirrored after the start: the import there, written whole (finished when cut short).
      const r = await this.importWhole(since, projects, true);
      if (typeof r === 'string') return { imported: [], mirrored: 0, stopped: r };
      return this.started(projects, r, 'imported again (the state was lost; what the ledger held was skipped)');
    }
    const hasFacts = (p: string) => events.some(e => e.type === 'genesis' && e.source === 'importer' && e.subject === p);
    const imported: Record<string, string> = Object.fromEntries(projects.map(p => [p, since]));
    const last: Record<string, string> = { ...imported };
    let born: Record<string, string> = {};
    for (const c of through === since ? [] : commits) {
      this.reading = `rebuilding the import's state at ${c.slice(0, 8)}`;
      const parentAll = await this.tables.at(c);
      const ownAll = await this.tables.on(c);
      const fresh = (shadowRows(ownAll).projects?.() ?? []).filter(p => !Object.hasOwn(imported, p) && hasFacts(p));
      const here = readHere(parentAll, ownAll, p => Object.hasOwn(imported, p), fresh);
      for (const p of fresh) imported[p] = last[p] = c;
      for (const p of [...here.follow, ...here.back]) last[p] = c;
      born = founded(born, c, parentAll, ownAll, p => Object.hasOwn(imported, p));
      if (c === through) break;
    }
    this.reading = `rebuilding the import's state at ${since.slice(0, 8)}`;
    const first = await this.importAtCommit(since, projects);
    if (first.hold) {
      this.alarm(first.hold.code, `rebuilding the import's state at ${since.slice(0, 8)}: ${first.hold.reason}`);
      return { imported: [], mirrored: 0, stopped: first.hold.code };
    }
    this.reading = `rebuilding the import's state at ${through.slice(0, 8)}`;
    const lacking = await this.lacking(through, imported, events);
    if (typeof lacking !== 'number') {
      this.alarm(lacking.code, `rebuilding the import's state at ${through.slice(0, 8)}: ${lacking.reason}`);
      return { imported: [], mirrored: 0, stopped: lacking.code };
    }
    if (lacking > 0) {
      this.alarm('state-lost', `the import's state is lost and the ledger lacks ${lacking} of the mirror's events of ${through.slice(0, 8)} (written in part): not rebuilt; the project session decides`);
      return { imported: [], mirrored: 0, stopped: 'state-lost' };
    }
    const there = await this.importAtCommit(through, Object.keys(imported).sort());
    if (there.hold) {
      this.alarm(there.hold.code, `rebuilding the import's state at ${through.slice(0, 8)}: ${there.hold.reason}`);
      return { imported: [], mirrored: 0, stopped: there.hold.code };
    }
    this.s = { start: since, imported, through, last, ...(Object.keys(born).length > 0 ? { founded: born } : {}), held: first.held, carry: there.carry };
    this.early = undefined;
    this.d.state.save(this.s);
    this.d.log?.(`ledger import: the state rebuilt from the ledger up to ${through.slice(0, 8)} (nothing written)`);
    return { imported: [], mirrored: 0, rebuilt: true };
  }

  /**
   * How many of the mirror's events of `through` the ledger lacks (verification 1 N1): its drafts computed
   * again on the ledger before its first event (the projects imported whole there, then the ones it
   * follows, with the carry `importAt` gives on its first parent), against the ids the ledger holds; a
   * decision.row's two items from its answer file aside, which are read outside git (koine/0.3/A05/T03 D1).
   */
  private async lacking(through: string, imported: Record<string, string>, events: readonly LedgerEvent[]): Promise<number | { code: string; reason: string }> {
    const spec = this.d.spec();
    const c12 = through.slice(0, 12);
    const firstSeq = Math.min(...events.filter(e => IMPORT_ID.exec(String(e.id ?? ''))?.[1] === c12).map(e => e.seq));
    let ledger: LedgerEvent[] = events.filter(e => e.seq < firstSeq);
    const before = Object.keys(imported).filter(p => imported[p] !== through).sort();
    const fresh = Object.keys(imported).filter(p => imported[p] === through).sort();
    const parentCommit = await this.d.git.parent(through);
    const base = parentCommit === undefined ? undefined : await this.importAtCommit(parentCommit, before);
    if (base?.hold) return base.hold;
    let carry = base?.carry ?? emptyCarry();
    const want: string[] = [];
    if (fresh.length > 0) {
      const r = await this.importAtCommit(through, fresh);
      if (r.hold) return r.hold;
      const drafts = importDrafts({ spec, commit: through, projects: r.projects, facts: r.facts, replay: r.replay, claims: r.claims, answersAside: true, whole: true }, ledger);
      want.push(...drafts.map(d => asideId(d)));
      ledger = appended(ledger, drafts);
      carry = mergeCarry(carry, r.carry);
    }
    const parentAll = await this.tables.at(through);
    const parent = shadowRows(parentAll);
    const here = readHere(parentAll, await this.tables.on(through), p => before.includes(p));
    const reading = [...here.follow, ...here.back].sort();
    if (reading.length > 0) {
      const tree = new GitTree(this.d.repo, through, this.cache);
      const read = await readAt({ spec, tree, projects: reading });
      const input = await readMerge(spec, this.d.git, through, this.d.effectiveDay());
      await this.d.planReady?.(through, parentAll);
      const answers = await answerInput(this.d.answers, tree);
      const f = followDrafts(spec, through, read, input, parent, st => this.d.planAt(through, st, ledger), ledger, carry, this.d.confirmed?.() ?? [], undefined, here.cutover, answers, true);
      if ('hold' in f) return f.hold;
      want.push(...f.drafts.map(d => asideId(d)));
    }
    const have = new Set(events.map(e => asideId(e)));
    return want.filter(id => !have.has(id)).length;
  }

  /** The commits up to the reconciler's, one at a time; `moved`: what the round did, told also when an error ends it. */
  private async follow(moved: MirrorTick): Promise<MirrorTick> {
    const s = this.s!;
    const target = this.d.target();
    if (target === undefined) return moved;
    if (target === s.through) {
      // An alarm still there is of a round that moved on and then did not save its state: nothing is stopped. It goes
      // once the state saves, not before: raised again each round, it would be logged each time.
      if (s.alarm) {
        this.reading = s.through.slice(0, 8);
        const { alarm: _a, ...rest } = s;
        this.d.state.save(rest);
        delete s.alarm;
      }
      return moved;
    }
    this.reading = `main from ${s.through.slice(0, 8)} to ${target.slice(0, 8)}`;
    // main rewritten under the last commit mirrored (verification 1 N4): the project session decides (README, After a stop).
    if (!(await this.d.git.isAncestor(s.through, target))) {
      this.alarm('main-rewritten', `${s.through.slice(0, 8)}, the last commit mirrored, is not under ${target.slice(0, 8)} any more: main was rewritten, and the mirror stays there`);
      return { ...moved, stopped: 'main-rewritten' };
    }
    const commits = await this.d.git.firstParents(s.through, target);
    const done = moved.imported;
    for (const commit of commits) {
      this.reading = commit.slice(0, 8);
      const parentAll = await this.tables.at(commit);
      const ownAll = await this.tables.on(commit);
      const parent = shadowRows(parentAll);
      // A project whose row first appears on this commit: imported whole here (one cut short here before is written whole, `write`).
      const fresh = (shadowRows(ownAll).projects?.() ?? []).filter(p => !Object.hasOwn(s.imported, p));
      if (fresh.length > 0) {
        const r = await this.importWhole(commit, fresh);
        if (typeof r === 'string') return { ...moved, stopped: r };
        for (const p of fresh) {
          s.imported[p] = commit;
          s.last[p] = commit;
        }
        s.carry = mergeCarry(s.carry, r.carry);
        done.push(...fresh);
      }
      // The projects followed here, those cut over here (pages not read) and those rolled back here (DD-264).
      const here = readHere(parentAll, ownAll, p => Object.hasOwn(s.imported, p), fresh);
      const reading = [...here.follow, ...here.back].sort();
      if (reading.length > 0) {
        const spec = this.d.spec();
        const tree = new GitTree(this.d.repo, commit, this.cache);
        const read = await readAt({ spec, tree, projects: reading });
        const input = await readMerge(spec, this.d.git, commit, this.d.effectiveDay());
        const confirmed = this.d.confirmed?.() ?? [];
        // The answer files as they are now (koine/0.3/A05/T03 D1): a file corrected since is written with this commit;
        // an entry that may hold an answer and is not read holds the commit (a fill may not be the latest).
        const answers = await answerInput(this.d.answers, tree);
        const missing = notRead(answers);
        if (missing) {
          this.alarm(ANSWERS_UNREAD, `${commit.slice(0, 8)}: ${missing}; nothing written, read again at the next round`);
          return { ...moved, stopped: ANSWERS_UNREAD };
        }
        await this.d.planReady?.(commit, parentAll);
        let carry: Carry | undefined;
        let hold: { code: string; reason: string } | undefined;
        const out = await this.d.write((events, kept) => {
          // The commit's records replayed on the ledger as it is, then the pages read on the result: from a copy
          // of the agent's kept projection when it is under this spec (DD-242), its index for the plan view.
          const k = kept?.spec === spec ? kept : undefined;
          const f = followDrafts(spec, commit, read, input, parent, st => this.d.planAt(commit, st, k ? () => k.index() : events), events, s.carry, confirmed, k?.state, here.cutover, answers);
          if ('hold' in f) {
            hold = f.hold;
            return undefined;
          }
          carry = f.carry;
          return f.drafts;
        });
        if (out === 'busy') return { ...moved, stopped: 'busy' };
        if (out === 'held') {
          this.alarm(hold!.code, hold!.reason);
          return { ...moved, stopped: hold!.code };
        }
        const refused = out.find(o => o.status === 'refused');
        if (refused) {
          this.alarm(refused.code ?? 'refused', `${commit.slice(0, 8)}: ${refused.reason ?? ''}`);
          return { ...moved, stopped: 'refused' };
        }
        s.carry = carry!;
        for (const p of reading) s.last[p] = commit;
      }
      const born = founded(s.founded ?? {}, commit, parentAll, ownAll, p => Object.hasOwn(s.imported, p));
      if (Object.keys(born).length > 0) s.founded = born;
      else delete s.founded;
      s.through = commit;
      delete s.alarm;
      this.d.state.save(s);
      moved.mirrored++;
    }
    return moved;
  }
}
