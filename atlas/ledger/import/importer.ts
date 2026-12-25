// The importer (koine/0.3/A05/T02 D1; ADR-0076 decision 11, ADR-0082 decisions 15–19; koine's
// docs/governance/metadata.md, 宣称与证据键 (切换之前的记录), 发现 (导入) and 编号与租约 (下限)). For each
// project, at one pinned commit of koine (tree.ts), it gives:
//
// - genesis facts (shared/ledger/genesis.ts), each with the line it was read from: the status rows
//   (T08, T09; krepi's milestone pages too), the two decision tables (T12, T13), the two findings
//   tables (T14; of a closed stage's page only the findings, `stage` the old stage, as
//   `closedStageReading` says: koine's the open table's rows, a project in 影子 or 已回退 those and
//   the DEFERRED rows under 已处置), the active slots (T54, OD-D285 question 2), koine's two wait tags in 下一步 (OD-D285 question 3), the
//   stop and pause records of BLOCKED tasks, and each prefix's highest number mentioned on the
//   project's pages, records, ADRs and data files (编号与租约, 下限);
// - the replay of the stage's merged records by koine/0.3/A05/T01's `decideMerge` (its inventory
//   no 14), every event `derived`, its id the commit's (`im-`): starts, checks, counts and the
//   closes whose criteria are all effective; it is not read from the page (inventory no 11);
// - the importer's effective claims, which no evidence key carries before the cutover: the
//   verification result of a task COMPLETE on the page whose close the replay did not confirm
//   (`close`, guarded against its genesis row, OD-D285 question 4), and ABSORBED and DEFERRED read
//   from the page where no record's `absorbs` or `defers` carries them (`finding`);
// - the closes merged before the commit whose criteria are not all effective (DD-224), for the
//   reconciler's first start, and where each decision is recorded (T57's `recorded_in`);
// - the candidate table: every value it could not read from a column, with the line, where the
//   value came from and why someone has to look (ADR-0082 decision 18; ADR-0076 decision 11:
//   values not decided stay `—` and go to the project); a value the project confirmed (`confirmed`)
//   replaces it (to_id, from_id, to_project);
// - each decided decision's answer file, when directories of answer files are given (answers.ts;
//   koine/0.3/A05/T03 D1, OD-D375): the decided `decision.row` the import writes takes `file` and
//   `sha256` (T57's `answer_file` and `sha256`) where one file is found or the latest of several is
//   certain, and the report says for each decided decision what was found; given none, nothing is
//   read (OD-D389). Answer files are not in git: the same commit and the same files give the same
//   import.
//
// Nothing is read from prose or a note cell (共用判据 AT): the typed columns by the table spec,
// records by their YAML heads, the 下一步 tags and the findings intro by the extractor's readings.

import { createHash } from 'node:crypto';
import type { TableSpec } from '../../extractor/lib/spec.ts';
import { passesOver, SEVERITY_FROM, WAIT_TAGS } from '../../extractor/sources/stage-pages.ts';
import { assigneesOf, parseProgressReadme } from '../../extractor/sources/status.ts';
import type { IndexSource } from '../../shared/ledger/facts.ts';
import { factKey } from '../../shared/ledger/genesis.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { applyEvent, emptyProjection, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import { sharedInGit, type LedgerSpec } from '../../shared/ledger/spec.ts';
import { effectivityRowsWith } from '../agent/effectivity.ts';
import { decideMerge, emptyCarry, type Carry, type CommitTable, type Held, type ReconcileDraft, type ReconcilePlan } from '../reconcile/decide.ts';
import type { ReconcileGit } from '../reconcile/git.ts';
import { readMerge } from '../reconcile/reconcile.ts';
import { readHead, type Head } from '../reconcile/records.ts';
import { answerFills, answerInput, answerReport, type AnswerInput, type AnswerReport, type AnswerSource } from './answers.ts';
import { linkTargets, toRoot } from './links.ts';
import { readPage, tableSpecOf, withSpec, type PageRead, type Row } from './read.ts';
import type { GitTree } from './tree.ts';

export const IMPORTER_ACTOR = { session: 'project', label: 'ledger-importer' } as const;

/** A fact to write as a genesis event of `project`. */
export interface GenesisDraft { project: string; fact: string; value: Record<string, unknown>; source: string }
/** An effective claim of the importer (`claim.confirm`, `source: importer`, `derived`). */
export interface ImporterClaim { project: string; subject: string; claim: 'close' | 'finding'; record: string; values: Record<string, unknown>; commit: string; source: string }
/** One row of the candidate table (候选表). */
export interface Candidate { project: string; subject: string; field: string; value: string; source: string; value_source: string; reason: string }
/** A value the project confirmed for a candidate. */
/**
 * A value a project confirmed for a candidate; `record` is the stop or pause record the candidate named
 * (its `value_source`), for the values of a BLOCKED row (verification 1 N2).
 */
export interface Confirmed { subject: string; field: string; value: string; record?: string }

/**
 * What a closed stage's status page gives (ADR-0082 decisions 15–17 and its note of 2026-12-14, OD-D554;
 * koine/0.3/A05/T04 D2): `open`, the open findings table's rows; `open-and-deferred`, those and the
 * DEFERRED rows under 已处置. The decision tables, the task table and the other disposed rows are not read.
 */
export type ClosedStageReading = 'open' | 'open-and-deferred';

export interface ImportedProject {
  project: string; stage: string; page: string; pages: string[]; closed: string[];
  /** How the closed stages' pages (`closed`) are read; undefined when there are none to read. */
  closedReading?: ClosedStageReading;
}

