// The ledger export the extractor reads for the switched projects (koine/0.3/A05/T02 D3; ADR-0076
// decisions 8, 10 and 15; koine's docs/governance/metadata.md, 台账, 导出、对账与重建 and 指向页).
//
// - Which projects: the ledger effectivity table (台账生效表, T55) of docs/governance/tracking.md at the
//   commit read, by the run's table spec and the one reader of the table (ledger/agent/effectivity.ts,
//   as the gate and the agent read it). A project whose row says 台账 is switched at that commit: its
//   current stage (the row's 阶段) is read from the export and its status page is a pointer page; 影子,
//   已回退 and a project without a row are read from their pages (a rollback reads the page again). With
//   no switched project nothing else is read, so the bundle is byte for byte the one before (共用判据 AT
//   第 2 条; the before-and-after comparison of each PR).
// - Which export: the `ledger` branch of the koine repository (LEDGER_REFS, or ATLAS_LEDGER_REF) at its
//   tip, loaded and checked as the export and the rebuild load it (ledger/export/branch.ts: only the
//   export's files, the events a chain, HEAD.json the last). Of a switched project only the directory of
//   the stage the table names is read, `snapshot/<project>-<stage>/` (0.3's DD-214, OD-D285 question 1:
//   the snapshots of an earlier stage stay on the branch, and a commit whose table names that stage
//   reads them): the rendered page status.md and the snapshots tasks.tsv (T56), decisions.tsv (T57) and
//   findings.tsv (T61), by their header names. A stage the export has not written yet (the
//   instantiation PR of a switched project's new stage) has no page there: its tasks and milestones
//   read PLANNED, NOT RUN (info `ledger-export-pending`).
// - The instantiation of a switched project's new stage S (koine/0.3/A04/T03 D3, 0.3's DD-373;
//   metadata.md 旧阶段的快照): when the export has no page of S and the table at the commit the run
//   stands on (`standsOn`: the first parent of the commit read, a working tree's branch base) names an
//   earlier stage S0 of the project in 台账 whose rendered page the export holds, S0's directory is read
//   too, as when the table named S0 (it is still the current stage there): its rendered page, tasks.tsv,
//   decisions.tsv and findings.tsv (LedgerStage.prior; `stageReads` gives both), so its decisions and
//   findings stay defined for the ADRs and records that name them. S reads PLANNED, NOT RUN as before.
//   A commit whose first parent names S too (a later entry of the merge queue, a pull request read
//   after the merge before the export writes S) reads as before (0.3's DD-378).
// - The events are replayed with the shared projection (atlas/shared/ledger/projection.ts; one
//   judgment, ADR-0076 decision 4) for the criteria a claim leaves pending or rejected (T56 writes no
//   rejected criteria) and the cutover commits; their claims give the ledger group of /quality
//   (ledgerQuality below).
//
// The diagnostics: `ledger-table-row` (error: a T55 row the extractor cannot read; the project is read
// from its pages), `ledger-export-missing` (error: a switched project and no `ledger` branch),
// `ledger-export-unreadable` (error: the branch is not what the export writes), `ledger-export-pending`
// (info). Sources on the branch are `SourceRef`s at the branch commit (the site links them there).