export interface ImportOptions {
  /** The ledger spec the events are written in. */
  spec: LedgerSpec;
  tree: GitTree;
  /** The same clone, for the replay of the records (koine/0.3/A05/T01's reading). */
  git: ReconcileGit;
  /** The projects to import; default: every project the overview links a stage status page for. */
  projects?: readonly string[];
  /** The plan at a commit (koine/0.3/A03/T01: ledger/plan.ts, after `planReady`); undefined answers hold the replay. */
  planAt(commit: string, state: Projection, events?: IndexSource): ReconcilePlan;
  /** Read the plan at a commit before planAt is asked about it; absent: planAt needs nothing read. */
  planReady?(commit: string): Promise<unknown>;
  effectiveDay(): string | undefined;
  confirmed?: readonly Confirmed[];
  /** Replay the records (default true); the mirror re-reads only the pages at a later commit. */
  replay?: boolean;
  /** The directories of answer files the decided decisions are filled from (answers.ts); none: none read (OD-D389). */
  answers?: AnswerSource;
}

export interface ImportResult {
  commit: string;
  projects: ImportedProject[];
  facts: GenesisDraft[];
  /** The replay's events, `derived`, in order (ids `im-<commit>-…`). */
  replay: (ReconcileDraft & { source: 'reconciler' })[];
  claims: ImporterClaim[];
  candidates: Candidate[];
  /** The closes merged before the commit whose criteria are not all effective (DD-224). */
  held: Held[];
  /** The replay's carry after the commit (the mirror goes on from it). */
  carry: Carry;
  /** The replay stopped: a commit the plan view does not know. Nothing of the import is written then. */
  hold?: { code: string; reason: string };
  /** What was read, with SHA-256 (inventory no 21). */
  inputs: { path: string; sha256: string }[];
  /** What the answer files gave each decided decision; undefined when no directory was given (OD-D389). */
  answers?: AnswerReport;
}

const OVERVIEW = 'progress/README.md';
const METADATA = 'docs/governance/metadata.md';
const TRACKING = 'docs/governance/tracking.md';
/** The directory of the ADRs, whose file names carry their numbers. */
export const DECISIONS_DIR = 'docs/decisions';
const DASH = '—';
const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
const at = (commit: string, path: string, line: number) => `koine@${commit.slice(0, 8)}:${path}:${line}`;
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const byPath = (a: { path: string }, b: { path: string }) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

/** The heads of a project's records at the tree, in path order. */
export async function recordHeads(tree: GitTree, project: string): Promise<{ path: string; head: Head }[]> {
  const files = (await tree.list(`progress/history/${project}`)).filter(e => e.path.endsWith('.md'));
  const texts = await tree.readMany(files.map(f => f.path));
  const out: { path: string; head: Head }[] = [];
  for (const f of files) {
    const head = readHead(texts.get(f.path));
    if (head) out.push({ path: f.path, head });
  }
  return out.sort(byPath);
}

/** The project whose closed stages ADR-0082 decisions 15–17 name: their open findings only, whatever its row reads. */
const KOINE = 'koine';

/**
 * How the closed stages' pages of `project` are read, its row of the effectivity table reading `state`
 * (undefined: no row) at the commit imported (ADR-0082 decisions 15–17 and its note of 2026-12-14,
 * OD-D554; koine/0.3/A05/T04 D2): koine's, the open table only; another project in 影子 or 已回退
 * (the same as 影子), the open table and the DEFERRED rows under 已处置; else (台账, or no row) none.
 * A condition of its own: passesOver (TS-17's list) is not asked.
 */
export function closedStageReading(project: string, state: LedgerState | undefined): ClosedStageReading | undefined {
  if (project === KOINE) return 'open';
  return state === '影子' || state === '已回退' ? 'open-and-deferred' : undefined;
}

/**
 * The stage pages of the projects the overview names (krepi's milestone pages; the closed stages'
 * pages for their findings, as closedStageReading says on the effectivity table of the same commit).
 */
export async function stagePages(tree: GitTree, ts: TableSpec, only?: readonly string[]): Promise<ImportedProject[]> {
  const overview = await tree.read(OVERVIEW);
  if (overview === undefined) throw new Error(`${OVERVIEW} is not at ${tree.commit.slice(0, 8)}`);
  const read = withSpec(ts, () => parseProgressReadme(overview, { repo: 'casxi-build', path: OVERVIEW, sha: tree.commit }));
  const files = (await tree.list('progress/projects')).map(e => e.path);
  const states = await effectivityAt(tree, ts);
  const out: ImportedProject[] = [];
  for (const p of read.projects) {
    if (!p.statusPage || (only && !only.includes(p.project))) continue;
    const m = /^progress\/projects\/([a-z]+)-([0-9]+\.[0-9]+)\.md$/.exec(p.statusPage);
    if (!m || m[1] !== p.project) continue;
    const stem = p.statusPage.slice(0, -'.md'.length);
    const pages = files.filter(f => f.startsWith(`${stem}-`) && /^[a-z][0-9]{2}\.md$/.test(f.slice(stem.length + 1))).sort();
    // Already closed stages: their findings, as closedStageReading says (ADR-0082 decisions 15–17, OD-D554).
    const closedReading = closedStageReading(p.project, states.get(p.project));
    const closed = closedReading
      ? files.filter(f => new RegExp(`^progress/projects/${p.project}-[0-9]+\\.[0-9]+\\.md$`).test(f) && f !== p.statusPage).sort()
      : [];
    out.push({ project: p.project, stage: m[2], page: p.statusPage, pages, closed, ...(closed.length > 0 ? { closedReading } : {}) });
  }
  if (only) for (const p of only) if (!out.some(x => x.project === p)) throw new Error(`the overview links no stage status page for ${p}`);
  return out.sort((a, b) => (a.project < b.project ? -1 : 1));
}

/** The effectivity table at the tree's commit (project → state); a table that does not read has no rows, as for adrFloor. */
async function effectivityAt(tree: GitTree, ts: TableSpec): Promise<Map<string, LedgerState>> {
  const tracking = await tree.read(TRACKING);
  if (tracking === undefined) return new Map();
  try {
    return new Map(effectivityRowsWith(tracking, ts).map(r => [r.project, r.state]));
  } catch {
    return new Map(); // the gate reports the table
  }
}

/** Each prefix's highest number mentioned under progress/, plans/ and docs/ (编号与租约, 下限), with its first line. */
export async function floors(tree: GitTree, spec: LedgerSpec, project: string): Promise<{ prefix: string; max: number; path: string; line: number }[]> {
  const prefixes = Object.keys(spec.prefixes).filter(p => spec.prefixes[p] === project).sort();
  if (prefixes.length === 0) return [];
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&');
  const lines = await tree.grep(`(${prefixes.map(p => (p.startsWith('OD-') ? `${esc(p)}[0-9]` : `${esc(p)}-[0-9]`)).join('|')})`, ['progress', 'plans', 'docs']);
  const best = new Map<string, { max: number; path: string; line: number }>();
  for (const prefix of prefixes) {
    const re = new RegExp(`(?<![A-Za-z0-9-])${esc(prefix)}${prefix.startsWith('OD-') ? '' : '-'}([0-9]+)(?![0-9])`, 'g');
    for (const l of lines) {
      for (const m of l.text.matchAll(re)) {
        const n = Number(m[1]);
        const b = best.get(prefix);
        if (!b || n > b.max || (n === b.max && (l.path < b.path || (l.path === b.path && l.line < b.line)))) best.set(prefix, { max: n, path: l.path, line: l.line });
      }
    }
  }
  return [...best].map(([prefix, b]) => ({ prefix, ...b }));
}

/**
 * The floor of the shared prefix ADR (编号与租约, 下限; OD-D301 question 4): once its five projects
 * (sharedInGit) read 台账 in the effectivity table at the tree's commit (the import of the merge commit
 * of the last one's cutover, or a later import), the highest number of `docs/decisions/<nnnn>-*.md`;
 * before that, none (ADRs take their numbers in git). References up to it count as allocated; a larger
 * one must be in the ledger.
 */
export async function adrFloor(tree: GitTree, spec: LedgerSpec, ts: TableSpec): Promise<{ prefix: string; max: number; path: string; line: number } | undefined> {
  if (!(spec.sharedPrefixes ?? []).includes('ADR')) return undefined;
  const tracking = await tree.read(TRACKING);
  if (tracking === undefined) return undefined;
  let rows: ReturnType<typeof effectivityRowsWith>;
  try {
    rows = effectivityRowsWith(tracking, ts);
  } catch {
    return undefined; // a table that does not read gives no floor (the gate reports the table)
  }
  if (sharedInGit(p => rows.find(r => r.project === p)?.state).length > 0) return undefined;
  let best: { max: number; path: string } | undefined;
  for (const e of await tree.list(DECISIONS_DIR)) {
    const m = /^docs\/decisions\/([0-9]{4})-[^/]+\.md$/.exec(e.path);
    if (m && (!best || Number(m[1]) > best.max)) best = { max: Number(m[1]), path: e.path };
  }
  return best ? { prefix: 'ADR', max: best.max, path: best.path, line: 1 } : undefined;
}

/** The import's table for the replay: the imported projects in shadow, at their stages (ranged: decide.ts inRange). */
export function importTable(projects: readonly ImportedProject[]): CommitTable {
  const stage = new Map(projects.map(p => [p.project, p.stage]));
  return { effectivity: p => (stage.has(p) ? '影子' : undefined), stage: p => stage.get(p) };
}

/** A replay draft's id: the reconciler's form with the import's prefix (`im-`), so the reconciler's own events stay `rc-`. */
const importId = (d: ReconcileDraft): string => d.id.replace(/^rc-/, 'im-');

/**
 * The replay of the records of `commits` on `state` (koine/0.3/A05/T01's decideMerge, `derived`), from
 * `carry`; the events are applied to `state` as they come. Stops at the first commit it cannot decide.
 */
export async function replayCommits(
  o: { spec: LedgerSpec; git: ReconcileGit; table: (commit: string) => Promise<CommitTable> | CommitTable; planAt: ImportOptions['planAt']; planReady?: ImportOptions['planReady']; effectiveDay(): string | undefined },
  commits: readonly string[], state: Projection, carry: Carry, seq: { n: number },
): Promise<{ drafts: (ReconcileDraft & { source: 'reconciler' })[]; carry: Carry; hold?: { code: string; reason: string }; through?: string }> {
  const drafts: (ReconcileDraft & { source: 'reconciler' })[] = [];
  let c = carry;
  let through: string | undefined;
  for (const commit of commits) {
    const input = await readMerge(o.spec, o.git, commit, o.effectiveDay());
    const table = await o.table(commit);
    await o.planReady?.(commit);
    const d = decideMerge({ spec: o.spec, pending: new Map(), state, table, plan: o.planAt(commit, state), findings: { assignees: () => undefined }, derived: true }, input, c);
    if (d.kind === 'hold') return { drafts, carry: c, hold: { code: d.code, reason: d.reason }, through };
    for (const x of d.drafts) {
      const ev = { ...x, id: importId(x), source: 'reconciler' as const };
      drafts.push(ev);
      applyEvent(o.spec, state, { ...ev, seq: ++seq.n } as unknown as LedgerEvent);
    }
    c = d.carry;
    through = commit;
  }
  return { drafts, carry: c, through };
}

interface Ctx {
  spec: LedgerSpec;
  commit: string;
  facts: GenesisDraft[];
  claims: ImporterClaim[];
  candidates: Candidate[];
  confirmed: Map<string, string>;
  /** The record each confirmed value names (`subject\u0000field` → path; verification 1 N2). */
  confirmedRecord: Map<string, string>;
  /** Where the replay found each decision recorded (T57's `recorded_in`), for the 记入 cells (review 1 M5). */
  recorded: Readonly<Record<string, string>>;
  /** The import of the projects whole (at their import commit), not the mirror's later import (verification 1 N2). */
  whole: boolean;
  /** The tasks a confirmed wait was written for (koine's 下一步 tags do not write a second one). */
  waited: Set<string>;
}