import type { Diagnostic, LedgerInfo, ProjectId, SourceRef } from '../../shared/model.ts';
export { seqLine } from '../../shared/ledger-refs.ts';
import { groupOfEvent, replay, type Group, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { BranchError, loadBranch, EVENTS_FILE } from '../../ledger/export/branch.ts';
import { derivedPage } from '../../ledger/export/snapshot.ts';
import { fromRoot, toRoot } from '../../ledger/import/links.ts';
import { effectivityRowsWith } from '../../ledger/agent/effectivity.ts';
import { ledgerSpec } from '../../ledger/spec-json.ts';
import { diag, sourceRef, type ExtractCtx, type Snapshot } from './context.ts';
import type { GitRepo } from './git.ts';
import { tableSpec } from './spec.ts';
import { readTsv, tsvList, tsvValue } from './tsv.ts';
import { vocab } from './vocab.ts';

/** The page of the ledger effectivity table (T55). */
export const EFFECTIVITY_PAGE = 'docs/governance/tracking.md';
/** The refs the `ledger` branch is read at, the first that resolves (ATLAS_LEDGER_REF names another). */
export const LEDGER_REFS = ['origin/ledger', 'ledger'];
export const LEDGER_STATES = ['影子', '台账', '已回退'] as const;
export type LedgerState = (typeof LEDGER_STATES)[number];
/** The state of a switched project. */
export const SWITCHED: LedgerState = '台账';
const STAGE = /^[0-9]+\.[0-9]+$/;
/** The work state cell of a switched project's row of the progress overview (T16; metadata.md#指向页). */
export const STATE_FROM_LEDGER = '见台账';

/** One row of the effectivity table. */
export interface EffectivityRow { project: string; stage: string; state: LedgerState; line?: number }

/** The directory of a stage's snapshots and its rendered page on the `ledger` branch. */
export const stageDir = (project: string, stage: string) => `snapshot/${project}-${stage}`;
export const renderedPage = (project: string, stage: string) => `${stageDir(project, stage)}/status.md`;
/** The status page of a stage on main (the index page of a split stage; its milestone pages are beside it). */
export const statusPagePath = (project: string, stage: string) => `progress/projects/${project}-${stage}.md`;

/**
 * The rendered page as the stage's status page writes it (koine/0.3/A05/T02 inventory no 75): the export writes the
 * page's relative links relative to the snapshot (`../history/…` → `../../progress/history/…`); here they are rebased
 * back to the status page's place with the importer's and the renderer's rebasing (ledger/import/links.ts), so a
 * status note has the characters it has on the page (TS-19's limit) and a link resolves where it does on the page (a
 * link to one of the page's headings names the status page, not the snapshot).
 */
export function pageForm(text: string, project: string, stage: string): string {
  return fromRoot(toRoot(text, renderedPage(project, stage)), statusPagePath(project, stage));
}

/** A row of T56 (tasks.tsv) as the extractor reads it; `work` is the task's work state in the join (DD-352). */
export interface TaskRow { work: string; verdict: string; start?: 'pending' | 'effective'; slot?: boolean; checked: string[]; pending: string[]; seq?: number }
/** A row of T61 (findings.tsv). */
export interface FindingRow { stage: string; state: string; pending?: string; seq?: number }

/** One switched project: the stage read and what the export holds of it. */
export interface LedgerStage {
  project: ProjectId;
  stage: string;
  /**
   * The stage it switched at (the `cutover` event's; the current stage without one): its stages from there on are
   * the ledger's, their status pages pointer pages; of those before the current one (closed after the switch) the
   * export's directory is not read (DD-214), their tasks' states are the ledger's (the projection's).
   */
  since: string;
  dir: string;
  /**
   * The rendered page as its status page writes it (pageForm; its relative links resolve from statusPagePath, its sources
   * stay at renderedPage on the branch); undefined when the export has not written the stage yet.
   */
  page?: string;
  /**
   * The page's head carries the mark of derived milestone rows (ledger/export/snapshot.ts DERIVED_MARK; koine/0.3/A05/T06
   * D3): its milestone rows are judged against `tasks` (sources/stage-pages.ts), errors with the mark, info without.
   */
  derived?: boolean;
  tasks?: Map<string, TaskRow>;
  findings?: Map<string, FindingRow>;
  /** T57: decision → seq. */
  decisions?: Map<string, number | undefined>;
  /**
   * The stage the table names at the commit the run stands on, read beside this one while the export has not written
   * this one (the instantiation of a new stage; koine/0.3/A04/T03 D3): as when the table named it, with its rendered
   * page; this stage's `since` is at most its.
   */
  prior?: LedgerStage;
}

/** A claim event of a switched project (main group). */
export interface LedgerClaim {
  seq: number;
  verb: 'propose' | 'confirm' | 'reject';
  project: string;
  subject: string;
  claim: string;
  record: string;
  at: string;
  /** `criteria_checked` (the subject's criteria) and `criteria_others` (criterion references of other tasks). */
  criteria: string[];
  others: string[];
  reason?: string;
  commit?: string;
}

export interface LedgerView {
  /** The effectivity table at the commit read (empty without one). */
  rows: EffectivityRow[];
  /** The switched projects, by project key. */
  switched: Map<string, LedgerStage>;
  /** The branch read (only with a switched project). */
  ref?: string;
  sha?: string;
  head?: { seq: number; hash: string; reconciledThrough?: string; exportedAt?: string };
  /** The events files and the seqs each holds, oldest first. */
  files: { file: string; first: number; last: number }[];
  /** The main group of the exported events' projection (undefined without a ledger spec), the spec and the events. */
  group?: Group;
  spec?: LedgerSpec;
  events?: readonly LedgerEvent[];
  claims: LedgerClaim[];
  /** The commits a `claim.confirm` or `record.merged` names. */
  merged: Set<string>;
  diagnostics: Diagnostic[];
}

/** No switched project: what every run before the first cutover reads. */
const NONE = (rows: EffectivityRow[] = [], diagnostics: Diagnostic[] = []): LedgerView => ({ rows, switched: new Map(), files: [], claims: [], merged: new Set(), diagnostics });

/**
 * The rows of the effectivity table in tracking.md's text, read by the one reader of the table
 * (ledger/agent/effectivity.ts `effectivityRowsWith`, with the run's table spec; koine/0.3/A05/T01 D3,
 * inventory row 51), as the gate and the agent read them. A table that does not read is the error
 * `ledger-table-row` and every project is read from its pages (the gate's `ledgerOf` reads no project in
 * the ledger then either); a row whose project is no project key, or a project's second row, is the same
 * error and that project is read from its pages. `line` is where the row is (for the sources only).
 */
export function effectivityTable(text: string | undefined, src: (line?: number) => SourceRef): { rows: EffectivityRow[]; diagnostics: Diagnostic[] } {
  const rows: EffectivityRow[] = [];
  const diagnostics: Diagnostic[] = [];
  const spec = tableSpec();
  if (text === undefined || !spec) return { rows, diagnostics };
  let read: readonly { project: string; stage: string; state: string }[];
  try {
    read = effectivityRowsWith(text, spec);
  } catch (e) {
    diagnostics.push(diag('error', 'ledger-table-row', `${EFFECTIVITY_PAGE}: the ledger effectivity table (T55) does not read: ${(e as Error).message}; every project is read from its pages`, src(sectionLine(text))));
    return { rows, diagnostics };
  }
  const projects = new Set<string>(vocab().projects);
  for (const r of read) {
    const project = r.project.replace(/`/g, '').trim();
    const line = rowLine(text, project);
    const why = !projects.has(project) ? `${JSON.stringify(project)} is not a project key`
      : rows.some(x => x.project === project) ? `${project} has a second row` : undefined;
    if (why) {
      diagnostics.push(diag('error', 'ledger-table-row', `${EFFECTIVITY_PAGE}: the ledger effectivity table (T55): ${why}; the project is read from its pages`, src(line)));
      continue;
    }
    rows.push({ project, stage: r.stage, state: r.state as LedgerState, ...(line !== undefined ? { line } : {}) });
  }
  return { rows, diagnostics };
}

const SECTION_HEAD = /^## 台账生效表[ \t]*$/;
/** The line of the effectivity table's heading. */
function sectionLine(text: string): number | undefined {
  const i = text.split('\n').findIndex(l => SECTION_HEAD.test(l));
  return i === -1 ? undefined : i + 1;
}
/** The line of `project`'s row under the effectivity table's heading (the first; a source, not a reading of the row). */
function rowLine(text: string, project: string): number | undefined {
  const lines = text.split('\n');
  const from = lines.findIndex(l => SECTION_HEAD.test(l));
  if (from === -1) return undefined;
  for (let i = from + 1; i < lines.length && !/^## /.test(lines[i]); i++) {
    const first = /^\|([^|]*)\|/.exec(lines[i])?.[1].replace(/`/g, '').trim();
    if (first === project) return i + 1;
  }
  return undefined;
}

/** A TSV snapshot read by its header names: column → raw field per row. */
function snapshotRows(text: string | undefined): Record<string, string>[] | undefined {
  if (text === undefined) return undefined;
  const { table } = readTsv(text);
  return table.rows.map(r => Object.fromEntries(table.header.map((h, i) => [h, r.fields[i] ?? '-'])));
}
const intOf = (f: string | undefined) => (f !== undefined && /^[0-9]+$/.test(f) ? Number(f) : undefined);

function taskRows(text: string | undefined): Map<string, TaskRow> | undefined {
  const rows = snapshotRows(text);
  if (!rows) return undefined;
  const out = new Map<string, TaskRow>();
  for (const r of rows) {
    const task = tsvValue(r.task ?? '-');
    if (!task) continue;
    const start = tsvValue(r.start ?? '-');
    const slot = tsvValue(r.slot ?? '-');
    out.set(task, {
      work: tsvValue(r.work_state ?? '-') ?? '', verdict: tsvValue(r.verdict ?? '-') ?? '',
      ...(start === '待证' ? { start: 'pending' as const } : start === '生效' ? { start: 'effective' as const } : {}),
      ...(slot === '是' ? { slot: true } : slot === '否' ? { slot: false } : {}),
      checked: tsvList(r.criteria_checked ?? '-'), pending: tsvList(r.criteria_pending ?? '-'),
      ...(intOf(r.seq) !== undefined ? { seq: intOf(r.seq) } : {}),
    });
  }
  return out;
}

function findingRows(text: string | undefined): Map<string, FindingRow> | undefined {
  const rows = snapshotRows(text);
  if (!rows) return undefined;
  const out = new Map<string, FindingRow>();
  for (const r of rows) {
    const id = tsvValue(r.id ?? '-');
    if (!id) continue;
    const pending = tsvValue(r.pending ?? '-');
    out.set(id, { stage: tsvValue(r.stage ?? '-') ?? '', state: tsvValue(r.state ?? '-') ?? '', ...(pending ? { pending } : {}), ...(intOf(r.seq) !== undefined ? { seq: intOf(r.seq) } : {}) });
  }
  return out;
}

function decisionRows(text: string | undefined): Map<string, number | undefined> | undefined {
  const rows = snapshotRows(text);
  if (!rows) return undefined;
  return new Map(rows.flatMap(r => { const id = tsvValue(r.id ?? '-'); return id ? [[id, intOf(r.seq)] as const] : []; }));
}

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

/** The claims of the switched projects among the events (main group), in seq order. */
function claimsOf(spec: LedgerSpec | undefined, events: readonly LedgerEvent[], switched: ReadonlySet<string>): { claims: LedgerClaim[]; merged: Set<string> } {
  const claims: LedgerClaim[] = [];
  const merged = new Set<string>();
  for (const ev of events) {
    if (!switched.has(ev.project)) continue;
    if (spec ? groupOfEvent(spec, ev) !== 'main' : ev.mode === 'shadow') continue;
    const pl = isObj(ev.payload) ? ev.payload : {};
    if (ev.type === 'record.merged' && str(pl.commit)) merged.add(str(pl.commit)!);
    const m = /^claim\.(propose|confirm|reject)$/.exec(ev.type);
    if (!m) continue;
    const values = isObj(pl.values) ? pl.values : {};
    const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
    const c: LedgerClaim = {
      seq: ev.seq, verb: m[1] as LedgerClaim['verb'], project: ev.project, subject: ev.subject, claim: str(pl.claim) ?? '',
      record: str(pl.record) ?? '', at: str(ev.at) ?? '', criteria: list(values.criteria_checked), others: list(values.criteria_others),
      ...(str(pl.reason) ? { reason: str(pl.reason) } : {}), ...(str(pl.commit) ? { commit: str(pl.commit) } : {}),
    };
    if (c.commit) merged.add(c.commit);
    claims.push(c);
  }
  return { claims, merged };
}

/**
 * The main commit a run of the extractor stands on: a working tree's branch base (where its branch leaves origin/main),
 * else the first parent of the commit read (a pull request's test merge commit: main's head; a merge commit on main: the
 * main before it), else the commit read.
 */
export async function standsOn(ctx: Pick<ExtractCtx, 'build' | 'buildHead' | 'branch'>): Promise<string> {
  if (ctx.branch) return ctx.branch.base;
  const parent = (await ctx.build.tryRun(['rev-parse', '--verify', '--quiet', '--end-of-options', `${ctx.buildHead}^1`]))?.trim();
  return parent || ctx.buildHead;
}

/** The `ledger` branch's commit: ATLAS_LEDGER_REF when set, else the first of LEDGER_REFS that resolves. */
async function ledgerTip(repo: GitRepo, env: NodeJS.ProcessEnv): Promise<{ ref: string; sha: string } | undefined> {
  return repo.resolveHead(env.ATLAS_LEDGER_REF ? [env.ATLAS_LEDGER_REF] : LEDGER_REFS);
}

/**
 * The ledger view of the koine commit `snap` reads, from `repo` (its git repository; the `ledger` branch
 * is a branch of it). Reads only tracking.md when no project is switched. `read` (project → stage) gives
 * projects that are not switched and are read from the export as if they were, at that stage: the
 * shadow comparison's export side (koine/0.3/A05/T02 D4, ledger/shadow/); a run of the extractor gives none.
 * `parent`: the commit the run stands on (standsOn), whose table gives the stage read beside a new one
 * (LedgerStage.prior), asked for only when a switched stage has no rendered page; by default the first parent of a
 * commit read, none for a working tree.
 */
export async function readLedgerView(snap: Snapshot, repo: GitRepo, env: NodeJS.ProcessEnv = process.env, read?: ReadonlyMap<string, string>, parent?: () => Promise<string | undefined>): Promise<LedgerView> {
  const text = await snap.readText(EFFECTIVITY_PAGE);
  const table = effectivityTable(text, line => snap.src(EFFECTIVITY_PAGE, line));
  const switchedRows = table.rows.filter(r => r.state === SWITCHED);
  for (const [project, stage] of read ?? []) if (!switchedRows.some(r => r.project === project)) switchedRows.push({ project, stage, state: SWITCHED });
  if (switchedRows.length === 0) return NONE(table.rows, table.diagnostics);
  const view = NONE(table.rows, table.diagnostics);
  const tip = await ledgerTip(repo, env);
  if (!tip) {
    view.diagnostics.push(diag('error', 'ledger-export-missing', `${switchedRows.map(r => r.project).join(', ')} switched to the ledger (${EFFECTIVITY_PAGE}, T55), but the repository has no ledger branch (${(env.ATLAS_LEDGER_REF ? [env.ATLAS_LEDGER_REF] : LEDGER_REFS).join(', ')}); their stages are read as PLANNED, NOT RUN`, snap.src(EFFECTIVITY_PAGE, switchedRows[0].line)));
    for (const r of switchedRows) view.switched.set(r.project, { project: r.project as ProjectId, stage: r.stage, since: r.stage, dir: stageDir(r.project, r.stage) });
    return view;
  }
  view.ref = tip.ref;
  view.sha = tip.sha;
  const src = (path: string, line?: number) => sourceRef(repo.key, tip.sha, path, line);
  let events: LedgerEvent[] = [];
  try {
    const entries = new Map((await repo.lsTree(tip.sha)).map(e => [e.path, { mode: e.mode, type: 'blob', id: e.blob }]));
    const branch = await loadBranch({ entries: async () => entries, read: (commit, file) => repo.readFile(commit, file) }, tip.sha);
    events = branch.events;
    const head = JSON.parse((await repo.readFile(tip.sha, 'HEAD.json')) ?? '{}') as Record<string, unknown>;
    view.head = {
      seq: branch.head.seq, hash: branch.head.hash,
      // `reconciled_through` is the main commit the reconciler is through, 0 before its first (the exporter's).
      ...(typeof head.reconciled_through === 'string' && head.reconciled_through !== '' ? { reconciledThrough: head.reconciled_through } : {}),
      ...(typeof head.exported_at === 'string' ? { exportedAt: head.exported_at } : {}),
    };
    let at = 0;
    for (const file of [...entries.keys()].filter(f => EVENTS_FILE.test(f)).sort()) {
      const n = ((await repo.readFile(tip.sha, file)) ?? '').split('\n').filter(l => l !== '').length;
      if (n > 0) view.files.push({ file, first: at + 1, last: at + n });
      at += n;
    }
  } catch (e) {
    if (!(e instanceof BranchError)) throw e;
    view.diagnostics.push(diag('error', 'ledger-export-unreadable', `the ledger branch ${tip.ref} at ${tip.sha.slice(0, 8)} is not what the export writes: ${e.message}; the switched projects' stages are read as PLANNED, NOT RUN`, src('HEAD.json')));
    for (const r of switchedRows) view.switched.set(r.project, { project: r.project as ProjectId, stage: r.stage, since: r.stage, dir: stageDir(r.project, r.stage) });
    return view;
  }
  let spec: LedgerSpec | undefined;
  try {
    spec = tableSpec() ? ledgerSpec(tableSpec()!) : undefined;
  } catch {
    spec = undefined;
  }
  if (spec) {
    view.group = replay(spec, events).groups.main;
    view.spec = spec;
  }
  view.events = events;
  const switched = new Set(switchedRows.map(r => r.project));
  Object.assign(view, claimsOf(spec, events, switched));
  /** A stage's directory as the table naming that stage reads it. */
  const stageRead = async (project: string, at: string): Promise<LedgerStage> => {
    const dir = stageDir(project, at);
    const file = (name: string) => repo.readFile(tip.sha, `${dir}/${name}`);
    const [page, tasks, findings, decisions] = await Promise.all([file('status.md'), file('tasks.tsv'), file('findings.tsv'), file('decisions.tsv')]);
    const cut = view.group?.cutovers[project];
    const since = cut?.state === 'cutover' && STAGE.test(cut.stage) && compareStages(cut.stage, at) <= 0 ? cut.stage : at;
    const stage: LedgerStage = { project: project as ProjectId, stage: at, since, dir };
    if (page !== undefined) stage.page = pageForm(page, project, at);
    if (page !== undefined && derivedPage(page)) stage.derived = true;
    const t = taskRows(tasks), f = findingRows(findings), d = decisionRows(decisions);
    if (t) stage.tasks = t;
    if (f) stage.findings = f;
    if (d) stage.decisions = d;
    return stage;
  };
  // The table at the commit the run stands on, read once and only for a stage the export has not written.
  let before: Promise<EffectivityRow[]> | undefined;
  const parentRows = (): Promise<EffectivityRow[]> => (before ??= (async () => {
    const at = parent ? await parent() : snap.worktree ? undefined : (await repo.tryRun(['rev-parse', '--verify', '--quiet', '--end-of-options', `${snap.sha}^1`]))?.trim();
    if (!at) return [];
    return effectivityTable(await repo.readFile(at, EFFECTIVITY_PAGE), () => snap.src(EFFECTIVITY_PAGE)).rows;
  })());
  for (const r of switchedRows) {
    const stage = await stageRead(r.project, r.stage);
    if (stage.page === undefined) {
      // A new stage the export has not written (koine/0.3/A04/T03 D3): the stage of the first parent's row is read beside it.
      const was = table.rows.includes(r) ? (await parentRows()).find(x => x.project === r.project && x.state === SWITCHED) : undefined;
      const prior = was && STAGE.test(was.stage) && compareStages(was.stage, r.stage) < 0 ? await stageRead(r.project, was.stage) : undefined;
      const also = prior?.page !== undefined ? `; ${prior.stage}, the stage of the table at the commit the run stands on, is read from ${prior.dir}/ as that table reads it (koine/0.3/A04/T03 D3)` : '';
      if (prior?.page !== undefined) {
        stage.prior = prior;
        if (compareStages(prior.since, stage.since) < 0) stage.since = prior.since;
      }
      view.diagnostics.push(diag('info', 'ledger-export-pending', `${r.project} ${r.stage}: the export has no ${renderedPage(r.project, r.stage)} yet (a stage it has not written); its tasks and milestones read PLANNED, NOT RUN${also}`, snap.src(EFFECTIVITY_PAGE, r.line)));
    }
    view.switched.set(r.project, stage);
  }
  return view;
}

/** Every stage read of the switched projects: each one's stage and the stage read beside it (LedgerStage.prior). */
export function stageReads(view: Pick<LedgerView, 'switched'>): LedgerStage[] {
  return [...view.switched.values()].flatMap(s => (s.prior ? [s, s.prior] : [s]));
}

const views = new WeakMap<Snapshot, Promise<LedgerView>>();

/**
 * The ledger view of `ctx`'s commit, read once per snapshot (every extractor of a run shares it); `read` as for
 * readLedgerView, given by the first call (extractor/main.ts, before the extractors); the commit it stands on is
 * standsOn's when the context has its head, asked for only when readLedgerView needs it.
 */
export function ledgerViewOf(ctx: Pick<ExtractCtx, 'snap' | 'build'> & Partial<Pick<ExtractCtx, 'buildHead' | 'branch'>>, env: NodeJS.ProcessEnv = process.env, read?: ReadonlyMap<string, string>): Promise<LedgerView> {
  let v = views.get(ctx.snap);
  if (!v) {
    const head = ctx.buildHead;
    v = readLedgerView(ctx.snap, ctx.build, env, read, head === undefined ? undefined : () => standsOn({ build: ctx.build, buildHead: head, ...(ctx.branch ? { branch: ctx.branch } : {}) }));
    views.set(ctx.snap, v);
  }
  return v;
}

/** A source on the `ledger` branch at the commit the view read. */
export function ledgerSrc(view: LedgerView, repo: string, path: string, line?: number): SourceRef {
  return sourceRef(repo, view.sha ?? '', path, line);
}

/** Order of two stages `x.y` by their numbers. */
export function compareStages(a: string, b: string): number {
  const [x, y] = [a.split('.').map(Number), b.split('.').map(Number)];
  return x[0] - y[0] || x[1] - y[1];
}

/** Whether `stage` of `project` is the ledger's: a switched project's stage from the one it switched at on. */
export function isLedgerStage(view: LedgerView, project: string, stage: string | undefined): boolean {
  const s = view.switched.get(project);
  return !!s && stage !== undefined && STAGE.test(stage) && compareStages(stage, s.since) >= 0 && compareStages(stage, s.stage) <= 0;
}

/**
 * Whether the export gives a row of a switched stage's rendered page that the plan of the commit read does not define or
 * has cancelled (koine/0.3/A05/T07 D5 (d); 0.3's DD-417, DD-409): the page carries the mark of derived rows (`derived`,
 * DERIVED_MARK of ledger/export/snapshot.ts) and the T56 (`tasks.tsv`) of the same export lists the task, or of a
 * milestone a task of it (the renderer writes a milestone row for each milestone T56 has tasks of). Its task and
 * milestone tables are derived from that T56, which the export takes from the plan it read: newer than the commit read
 * when a plan change added the task since, and listing a cancelled task while the ledger has events of it. Such a row is
 * info in the stage checks (`stage-status-undefined`, `stage-status-cancelled`) and the join (`join-status-unknown`);
 * a row T56 does not list is the export's error and is reported as before, and so is every row of a page without the
 * mark (an export before it) or in git (a project not switched, or rolled back).
 */
export function exportGives(id: string, read: { derived?: boolean; tasks?: ReadonlyMap<string, unknown> } | undefined): boolean {
  if (!read?.derived || !read.tasks) return false;
  if (read.tasks.has(id)) return true;
  const under = `${id}/`;
  for (const task of read.tasks.keys()) if (task.startsWith(under)) return true;
  return false;
}

/** What the message of such a row adds (exportGives). */
export const EXPORT_GIVES = 'the rendered page has the mark of derived rows and the T56 (tasks.tsv) of the same export lists it: the row is the export\'s reading of its own plan, not that of the commit read, so this is info (koine/0.3/A05/T07)';

/**
 * The switched project of a status page when it is a pointer page: a page (the index or a milestone page) of a stage
 * that is the ledger's (isLedgerStage), the current one or one closed after the switch.
 */
export function pointerOf(view: LedgerView, project: string, stage: string | undefined): LedgerStage | undefined {
  return isLedgerStage(view, project, stage) ? view.switched.get(project) : undefined;
}

/**
 * The finding and decision numbers the export holds of the switched projects (T61 `findings.tsv`, T57
 * `decisions.tsv` of the stages read, stageReads): with the bundle's, what the gate takes as defined in a data file's `id`
 * column (extractor/spec-gate.ts definitionsOf; 0.3's DD-230). A switched project's pointer page has no
 * register, and its rendered page holds only the imported rows: a finding or decision the ledger took
 * after the import is in these files alone.
 */
export function exportedIds(view: LedgerView): { findings: Set<string>; decisions: Set<string> } {
  const findings = new Set<string>(), decisions = new Set<string>();
  for (const s of stageReads(view)) {
    for (const id of s.findings?.keys() ?? []) findings.add(id);
    for (const id of s.decisions?.keys() ?? []) decisions.add(id);
  }
  return { findings, decisions };
}

/** What the bundle says of the view (Core.ledger); undefined without a switched project or a branch. */
export function ledgerInfo(view: LedgerView): LedgerInfo | undefined {
  if (view.switched.size === 0 || !view.sha || !view.ref || !view.head) return undefined;
  const closed: Record<string, string> = {};
  const koine = view.switched.get('koine');
  for (const [id, f] of koine?.findings ?? []) if (f.stage && f.stage !== `koine/${koine!.stage}`) closed[id] = f.stage;
  return {
    ref: view.ref, sha: view.sha, seq: view.head.seq,
    ...(view.head.reconciledThrough !== undefined ? { reconciledThrough: view.head.reconciledThrough } : {}),
    ...(view.head.exportedAt !== undefined ? { exportedAt: view.head.exportedAt } : {}),
    files: view.files,
    switched: [...view.switched.values()].map(s => ({ project: s.project, stage: s.stage, dir: s.dir, since: s.since })),
    ...(Object.keys(closed).length > 0 ? { closedStageFindings: closed } : {}),
  };
}