/**
 * The values a project may confirm for its candidates (review 1 M3), each read on the next import:
 * a finding's `to_project`, `to_id` (lists) and `from_id`, and its `origin`; a stop's `stop.rule` and
 * `stop.until`; a pause's `pause.decision`; a wait's `wait.reason`, `wait.on`, `wait.until` and
 * `wait.criteria` (a list). A confirmed `wait.reason` makes the task's fact a `wait.set` (a criterion's
 * prerequisite in kosmo, kyto, krino and kamp is a wait, not a stop: metadata.md, 等待原因). What the page says now
 * decides whether a confirmed value still holds (verification 1 N2): a wait only with a reason `wait.set`
 * writes (`written`); a BLOCKED row's values only while the row is BLOCKED and its latest stop or pause
 * record is the one confirmed (`record`); a wait of an IN PROGRESS row (a short one: counterpart, merge,
 * ci) only at the project's import commit, which the mirror does not write again.
 */
export const CONFIRMED_FIELDS = ['to_project', 'to_id', 'from_id', 'origin', 'stop.rule', 'stop.until', 'pause.decision', 'wait.reason', 'wait.on', 'wait.until', 'wait.criteria'] as const;

/**
 * The projects whose stop records also stand for a criterion's prerequisite (metadata.md, 等待原因: 读法要求写停止记录的等待;
 * kamp by its TS-18 cell of 读法表, which reads as krino's and, once switched, as kosmo's).
 */
const PREREQUISITE_STOPS = new Set(['kosmo', 'kyto', 'krino', 'kamp']);

/** A confirmed value of a subject's field, or undefined. */
const confirmedOf = (x: Ctx, subject: string, field: string): string | undefined => x.confirmed.get(`${subject}\u0000${field}`);
/** A confirmed value of a BLOCKED row's record `rec`: only when it names that record (verification 1 N2). */
const confirmedFor = (x: Ctx, subject: string, field: string, rec: string): string | undefined =>
  x.confirmedRecord.get(`${subject}\u0000${field}`) === rec ? confirmedOf(x, subject, field) : undefined;

/**
 * The confirmed wait of a task row, if it still holds (verification 1 N2): a reason `wait.set` writes;
 * on a BLOCKED row with a stop record, while that record is the latest and the one confirmed (a pause
 * stays a pause); on a BLOCKED row with no record, while it reads BLOCKED; on an IN PROGRESS row, at the
 * project's import commit only.
 */
function confirmedWait(x: Ctx, task: string, w: string, rec: string | undefined, stop: string | undefined): string | undefined {
  const reason = confirmedOf(x, task, 'wait.reason');
  if (!reason || !Object.hasOwn(x.spec.waitReasons, reason) || !x.spec.waitReasons[reason].written) return undefined;
  const record = x.confirmedRecord.get(`${task}\u0000wait.reason`);
  if (w === x.spec.work.blocked) return rec === undefined ? (record === undefined ? reason : undefined) : rec === stop && record === rec ? reason : undefined;
  if (w === x.spec.work.active) return record === undefined && x.whole ? reason : undefined;
  return undefined;
}
const listOf = (v: string | undefined): string[] => (v ?? '').split(';').filter(Boolean);

const candidate = (x: Ctx, project: string, subject: string, field: string, value: string, source: string, valueSource: string, reason: string) =>
  x.candidates.push({ project, subject, field, value, source, value_source: valueSource, reason });

/** A fact, unless its genesis would exceed the event limit (then a candidate). */
function fact(x: Ctx, project: string, name: string, value: Record<string, unknown>, source: string): void {
  const size = Buffer.byteLength(jcs({ fact: name, value, source }), 'utf8');
  if (size > x.spec.limits.eventBytes - 2048) {
    candidate(x, project, String(value.id ?? value.task ?? project), name, DASH, source, '-', `the fact is ${size} bytes, too large for one event; not imported`);
    return;
  }
  x.facts.push({ project, fact: name, value, source });
}

/** The verification results a close may carry (the spec's, NOT RUN excepted: the claims' `result`). */
function closingResults(spec: LedgerSpec): string[] {
  const payload = spec.kinds['claim.confirm']?.payload as { fields?: Record<string, [{ fields?: Record<string, [{ of?: string[] }, boolean]> }, boolean]> } | undefined;
  return payload?.fields?.values?.[0]?.fields?.result?.[0]?.of ?? [];
}

/** The latest record of `heads` (path order) that `pick` accepts. */
const latest = (heads: readonly { path: string; head: Head }[], pick: (h: Head) => boolean) => [...heads].reverse().find(h => pick(h.head))?.path;

const SEVERITY: Record<string, string> = { '（高）': '高', '（中）': '中', '（低）': '低' };

/** Where the reserved rows' candidates go until the batch record registers the finding and its number (review 1 M4). */
export const RESERVED_FINDING = '预留行的发现（批次记录登记）';

/** What the replay confirmed of a finding: the keys of its `finding` confirmations (resolves, absorbs, defers). */
function confirmedKeys(drafts: readonly { type: string; subject: string; payload: Record<string, unknown> }[]): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  for (const d of drafts) {
    if (d.type !== 'claim.confirm' || d.payload.claim !== 'finding' || !isObj(d.payload.values)) continue;
    const s = out.get(d.subject) ?? new Set<string>();
    for (const k of Object.keys(d.payload.values)) s.add(k);
    out.set(d.subject, s);
  }
  return out;
}

/** Facts, importer claims and candidates of one project's pages (after the replay). */
function projectFacts(x: Ctx, p: ImportedProject, reads: Map<string, PageRead>, heads: { path: string; head: Head }[], state: Projection, replayed: Map<string, Set<string>>): void {
  const { spec, commit } = x;
  const work = spec.work;
  const workStates = [work.planned, work.active, work.blocked, work.complete];
  const g = state.groups.main;
  // `after`: the key of the row before, in the same table of the same page (genesis.ts).
  const after = new Map<string, string | null>();
  const chain = (r: Row) => {
    const k = `${r.page}\u0000${r.kind}`;
    const prev = after.has(k) ? after.get(k)! : null;
    after.set(k, r.id);
    return prev;
  };
  const cellsOf = (r: Row) => r.cells.map(c => toRoot(c, r.page));
  const pages = [p.page, ...p.pages];

  for (const path of [...pages, ...p.closed]) {
    const read = reads.get(path);
    if (!read) continue;
    const closedStage = p.closed.includes(path);
    const stageOfPage = closedStage ? /-([0-9]+\.[0-9]+)\.md$/.exec(path)![1] : p.stage;
    for (const m of read.misfits) candidate(x, p.project, '-', m.kind, DASH, at(commit, path, m.line), '-', 'the row is not as wide as its table header; not imported');
    for (const r of read.rows) {
      const src = at(commit, r.page, r.line);
      // A closed stage's page: the open table's rows, and with open-and-deferred the DEFERRED rows under 已处置.
      if (closedStage && r.kind !== 'open-findings' && !(p.closedReading === 'open-and-deferred' && r.kind === 'disposed-findings' && pageStateOf(r) === spec.finding.deferred)) continue;
      switch (r.kind) {
        case 'milestones':
        case 'tasks': {
          const w = (r.plain[1] ?? '').trim();
          const res = (r.plain[2] ?? '').trim();
          if (!workStates.includes(w)) candidate(x, p.project, r.id, 'work', w, src, '工作状态', 'the work state is not one value of the spec; imported as written');
          fact(x, p.project, r.kind === 'tasks' ? 'task.row' : 'milestone.row', { id: r.id, page: r.page, after: chain(r), cells: cellsOf(r), work: w, result: res }, src);
          if (r.kind === 'tasks') taskRow(x, p, r, w, res, src, heads, g);
          break;
        }
        case 'slots': {
          const n = Number((r.plain[0] ?? '').trim());
          const decision = (r.plain[1] ?? '').trim();
          const date = (r.plain[2] ?? '').trim();
          if (!Number.isSafeInteger(n) || n < 1) {
            candidate(x, p.project, p.project, 'slots', r.plain[0] ?? '', src, '活动位数', 'not a positive integer; not imported');
            break;
          }
          fact(x, p.project, 'slots.set', { slots: n, decision: decision === DASH ? '' : decision, date, page: r.page, cells: cellsOf(r) }, src);
          break;
        }
        case 'open-decisions':
        case 'decided': {
          const value: Record<string, unknown> = { id: r.id, page: r.page, table: r.kind === 'decided' ? 'decided' : 'open', after: chain(r), cells: cellsOf(r) };
          if (r.kind === 'decided') value.date = (r.plain[1] ?? '').trim();
          fact(x, p.project, 'decision.row', value, src);
          if (r.kind === 'decided') recordedIn(x, p, r, src);
          if (r.kind === 'open-decisions') {
            candidate(x, p.project, r.id, 'tasks', DASH, src, '-', 'the tasks and criteria of an open decision are no column before the cutover; the project session writes them by a correcting event after its cutover');
          }
          break;
        }
        case 'open-findings':
        case 'disposed-findings':
          findingRow(x, p, r, chain(r), src, stageOfPage, closedStage, heads, replayed, read);
          break;
      }
    }
  }

  // The intros of the stage page's seven sections, as written, links rebased to the root (DD-241).
  for (const [kind, intro] of Object.entries(reads.get(p.page)?.intros ?? {})) {
    fact(x, p.project, 'section.intro', { section: kind, page: p.page, lines: intro.lines.map(l => toRoot(l, p.page)) }, at(commit, p.page, intro.line));
  }

  // koine's decision task waiting on the owner, by the tags of 下一步 (OD-D285 question 3).
  if (passesOver(p.project)) {
    for (const n of reads.get(p.page)?.next ?? []) {
      const tag = n.tags.find(t => WAIT_TAGS.includes(t));
      if (!tag || x.waited.has(n.task)) continue;
      const src = at(commit, p.page, n.src.line ?? 0);
      const on = confirmedOf(x, n.task, 'wait.on');
      const until = confirmedOf(x, n.task, 'wait.until');
      fact(x, p.project, 'wait.set', { task: n.task, reason: tag === WAIT_TAGS[0] ? 'owner-decision' : 'after-decision', criteria: listOf(confirmedOf(x, n.task, 'wait.criteria')), on: on || DASH, until: until || DASH }, src);
      if (!on || !until) candidate(x, p.project, n.task, 'wait.on', DASH, src, '下一步的注', 'what the decision task waits on and its until are no column; the project confirms them (wait.on, wait.until)');
    }
  }
}

/**
 * T57's `recorded_in` against the 记入 cell's links (review 1 M5): one candidate per decided row they
 * differ on, so the difference of the comparison goes where the candidate says (koine/0.3/C01/T00–T04,
 * D1). Not recorded by any record's head: a backfill record; recorded elsewhere first: OD-D287 (the
 * first listing is where it is recorded), the page's cell changed before the cutover or confirmed.
 */
function recordedIn(x: Ctx, p: ImportedProject, r: Row, src: string): void {
  const targets = linkTargets(r.cells[3] ?? '', r.page);
  const recorded = Object.hasOwn(x.recorded, r.id) ? x.recorded[r.id] : undefined;
  if (recorded !== undefined && targets.includes(recorded)) return;
  if (recorded === undefined) candidate(x, p.project, r.id, 'recorded_in', DASH, src, '记入', RECORDED_NONE);
  else candidate(x, p.project, r.id, 'recorded_in', recorded, src, '记入', RECORDED_ELSEWHERE);
}

export const RECORDED_NONE = '等补记录：没有记录的头列出它（T57 的 recorded_in 为 -）';
export const RECORDED_ELSEWHERE = 'OD-D287：先列出者为记入处，页上记入格不同，切换前改页或确认';

function taskRow(x: Ctx, p: ImportedProject, r: Row, w: string, res: string, src: string, heads: { path: string; head: Head }[], g: Projection['groups']['main']): void {
  const { spec, commit } = x;
  const t = Object.hasOwn(g.tasks, r.id) ? g.tasks[r.id] : undefined;
  const replayedWork = t ? t.work : spec.work.planned;
  // A BLOCKED task's stop or pause record (the later one).
  const stop = w === spec.work.blocked ? latest(heads, h => h.kind === 'stop' && h.task === r.id) : undefined;
  const pause = w === spec.work.blocked ? latest(heads, h => h.kind === 'owner-pause' && strList(h.tasks).includes(r.id)) : undefined;
  const rec = [stop, pause].filter((s): s is string => s !== undefined).sort().pop();
  // A wait the project confirmed, if it still holds (review 1 M3, verification 1 N2): the task's fact is that wait, not a stop.
  const waitReason = confirmedWait(x, r.id, w, rec, stop);
  if (waitReason) {
    fact(x, p.project, 'wait.set', {
      task: r.id, reason: waitReason, criteria: listOf(confirmedOf(x, r.id, 'wait.criteria')), on: confirmedOf(x, r.id, 'wait.on') || DASH, until: confirmedOf(x, r.id, 'wait.until') || DASH,
    }, src);
    x.waited.add(r.id);
  } else if (w === spec.work.blocked) {
    // A BLOCKED task: its stop or pause record, as a fact; the rest is no column.
    if (rec === undefined) {
      candidate(x, p.project, r.id, 'wait', DASH, src, '-', 'BLOCKED without a stop or pause record: the reason is not read from the note (not-in-slot is the active-slot function\'s, koine/0.3/A03/T01); the project writes the wait after confirming it (wait.reason)');
    } else if (rec === stop) {
      const rule = confirmedFor(x, r.id, 'stop.rule', rec);
      const until = confirmedFor(x, r.id, 'stop.until', rec);
      fact(x, p.project, 'task.stop', { task: r.id, record: rec, rule: rule && /^[1-9][0-9]*$/.test(rule) ? Number(rule) : rule || DASH, until: until || DASH }, src);
      if (rule && until) {
        // confirmed: a stop (in PREREQUISITE_STOPS' projects, the line confirmed it is no criterion's prerequisite)
      } else if (PREREQUISITE_STOPS.has(p.project)) {
        candidate(x, p.project, r.id, 'wait.reason', DASH, src, rec, '可能是判据级前提：是则台账记 wait.set prerequisite、不记 task.stop（metadata.md 等待原因），由该线确认 wait.reason、wait.on、wait.until；不是则确认 stop.rule、stop.until');
      } else {
        candidate(x, p.project, r.id, 'stop.until', DASH, src, rec, 'the rule and the until of a stop are no evidence key; the project confirms them (stop.rule, stop.until)');
      }
    } else {
      const decision = confirmedFor(x, r.id, 'pause.decision', rec);
      fact(x, p.project, 'task.pause', { task: r.id, record: rec, decision: decision || DASH }, src);
      if (!decision) candidate(x, p.project, r.id, 'pause.decision', DASH, src, rec, 'the decision of a pause is no evidence key; the project confirms it (pause.decision)');
    }
  } else if (w === spec.work.active) {
    candidate(x, p.project, r.id, 'wait', DASH, src, '-', 'a wait is not read from the note; the project confirms one it is in (wait.reason, OD-D285 question 3)');
  }
  // The replay against the page (inventory no 11): differences, each with where it goes.
  if (w === spec.work.complete) {
    if (t?.closed) {
      if (t.result !== res) candidate(x, p.project, r.id, 'result', res, src, '验证结果', `the close record says ${t.result}, the page ${res}; the project confirms which`);
      return;
    }
    const record = latest(heads, h => (h.kind === 'close' || h.kind === 'single') && h.task === r.id);
    if (!closingResults(spec).includes(res) || record === undefined) {
      candidate(x, p.project, r.id, 'result', res, src, '验证结果', record === undefined ? 'COMPLETE on the page, but no close record of the task: no effective close is imported' : 'the result is not one value of the spec');
      return;
    }
    x.claims.push({ project: p.project, subject: r.id, claim: 'close', record, values: { result: res }, commit, source: src });
    if (replayedWork !== spec.work.complete && (t?.start !== 'effective')) {
      candidate(x, p.project, r.id, 'start', DASH, src, '-', 'COMPLETE on the page, but no start record was merged: the start is not replayed');
    }
    return;
  }
  const want = w === spec.work.blocked ? spec.work.active : w;
  const got = t?.closed ? spec.work.complete : t?.start === 'effective' ? spec.work.active : spec.work.planned;
  if (got === spec.work.active && want === spec.work.planned) {
    // A reserved row idle again (SR: PLANNED while idle) after its start record merged (review 1 M4).
    candidate(x, p.project, r.id, 'work', w, src, '工作状态', `${RESERVED_FINDING}，承接 koine/0.3/A03/T01：the page is PLANNED, its start record is merged; a reserved row reads PLANNED while idle (SR), the ledger's work state follows the effective start, and how it reads an idle reserved row is the active-slot and next-step functions'; a row that is not reserved is corrected on the page`);
  } else if (got !== want) {
    candidate(x, p.project, r.id, 'work', w, src, '工作状态', `the replayed records give ${got}, the page ${w}: ${got === spec.work.planned ? 'no start record merged' : 'a close record merged'}; the page is corrected or a record is backfilled`);
  }
}

/** A findings row's state as its page writes it (the 状态 column). */
const pageStateOf = (r: Row): string => (r.plain[2] ?? '').replace(/`/g, '').trim().toUpperCase();

function findingRow(x: Ctx, p: ImportedProject, r: Row, after: string | null, src: string, stage: string, closedStage: boolean, heads: { path: string; head: Head }[], replayed: Map<string, Set<string>>, read: PageRead): void {
  const pageState = pageStateOf(r);
  const date = (r.plain[1] ?? '').trim();
  const text = r.plain[4] ?? '';
  const prefix = Object.keys(SEVERITY).find(s => text.trim().startsWith(s));
  const severity = prefix ? SEVERITY[prefix] : date < SEVERITY_FROM ? '未分级' : DASH;
  if (severity === DASH) candidate(x, p.project, r.id, 'severity', DASH, src, '发现', `dated ${date}, on or after SEVERITY_FROM, without a grade prefix`);
  const keys = replayed.get(r.id) ?? new Set<string>();
  // The state as the page has it; RESOLVED only when a record's resolves gives it (ADR-0082 decision 18).
  let state = pageState;
  if (pageState === 'RESOLVED' && !keys.has('resolves')) {
    state = 'OPEN';
    candidate(x, p.project, r.id, 'state', 'RESOLVED', src, '状态', '等补记录: RESOLVED on the page, but no record lists it in resolves; it stays OPEN until the backfill record merges');
  }
  const assignees = assigneesOf(r.cells[6] ?? '');
  if (assignees.problem) candidate(x, p.project, r.id, 'assignees', r.cells[6] ?? '', src, '承接任务', `the cell ${assignees.problem}`);
  const value: Record<string, unknown> = {
    id: r.id, page: r.page, table: r.kind === 'disposed-findings' ? 'disposed' : 'open', after, cells: r.cells.map(c => toRoot(c, r.page)),
    stage: `${p.project}/${stage}`, date, severity, state, origin: toRoot(r.cells[3] ?? '', r.page), assignees: assignees.tasks, closed_stage: closedStage,
  };
  // Values the project confirmed (to_project, to_id, from_id, origin; ADR-0082 decision 18, inventory no 10).
  for (const field of ['to_project', 'to_id', 'from_id', 'origin']) {
    const v = confirmedOf(x, r.id, field);
    if (v !== undefined) value[field] = field === 'from_id' || field === 'origin' ? v : listOf(v);
  }
  if (pageState === 'TRANSFERRED' && value.to_id === undefined) {
    candidate(x, p.project, r.id, 'to_id', DASH, src, '-', 'TRANSFERRED: the project it went to and its new number are taken from the project\'s confirmation, not from 建议归属');
  }
  const hint = read.hints.get(r.id);
  if (hint && confirmedOf(x, r.id, 'origin') === undefined) candidate(x, p.project, r.id, 'origin', [hint.task, hint.record].filter(Boolean).join(';'), src, '节导言', 'the source the findings intro gives (the extractor\'s reading); the project confirms it');
  // ABSORBED and DEFERRED: effective claims of the importer where no record carries the key.
  const disposition = pageState === 'ABSORBED' ? 'absorbs' : pageState === 'DEFERRED' ? 'defers' : undefined;
  if (disposition && !keys.has(disposition)) {
    const record = latest(heads, h => ['findings', 'resolves', 'absorbs', 'defers', 'rejects'].some(k => strList(h[k]).includes(r.id)))
      ?? (assignees.tasks[0] ? latest(heads, h => h.kind === 'start' && h.task === assignees.tasks[0]) : undefined);
    if (record === undefined) candidate(x, p.project, r.id, 'state', pageState, src, '状态', `${pageState} on the page, but no record names the finding: no effective claim is imported`);
    else x.claims.push({ project: p.project, subject: r.id, claim: 'finding', record, values: { [disposition]: [r.id] }, commit: x.commit, source: src });
  }
  fact(x, p.project, 'finding.row', value, src);
}

/** What the import reads at a commit, before any fact is made (the pages, the records' heads, the floors). */
export interface ImportRead {
  commit: string;
  /**
   * The table spec of the commit's metadata.md: the facts are made with it as the parsers' (withSpec), as the pages
   * were read, since a reading such as the 承接任务 column's (extractor/sources/status.ts assigneesOf) takes the
   * founded projects of its project key table (koine/0.3/A02/T02).
   */
  ts: TableSpec;
  projects: ImportedProject[];
  reads: Map<string, PageRead>;
  heads: Map<string, { path: string; head: Head }[]>;
  floors: Map<string, { prefix: string; max: number; path: string; line: number }[]>;
  inputs: { path: string; sha256: string }[];
}

/** Read the projects' pages, records and floors at the tree's commit. */
export async function readAt(o: Pick<ImportOptions, 'tree' | 'spec' | 'projects'>): Promise<ImportRead> {
  const { tree, spec } = o;
  const commit = tree.commit;
  const metadata = await tree.read(METADATA);
  if (metadata === undefined) throw new Error(`${METADATA} is not at ${commit.slice(0, 8)}`);
  const ts = tableSpecOf(metadata, commit);
  const projects = await stagePages(tree, ts, o.projects);
  const paths = projects.flatMap(p => [p.page, ...p.pages, ...p.closed]);
  const texts = await tree.readMany([OVERVIEW, METADATA, ...paths]);
  const reads = new Map<string, PageRead>();
  withSpec(ts, () => {
    for (const p of projects) {
      for (const path of [p.page, ...p.pages, ...p.closed]) {
        const text = texts.get(path);
        if (text === undefined) continue;
        reads.set(path, readPage(path, text, commit, { milestonePage: p.pages.includes(path), registers: path === p.page }));
      }
    }
  });
  const heads = new Map<string, { path: string; head: Head }[]>();
  const fl = new Map<string, { prefix: string; max: number; path: string; line: number }[]>();
  const adr = await adrFloor(tree, spec, ts);
  for (const p of projects) {
    heads.set(p.project, await recordHeads(tree, p.project));
    fl.set(p.project, [...(await floors(tree, spec, p.project)), ...(adr ? [adr] : [])]);
  }
  const inputs = [...texts].map(([path, text]) => ({ path, sha256: sha256(text) })).sort(byPath);
  return { commit, ts, projects, reads, heads, floors: fl, inputs };
}

/**
 * The facts, the importer's claims and the candidates of a reading, on the ledger's main group as the
 * replay leaves it (`state`, its tasks) and the findings' dispositions confirmed there (`events`: the
 * claim confirmations, of the replay and of the importer, whose keys are evidence; ADR-0082 decision 18).
 */
export function factsAt(
  spec: LedgerSpec, read: ImportRead, state: Projection, events: readonly { type: string; subject: string; payload: Record<string, unknown>; mode?: string }[],
  confirmed: readonly Confirmed[] = [], recorded: Readonly<Record<string, string>> = {}, whole = true, answers?: AnswerInput,
): Pick<ImportResult, 'facts' | 'claims' | 'candidates' | 'answers'> {
  const x: Ctx = {
    spec, commit: read.commit, facts: [], claims: [], candidates: [], recorded, whole, waited: new Set(),
    confirmed: new Map(confirmed.map(c => [`${c.subject}\u0000${c.field}`, c.value])),
    confirmedRecord: new Map(confirmed.filter(c => c.record).map(c => [`${c.subject}\u0000${c.field}`, c.record!])),
  };
  const replayed = confirmedKeys(events.filter(e => e.mode === undefined || e.mode === 'derived' || e.mode === 'ledger'));
  // With the commit's spec as the parsers' and the id patterns, as readAt read the pages: outside it (the command
  // ledger:import, the mirror) no spec is the run's.
  withSpec(read.ts, () => {
    for (const p of read.projects) {
      for (const f of read.floors.get(p.project) ?? []) fact(x, p.project, 'id.floor', { prefix: f.prefix, max: f.max }, at(read.commit, f.path, f.line));
      projectFacts(x, p, read.reads, read.heads.get(p.project) ?? [], state, replayed);
    }
  });
  if (!answers) return { facts: x.facts, claims: x.claims, candidates: x.candidates };
  // The decided decision.row facts written take their answer file (koine/0.3/A05/T03 D1, answers.ts).
  const decided = new Map(x.facts.filter(f => f.fact === 'decision.row' && f.value.table === 'decided').map(f => [String(f.value.id), f.project]));
  const report = answerReport(answers, decided);
  const fills = answerFills(report);
  const facts = x.facts.map(f => {
    const a = f.fact === 'decision.row' && f.value.table === 'decided' ? fills.get(String(f.value.id)) : undefined;
    return a ? { ...f, value: { ...f.value, file: a.file, sha256: a.sha256 } } : f;
  });
  return { facts, claims: x.claims, candidates: x.candidates, answers: report };
}

/** The import of the projects at the tree's commit (no events written: the caller writes them). */
export async function importAt(o: ImportOptions): Promise<ImportResult> {
  const read = await readAt(o);
  // The replay of the merged records, from the root to the commit (inventory no 11).
  const state = emptyProjection();
  let replay: ImportResult['replay'] = [];
  let carry = emptyCarry();
  let hold: ImportResult['hold'];
  if (o.replay !== false) {
    const table = importTable(read.projects);
    const r = await replayCommits({ spec: o.spec, git: o.git, table: () => table, planAt: o.planAt, planReady: o.planReady, effectiveDay: o.effectiveDay }, await o.git.firstParents(undefined, read.commit), state, carry, { n: 0 });
    replay = r.drafts;
    carry = r.carry;
    hold = r.hold;
  }
  const made = factsAt(o.spec, read, state, replay, o.confirmed, carry.recorded, true, await answerInput(o.answers, o.tree));
  // A task the importer closes is not handed over as held as well (review 1 L1).
  const closed = new Set(made.claims.filter(c => c.claim === 'close').map(c => c.subject));
  carry = { ...carry, held: carry.held.filter(h => !closed.has(h.subject)) };
  return { commit: read.commit, projects: read.projects, ...made, replay, held: carry.held, carry, ...(hold ? { hold } : {}), inputs: read.inputs };
}

/**
 * Values the projects confirmed (a TSV in the data files' dialect with the columns subject, field and
 * value, and optionally record: the stop or pause record a BLOCKED row's value is for, the candidate's
 * `value_source`; verification 1 N2).
 */
export function parseConfirmed(text: string): Confirmed[] {
  const lines = text.split('\n').filter(Boolean);
  const head = lines[0]?.split('\t') ?? [];
  const [s, f, v, rc] = ['subject', 'field', 'value', 'record'].map(n => head.indexOf(n));
  if (s === -1 || f === -1 || v === -1) throw new Error('the confirmed values have the columns subject, field and value');
  return lines.slice(1).map(l => l.split('\t')).map(x => {
    const record = rc === -1 || !x[rc] || x[rc] === '-' ? undefined : x[rc];
    return { subject: x[s], field: x[f], value: x[v] === '-' ? '' : x[v], ...(record ? { record } : {}) };
  });
}

/** The key of a fact in the ledger (for the mirror's difference): its fact and key. */
export const draftKey = (f: { fact: string; value: Record<string, unknown> }): string => `${f.fact}\u0000${factKey(f.fact, f.value) ?? ''}`;
