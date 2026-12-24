// The checks of the stage plans and status pages that koine/0.3/A01/T01 batch 1 moved from
// scripts/check_krepi_stages.py (the reading of the plans, the dependency graph and the entries of guardrail 9;
// progress/data/koine-0.3/a01-t01-port-map.tsv names each Python function and test and where it went). Every
// judgment is an error, as the checker's were, with the checker's message; the codes are below.
//
// The founded projects of the project key table use the stage format (lib/projects.ts; koine/0.3/A02/T02), each checked
// on its own with its prefix and the streams of its row (stageProjects): krepi, kalyx and kosmo (F, P, V), kyto (E, M,
// H) and koine (G, C, A, X) at the time of writing. For a project <p>, every stage plan
// plans/<p>-<x.y>.md and its status page progress/projects/<p>-<x.y>.md are read; a stage split by milestone
// (ADR-0066) adds the milestone pages <p>-<x.y>-<m>.md beside both, in the order of the milestone rows of the
// index plan, whose rows count as the stage's (the sections stay on the index pages).
//
// The tables are read by the table spec (lib/spec.ts, docs/governance/metadata.md#表类型): on a plan page the
// rows of the milestone, task and cancelled-task tables (T01, T02, T05) whose first cell starts with "<p>/" are
// definitions, or cancellations within the `## 取消的任务` section of the index plan; on a status page the rows
// of the status tables (T08, T09) are status rows; the queue is the first T04 table of `## 推进队列`
// (plans-stage.ts queueTable, the one reading of DD-169); checkpoints are the rows of the T03 tables of
// `## 版本检查点`. A table is of a type by its header wherever it stands on the page (the section of the spec's
// summary table is the gate's, koine/0.3/A00/T02); the plan of a closed stage is read with the old headers of
// lib/legacy.ts too. The checker read every table row that starts with an ID: rows of other tables are no
// longer definitions or status rows (the port map lists it).
//
// - Pages (`stage-page-missing`, `stage-page-unpaired`, `stage-page-row`, `stage-page-undefined`): every stage
//   has its status page; a milestone page comes in a pair, holds the task rows of its milestone and names a
//   milestone the stage plan defines.
// - IDs and definitions (`stage-id-invalid`, `stage-id-stage`, `stage-definition-duplicate`,
//   `stage-definition-row`, `stage-parent-missing`): a row's ID is the project's and of the stage of its file,
//   defined once, in a row of six cells (a task) or three (a milestone), and a task's milestone is defined.
// - Cancellations (`stage-cancellation-row`, `stage-cancellation-duplicate`, `stage-cancelled-defined`,
//   `stage-dep-cancelled`, `stage-status-cancelled`, `stage-queue-cancelled`, `stage-cancelled-named`,
//   `stage-range-cancelled`): a row of four cells naming a task of the stage, once; the ID is not defined,
//   depended on, given a status row, queued or named outside the cancelled-task tables (the stage plan's
//   section and krepi's `### 作废编号` of the retired ID ledger), history and decisions.
// - Dependencies (`stage-dep-undefined`, `stage-dep-later`, `stage-dep-foreign`, `stage-dep-performance`,
//   `stage-dep-cycle`): defined, of the same or an earlier stage, no other project's ID in the
//   dependency cells of a project whose 依赖可跨项目 is not 是, feature and verification work not waiting on
//   performance work, no cycle.
// - Status rows (`stage-status-row`, `stage-status-duplicate`, `stage-status-note`, `stage-status-unpassed`,
//   `stage-status-undefined`, `stage-status-missing`, `stage-complete-dependency`): four cells with a work state
//   and a result of the spec's words, one row per ID, a note of at most STATUS_NOTE_LIMIT characters (TS-19),
//   COMPLETE with PASS or QUALIFIED (or FAILED in P work), an ID the plan defines, a row for every milestone,
//   COMPLETE only when its dependencies (a milestone's: its tasks) are. On a switched stage's rendered page with the mark,
//   a row of a task (or milestone) the plan read does not define or has cancelled that the T56 of the same export lists
//   is info (`stage-status-undefined`, `stage-status-cancelled`; lib/ledger-view.ts exportGives, koine/0.3/A05/T07).
// - The queue (`stage-queue-missing`, `stage-queue-position`, `stage-queue-foreign`, `stage-queue-duplicate`,
//   `stage-queue-unqueued`, `stage-queue-order`, `stage-queue-dependency`; TS-17): positions from 1 without gaps,
//   each task of the stage once, after the unfinished tasks it depends on (a milestone reference standing for
//   its tasks).
// - Checkpoints (`stage-checkpoint-tags`, `stage-checkpoint-row`, `stage-checkpoint-overlap`,
//   `stage-checkpoint-positions`, `stage-checkpoint-missing`, `stage-checkpoint-order`,
//   `stage-checkpoint-reserved`; ADR-0019): tags in order, rows of five cells, a partition of the stage's tasks
//   closed under dependencies, the positions of each checkpoint's tasks, the reserved tasks (the queue's 预留
//   column) in the last checkpoint.
// - Guardrails 2 and 9 (`stage-handoffs`, `stage-depth`, `stage-depth-unstated`, `stage-depth-differs`): a task
//   receives at most HANDOFF_LIMIT cross-milestone handoffs (rows of other milestones whose 不含 cell names it); the
//   chain of unfinished tasks is at most the limit in the small table 链深上限 (T63) of the project's delivery plan. A
//   delivery plan that does not give it in one table of one row with a positive integer is reported and its depth not
//   judged. A sentence of its guardrails that states another number is reported too, and the depth judged by the table
//   (`depthLimit`); no limit is written here. The counts (stages, milestones, tasks, depth, handoffs, BLOCKED tasks and
//   their downstream, cancelled tasks, checkpoints) are `StageCounts`.
// - References in every document outside history and decisions (`stage-reference-undefined`,
//   `stage-range-invalid`, `stage-range-undefined`): an ID of the project and the members of a range are defined;
//   kyto's retired IDs (`stage-retired`) only in the history, decisions, archive, research and proposals
//   directories (the current kyto proposals excepted) and the ID migration ledgers.
//
// - The status pages (sources/stage-pages.ts, batch 2): the findings register of each status page and its reserved
//   tasks against "下一步", and the status rows and "下一步" of the current status pages; they run after the checks
//   above and before the references, in the checker's order.
// - krepi's retired ID ledger (sources/id-ledger.ts, batch 3: `ledger-place`, `ledger-retired`), when krepi has a
//   stage plan; it runs before the references, as the checker's did.
// - The progress overview (sources/stage-pages.ts checkOverview, batch 3: `readme-project-table`,
//   `readme-project-row`, `readme-record-link`, `readme-state-value`, `readme-state-stale`; `readme-record-stage`, its
//   stage against the ledger effectivity table), once after the projects on a run of all of them, as check-docs ran the
//   checker's validate_overview after the five projects.
//
// `checkStages` is pure (the Markdown documents in, diagnostics and counts out); `extractStages` reads koine at the
// commit of the run.

import type { Diagnostic, Entity, ProjectId, Project, SourceRef, Version } from '../../shared/model.ts';
import type { MdDoc } from '../../parse/md.ts';
import { diag, emptyPart, isMarkdownDocument, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { closedWork, compareStages, EXPORT_GIVES, exportGives, ledgerSrc, ledgerViewOf, renderedPage } from '../lib/ledger-view.ts';
import { parsePage, remember } from '../lib/memory.ts';
import { mayNameOthers, projectNames } from '../lib/projects.ts';
import { bindTable, headerText, historyRun, tableSpec } from '../lib/spec.ts';
import { proseLines } from './front-matter.ts';
import { queueReserved, queueTable, taskTables } from './plans-stage.ts';
import { bare, ident, sectionSpan, stageLetters, stageStreams, typedRows } from './stage-read.ts';
import { checkOverview, checkStagePages, currentStatusPages, type StageRead } from './stage-pages.ts';
import { checkLedger, LEDGER } from './id-ledger.ts';

/** A project in the stage format. */
export interface StageProject {
  name: ProjectId;
  /** Its stream letters. */
  streams: string;
  /** Its retired ID ledger, checked against LEDGER_SHA256 (sources/id-ledger.ts). */
  ledger?: string;
  /** Pages that keep cancelled IDs besides the stage plans: the path and the heading of the section. */
  cancelledTables: readonly { path: string; heading: string; depth: number }[];
  /** Whether a dependency cell names only this project's IDs (cross-project prerequisites in the criteria). */
  ownDependenciesOnly: boolean;
  /** Patterns of retired IDs (anchored), the project name each starts with and why each is retired. */
  retired: readonly { name: string; pattern: RegExp; reason: string }[];
}

const WORK = new Set(['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE']);
const RESULT = new Set(['NOT RUN', 'PASS', 'FAILED', 'QUALIFIED']);
/** Cells of a task row and a milestone row (task-scoping 任务行). */
export const TASK_COLUMNS = 6;
export const MILESTONE_COLUMNS = 3;
export const CANCELLED_COLUMNS = 4;
export const CHECKPOINT_COLUMNS = 5;
/** TS-19: a status note links to history instead of narrating it. */
export const STATUS_NOTE_LIMIT = 300;
/** Guardrail 2. */
export const HANDOFF_LIMIT = 3;
/** A sentence that states the limit of guardrail 9, which the table T63 gives (depthLimit), its number in emphasis or code too. Other numbers beside it are no limit. */
const DEPTH_TEXT = /链深上限为[\s*`]*(\d+)/g;
const CHECKPOINT_TAG = /^v\d+\.\d+\.\d+(?:-dev\.\d+)?$/;
const POSITIONS = /#(\d+)(?:–#(\d+))?/g;
/** Directories and files where retired IDs are kept (history, decisions, archive, dated research and proposals). */
const RETIRED_EXEMPT = new Set(['history', 'decisions', 'archive', 'research', 'proposals']);
const RETIRED_LEDGER = 'id-migration';
/** The current kyto proposals (plans/kyto.md): not exempt. */
const RETIRED_CURRENT = 'kyto-';
/** A word boundary of an ID: ASCII only, so that an ID next to Chinese text is read whole. */
const B = '(?<![0-9A-Za-z_])';
const E = '(?![0-9A-Za-z_])';

/** An ID of any project in running text; group 1 is its prefix (the streams of the run's projects). */
const anyReference = () => new RegExp(`${B}([a-z]+)/\\d+\\.\\d+/[${stageLetters()}]\\d{2}(?:/T\\d{2})?${E}`, 'g');

/**
 * The projects in the stage format, in the key table's order, and what each sets: the founded projects of the key table
 * with the streams of their rows (lib/projects.ts), krepi's retired ID ledger and cancelled IDs before it retired
 * (ADR-0071), kyto's retired IDs (kyma's and its own of other streams are void, ADR-0036), and whether the dependency
 * cells name only the project's own IDs (its row again, `mayNameOthers`).
 */
export function stageProjects(): StageProject[] {
  const streams = stageStreams();
  return projectNames().founded.map(name => ({
    name, streams: streams[name],
    ...(name === 'krepi' ? { ledger: LEDGER, cancelledTables: [{ path: LEDGER, heading: '作废编号', depth: 3 }] } : { cancelledTables: [] }),
    ownDependenciesOnly: !mayNameOthers(name),
    retired: name === 'kyto' ? [
      { name: 'kyma', pattern: new RegExp(`${B}kyma/\\d+\\.\\d+/[A-Z]\\d{2}(?:/T\\d{2})?${E}`, 'g'),
        reason: 'kyma IDs are void since kyma was merged into kyto (ADR-0036); new IDs: progress/history/kyto/2026-11-10-reinstantiation.md' },
      { name: 'kyto', pattern: new RegExp(`${B}kyto/\\d+\\.\\d+/(?![${streams.kyto}])[A-Z]\\d{2}(?:/T\\d{2})?${E}`, 'g'),
        reason: 'kyto uses only the E, M and H streams (plans/kyto.md)' },
    ] : [],
  }));
}

/** What the checks count for one project (the checker's <p>_stage… counts; written by batch 2, D3). */
export interface StageCounts {
  stages: number;
  milestones: number;
  tasks: number;
  depth: number;
  handoffs: number;
  blocked: number;
  cancelled: number;
  checkpoints: number;
  /** The unfinished tasks that wait on each BLOCKED task, directly or transitively. */
  downstream: Record<string, number>;
}

export interface StagesInput {
  /** The Markdown documents (isMarkdownDocument) by path, as written. */
  files: ReadonlyMap<string, string>;
  /** The plans of closed stages (read with the old headers too). */
  closed?: ReadonlySet<string>;
  /** The projects to check (all of stageProjects by default). */
  projects?: readonly ProjectId[];
  /**
   * The SHA-256 the retired ledger is checked against: LEDGER_SHA256 (sources/id-ledger.ts) by default; the tests give
   * their fixture ledger's, as the checker's tests patched the constant.
   */
  ledgerDigest?: string;
  /**
   * The switched projects (the ledger effectivity table; koine/0.3/A05/T02 D3), by project key: the stage the export
   * gives, its rendered page (undefined while the export has not written the stage) and its slots (T56 `slot`, when
   * the export writes tasks.tsv), and where a line of the rendered page is (its source on the `ledger` branch).
   */
  ledger?: ReadonlyMap<string, SwitchedStage>;
  /** Project → its stage in the ledger effectivity table (T55), of every row: 影子, 台账 and 已回退 (`readme-record-stage`). */
  effective?: ReadonlyMap<string, string>;
  /** The projects rolled back to git → the low findings they took in 台账 (lib/ledger-view.ts lowTaken; koine/0.3/A04/T07 D3). */
  lowTaken?: ReadonlyMap<string, ReadonlySet<string>>;
}

/** A switched project's stage as the stage checks read it (StagesInput.ledger). */
export interface SwitchedStage {
  stage: string;
  /** The stage it switched at (lib/ledger-view.ts LedgerStage.since): the stages from there to `stage` are the ledger's. */
  since?: string;
  page?: string;
  slots?: ReadonlyMap<string, boolean>;
  /**
   * The tasks of the stage's T56 (`tasks.tsv` of the same export): task → its work state and result, against which the
   * milestone rows of the rendered page are judged; `derived`: the page carries the mark of derived milestone rows
   * (sources/stage-pages.ts LedgerRead; koine/0.3/A05/T06 D3).
   */
  tasks?: ReadonlyMap<string, readonly [string, string]>;
  derived?: boolean;
  /**
   * The work states of the tasks of the stages it left (lib/ledger-view.ts closedWork; koine/0.3/A04/T07 D2): what the
   * queues, the dependency depth and the reserved rows take for them. No page of those stages is read here.
   */
  closed?: ReadonlyMap<string, string>;
  src(path: string, line?: number): SourceRef;
}

export interface StagesResult {
  diagnostics: Diagnostic[];
  counts: Map<ProjectId, StageCounts>;
}

/** The regular expressions of one project. */
interface Grammar {
  ident: RegExp;
  reference: () => RegExp;
  range: () => RegExp;
}

function grammar(p: StageProject): Grammar {
  const s = p.streams;
  return {
    ident: new RegExp(`^${p.name}/(\\d+)\\.(\\d+)/([${s}])(\\d{2})(?:/T(\\d{2}))?$`),
    reference: () => new RegExp(`${B}${p.name}/\\d+\\.\\d+/[${s}]\\d{2}(?:/T\\d{2})?${E}`, 'g'),
    // A range names its first member in full and its last by the last segment or in full with the same parent;
    // either side may be in backticks.
    range: () => new RegExp(`${B}(${p.name}/\\d+\\.\\d+/[${s}]\\d{2}(?:/T\\d{2})?)\`?–\`?((?:${p.name}/\\d+\\.\\d+/(?:[${s}]\\d{2}/)?)?[${s}T]\\d{2})${E}`, 'g'),
  };
}

/** The members of the range start–end, or undefined when it is invalid. */
export function rangeMembers(start: string, end: string): string[] | undefined {
  const cut = start.lastIndexOf('/');
  const prefix = start.slice(0, cut), first = start.slice(cut + 1);
  let last = end;
  if (end.includes('/')) {
    const at = end.lastIndexOf('/');
    if (end.slice(0, at) !== prefix) return undefined;
    last = end.slice(at + 1);
  }
  const a = Number(first.slice(1)), b = Number(last.slice(1));
  if (first[0] !== last[0] || a > b) return undefined;
  const out: string[] = [];
  for (let n = a; n <= b; n++) out.push(`${prefix}/${first[0]}${String(n).padStart(2, '0')}`);
  return out;
}

/** IDs of the project named in `text`, the members of valid ranges included. */
function references(text: string, g: Grammar): Set<string> {
  const named = new Set([...text.matchAll(g.reference())].map(m => m[0]));
  for (const m of text.matchAll(g.range())) for (const id of rangeMembers(m[1], m[2]) ?? []) named.add(id);
  return named;
}

const stageOf = (id: string): [number, number] => {
  const m = ident().exec(id)!;
  return [Number(m[1]), Number(m[2])];
};
const stageLabel = (id: string) => stageOf(id).join('.');
const laterStage = (a: string, b: string) => {
  const [x, y] = [stageOf(a), stageOf(b)];
  return x[0] > y[0] || (x[0] === y[0] && x[1] > y[1]);
};
const isTask = (id: string) => ident().exec(id)?.[5] !== undefined;
const parentOf = (id: string) => id.slice(0, id.lastIndexOf('/'));
const sorted = (xs: Iterable<string>) => [...xs].sort();

/** The text without the lines of `span`. */
function outside(lines: readonly string[], span: [number, number]): string {
  return [...lines.slice(0, span[0] - 1), ...lines.slice(span[1])].join('\n');
}

/** One page of a stage: the plan or the status page, the index (milestone undefined) or a milestone's. */
interface StagePage {
  kind: 'plan' | 'state';
  milestone?: string;
  path: string;
}

const MILESTONE_PAGE = /^([a-z]+-\d+\.\d+)-([a-z]\d{2})\.md$/;

/**
 * The pages of the stage whose plan is `plan`: the index plan and status page, then the milestone pages of the
 * documents (milestone the last segment upper-cased), in the order of the milestone rows of the index plan and,
 * after those, of the milestone.
 */
function stagePages(files: ReadonlyMap<string, string>, docs: ReadonlyMap<string, MdDoc>, plan: string, legacy: boolean): { plan: StagePage[]; state: StagePage[] } {
  const name = plan.slice('plans/'.length);
  const stem = name.replace(/\.md$/, '');
  const dirs = { plan: 'plans', state: 'progress/projects' } as const;
  const pages: { plan: Map<string, string>; state: Map<string, string> } = { plan: new Map(), state: new Map() };
  for (const path of files.keys()) {
    const cut = path.lastIndexOf('/');
    const m = MILESTONE_PAGE.exec(path.slice(cut + 1));
    if (!m || m[1] !== stem) continue;
    for (const kind of ['plan', 'state'] as const) if (path.slice(0, cut) === dirs[kind]) pages[kind].set(m[2].toUpperCase(), path);
  }
  const index = docs.get(plan);
  const order = index ? typedRows(index, ['T01', 'T02', 'T05'], legacy).map(r => r.cells[0]).filter(id => ident().test(id) && !isTask(id)).map(id => id.slice(id.lastIndexOf('/') + 1)) : [];
  const place = (m: string) => (order.includes(m) ? order.indexOf(m) : order.length);
  const byPlace = (a: string, b: string) => place(a) - place(b) || (a < b ? -1 : a > b ? 1 : 0);
  return {
    plan: [{ kind: 'plan', path: plan }, ...[...pages.plan.keys()].sort(byPlace).map(m => ({ kind: 'plan' as const, milestone: m, path: pages.plan.get(m)! }))],
    state: [{ kind: 'state', path: `progress/projects/${name}` }, ...[...pages.state.keys()].sort(byPlace).map(m => ({ kind: 'state' as const, milestone: m, path: pages.state.get(m)! }))],
  };
}

/**
 * The pages of the stage whose plan is `plan` (plans/<p>-<x.y>.md) in `files`, as [milestone, path] (the index pages
 * first, milestone undefined; the checker's stage_documents).
 */
export function stageDocuments(files: ReadonlyMap<string, string>, plan: string, legacy = false): { plan: [string | undefined, string][]; state: [string | undefined, string][] } {
  const text = files.get(plan);
  const pages = stagePages(files, new Map(text === undefined ? [] : [[plan, parsePage(text)]]), plan, legacy);
  return { plan: pages.plan.map(x => [x.milestone, x.path]), state: pages.state.map(x => [x.milestone, x.path]) };
}

/** Where a judgment points: a path and maybe a line. */
type At = { path: string; line?: number };

/**
 * The words the prose of a page writes before a slash and a digit: an ID or a range of a project starts with its name
 * there, so that a page without such a word that ends with the name holds none.
 */
const namesIn = (text: string) => remember('stage-names', text,
  () => [...new Set([...proseLines(text).join('\n').matchAll(/(?<![0-9A-Za-z_-])[0-9A-Za-z_-]+(?=\/\d)/g)].map(m => m[0]))]);

/** The prose of the pages (proseLines), made for a page when it is asked for: most name no ID of a project. */
class PageProse {
  private readonly lines = new Map<string, string[]>();
  private readonly words = new Map<string, readonly string[]>();

  constructor(private readonly texts: ReadonlyMap<string, string>) {}

  paths(): Iterable<string> {
    return this.texts.keys();
  }

  /** Whether the page may name an ID that starts with `name` (namesIn). */
  names(path: string, name: string): boolean {
    let words = this.words.get(path);
    if (!words) this.words.set(path, words = namesIn(this.texts.get(path)!));
    return words.some(word => word.endsWith(name));
  }

  get(path: string): string[] | undefined {
    let lines = this.lines.get(path);
    const text = this.texts.get(path);
    if (!lines && text !== undefined) this.lines.set(path, lines = proseLines(text));
    return lines;
  }
}

/**
 * The limit of guardrail 9 the delivery plan at `path` gives: the one row of its table 链深上限 (T63; ADR-0122 decision 13,
 * 0.4's DD-538). Undefined when it gives none, which is reported and leaves the depth unjudged, and without a report when
 * the run's spec has no such type (a commit before koine#1847; `spec-type-unread` says so). A sentence of 护栏 before its
 * subsections that states a number too has to state the same one; the note of the table and the other sections may name
 * another (the limit of an earlier stage, the one to go back to).
 */
function depthLimit(path: string, doc: MdDoc, lines: readonly string[], report: (code: string, message: string, at: At) => void): number | undefined {
  if (!tableSpec()?.type('T63')) return undefined;
  const none = 'so the depth is not judged';
  const tables = doc.tables().filter(t => bindTable(t, 'T63'));
  if (tables.length === 0) {
    report('stage-depth-unstated', `${path}: no table ${headerText('T63')} (T63) gives the depth limit of guardrail 9, ${none}; the section #### 链深上限 at the end of 护栏 holds it, one row with a positive integer`, { path });
    return undefined;
  }
  const at = tables[0].line;
  if (tables.length > 1) {
    report('stage-depth-unstated', `${path}:${at}: ${tables.length} tables 链深上限 (T63) on lines ${tables.map(t => t.line).join(' and ')}, not one, ${none}`, { path, line: at });
    return undefined;
  }
  const rows = typedRows(doc, ['T63'], false);
  if (rows.length !== 1) {
    report('stage-depth-unstated', `${path}:${at}: the table 链深上限 (T63) has ${rows.length} rows, not one, ${none}`, { path, line: at });
    return undefined;
  }
  const [{ line, cells: [stated] }] = rows;
  if (!/^[1-9]\d*$/.test(stated)) {
    report('stage-depth-unstated', `${path}:${line}: "${stated}" of the table 链深上限 (T63) is no positive integer, ${none}`, { path, line });
    return undefined;
  }
  const [from, to] = sectionSpan(lines, 3, '护栏') ?? [0, 0];
  for (let i = from; i < to && !/^#{4,}[ \t]/.test(lines[i]); i++) {
    for (const [, n] of lines[i].matchAll(DEPTH_TEXT)) {
      if (Number(n) === Number(stated)) continue;
      report('stage-depth-differs', `${path}:${i + 1}: the sentence says 链深上限为 ${n}, the table 链深上限 on line ${line} says ${stated}; the table is the limit (T63): leave the number out of the sentence`, { path, line: i + 1 });
    }
  }
  return Number(stated);
}

/** Check the stage plans and status pages of one project; push its diagnostics, return its counts. */
function checkProject(p: StageProject, input: StagesInput, docs: ReadonlyMap<string, MdDoc>, prose: PageProse, current: ReadonlySet<string>, ctx: ParseCtx, out: Diagnostic[]): StageCounts {
  const g = grammar(p);
  const name = p.name;
  const switched = input.ledger?.get(name);
  const where = (at: At) => (switched && at.path.startsWith('snapshot/') ? switched.src(at.path, at.line) : ctx.src(at.path, at.line));
  const report = (code: string, message: string, at?: At, level: 'error' | 'info' = 'error') => out.push(diag(level, code, message, at ? where(at) : undefined));
  const definitions = new Map<string, string[]>();
  const definedAt = new Map<string, At>();
  const exclusions = new Map<string, Set<string>>();
  const states = new Map<string, string>();
  const stateAt = new Map<string, At>();
  /** The status rows read from a switched stage's rendered page: the stage as the export gives it (exportGives). */
  const exportOf = new Map<string, SwitchedStage>();
  const queues = new Map<string, { path: string; entries: { line: number; place: string; id: string }[] }>();
  const plans = new Map<string, string>();
  const positions = new Map<string, Map<string, number>>();
  const cancelled = new Map<string, string>();
  const allowed = new Map<string, [number, number] | undefined>();
  const pageMilestones: { id: string; path: string }[] = [];
  const stages: string[] = [];
  const stageReads: StageRead[] = [];
  const switchedStages = new Set<string>();
  const stageFile = new RegExp(`^plans/${name}-(\\d+)\\.(\\d+)\\.md$`);

  for (const plan of sorted([...input.files.keys()].filter(k => stageFile.test(k)))) {
    const m = stageFile.exec(plan)!;
    const stage: [number, number] = [Number(m[1]), Number(m[2])];
    /** A milestone ID of this stage (the section titles taskTables reads). */
    const isStageMilestone = (id: string) => {
      const w = g.ident.exec(id);
      return !!w && w[5] === undefined && Number(w[1]) === stage[0] && Number(w[2]) === stage[1];
    };
    const label = `${m[1]}.${m[2]}`;
    stages.push(label);
    const legacy = input.closed?.has(plan) ?? false;
    const pages = stagePages(input.files, docs, plan, legacy);
    const read: StageRead = { label, parts: [] };
    stageReads.push(read);
    const split = { plan: new Set(pages.plan.flatMap(x => x.milestone ?? [])), state: new Set(pages.state.flatMap(x => x.milestone ?? [])) };
    for (const [kind, other] of [['plan', 'state'], ['state', 'plan']] as const) {
      for (const milestone of sorted([...split[kind]].filter(x => !split[other].has(x)))) {
        const page = pages[kind].find(x => x.milestone === milestone)!.path;
        report('stage-page-unpaired', `${page}: the milestone page of ${name}/${label}/${milestone} has no ${other} page beside the ${other === 'state' ? 'status page' : 'stage plan'} (ADR-0066)`, { path: page });
      }
    }
    for (const x of [...pages.plan.slice(1), ...pages.state.slice(1)]) pageMilestones.push({ id: `${name}/${label}/${x.milestone}`, path: x.path });
    // A switched stage's status pages are pointer pages (the export's, koine/0.3/A05/T02 D3): its status rows are those
    // of the rendered page, none while the export has not written it (its tasks and milestones read PLANNED, NOT RUN).
    // A stage closed after the switch (from `since` to the current one): its pages are pointer pages too and its rows are
    // the ledger's, not on a page the checks read; the queues and the depth take its tasks' states from
    // SwitchedStage.closed (koine/0.3/A04/T07 D2).
    const exported = switched?.stage === label ? switched : undefined;
    const ledgerStage = exported !== undefined;
    const closedLedger = !!switched && !ledgerStage && compareStages(label, switched.since ?? switched.stage) >= 0 && compareStages(label, switched.stage) < 0;
    if (ledgerStage || closedLedger) switchedStages.add(label);
    const statePages: StagePage[] = closedLedger ? [] : !exported ? pages.state : exported.page === undefined ? [] : [{ kind: 'state', path: renderedPage(name, label) }];
    for (const page of [...pages.plan, ...statePages]) {
      const doc = docs.get(page.path);
      if (!doc) {
        report('stage-page-missing', `missing ${name} stage ${page.kind}: ${page.path}`, { path: plan });
        continue;
      }
      const index = page.milestone === undefined;
      if (page.kind === 'state') read.parts.push(page.path);
      if (index) read[page.kind] = page.path;
      const span = page.kind === 'plan' && index ? sectionSpan(prose.get(page.path)!, 2, '取消的任务') : undefined;
      if (page.kind === 'plan' && index) allowed.set(page.path, span);
      // A plan page's task rows are those of the task tables in its milestone sections, as the entities read them (taskTables, 0.3's DD-221).
      const rows = page.kind === 'plan'
        ? [...typedRows(doc, ['T01', 'T05'], legacy), ...taskTables(doc, isStageMilestone, legacy).flatMap(x => x.tables.flatMap(({ t }) => t.rows.map(r => ({ line: r.line, cells: r.cells.map(bare) }))))]
          .sort((a, b) => a.line - b.line)
        : typedRows(doc, ['T08', 'T09'], legacy);
      for (const { line, cells } of rows) {
        if (cells.length === 0 || !cells[0].startsWith(`${name}/`)) continue;
        const id = cells[0];
        const at = { path: page.path, line };
        if (!index) {
          const w = g.ident.exec(id);
          if (!w || w[5] === undefined || `${w[3]}${w[4]}` !== page.milestone) {
            report('stage-page-row', `${page.path}:${line}: ${id} is not a task of ${name}/${label}/${page.milestone}; a milestone page holds the task rows of its milestone (ADR-0066)`, at);
            continue;
          }
        }
        // A switched stage split by milestone: the rendered page holds each milestone page's rows under the milestone's ID
        // (ledger/import/render.ts), and those rows are its tasks (koine/0.3/A05/T02 D3).
        const under = ledgerStage && page.kind === 'state' ? milestoneSection(doc, line, `${name}/${label}/`) : undefined;
        if (under !== undefined) {
          const w = g.ident.exec(id);
          if (!w || w[5] === undefined || parentOf(id) !== under) {
            report('stage-page-row', `${page.path}:${line}: ${id} is not a task of ${under}; the rendered page holds the task rows of each milestone page under its ID (ADR-0066)`, at);
            continue;
          }
        }
        if (span && span[0] <= line && line <= span[1]) {
          const w = g.ident.exec(id);
          if (!w || w[5] === undefined || Number(w[1]) !== stage[0] || Number(w[2]) !== stage[1] || cells.length !== CANCELLED_COLUMNS) {
            report('stage-cancellation-row', `${page.path}:${line}: invalid ${name} stage cancellation row`, at);
          } else if (cancelled.has(id)) {
            report('stage-cancellation-duplicate', `${page.path}:${line}: duplicate ${name} stage cancellation ${id}`, at);
          } else {
            cancelled.set(id, `${page.path}:${line}`);
          }
          continue;
        }
        const w = g.ident.exec(id);
        if (!w) {
          report('stage-id-invalid', `${page.path}:${line}: invalid ${name} stage ID ${id}`, at);
          continue;
        }
        if (Number(w[1]) !== stage[0] || Number(w[2]) !== stage[1]) {
          report('stage-id-stage', `${page.path}:${line}: ${id} does not belong to stage ${label}`, at);
          continue;
        }
        const task = w[5] !== undefined;
        if (page.kind === 'plan') {
          if (definitions.has(id)) report('stage-definition-duplicate', `${page.path}:${line}: duplicate ${name} stage definition ${id}`, at);
          if (cells.length !== (task ? TASK_COLUMNS : MILESTONE_COLUMNS)) {
            report('stage-definition-row', `${page.path}:${line}: invalid ${name} stage definition row`, at);
            continue;
          }
          const deps = task ? [...cells[2].matchAll(g.reference())].map(x => x[0]) : [];
          definitions.set(id, deps);
          definedAt.set(id, at);
          if (task && p.ownDependenciesOnly) {
            const others = new Set([...cells[2].matchAll(anyReference())].filter(x => x[1] !== name && !retired(x[0], p)).map(x => x[0]));
            for (const other of sorted(others)) {
              report('stage-dep-foreign', `${page.path}:${line}: ${id} names ${other} in its dependency cell; cross-project prerequisites belong in the criteria`, at);
            }
          }
          if (task) exclusions.set(id, references(cells[4], g));
          if (p.streams.includes('P') && 'FV'.includes(w[3]) && deps.some(dep => ident().exec(dep)![3] === 'P')) {
            report('stage-dep-performance', `${id}: ${w[3] === 'F' ? 'feature' : 'verification'} work depends on a performance task`, at);
          }
        } else {
          if (states.has(id)) report('stage-status-duplicate', `${page.path}:${line}: duplicate ${name} stage state ${id}`, at);
          if (cells.length !== 4 || !WORK.has(cells[1]) || !RESULT.has(cells[2])) {
            report('stage-status-row', `${page.path}:${line}: invalid ${name} stage status row`, at);
            continue;
          }
          states.set(id, cells[1]);
          stateAt.set(id, at);
          if (exported) exportOf.set(id, exported);
          const length = [...cells[3]].length;
          if (length > STATUS_NOTE_LIMIT) report('stage-status-note', `${page.path}:${line}: status note for ${id} has ${length} characters, limit ${STATUS_NOTE_LIMIT}`, at);
          // A finished performance experiment may reject its candidate (FAILED in P work).
          const rejected = w[3] === 'P' && cells[2] === 'FAILED';
          if (cells[1] === 'COMPLETE' && cells[2] !== 'PASS' && cells[2] !== 'QUALIFIED' && !rejected) {
            report('stage-status-unpassed', `${id}: COMPLETE without a scoped passing result`, at);
          }
        }
      }
      if (!index) continue;
      if (page.kind === 'plan') {
        plans.set(label, page.path);
        const { section, table } = queueTable(doc, legacy);
        if (!section) report('stage-queue-missing', `${page.path}: missing ${name} stage progress queue`, { path: page.path });
        else {
          const entries: { line: number; place: string; id: string }[] = [];
          if (table) {
            for (const row of table.t.rows) {
              const place = table.b.col(0) === -1 ? undefined : row.cells[table.b.col(0)];
              const id = table.b.col(1) === -1 ? undefined : row.cells[table.b.col(1)];
              if (place === undefined || id === undefined || !/^\d+$/.test(bare(place))) continue;
              entries.push({ line: row.line, place: bare(place), id: bare(id) });
            }
          }
          queues.set(label, { path: page.path, entries });
        }
      }
    }
  }

  for (const id of sorted([...cancelled.keys()].filter(x => definitions.has(x)))) {
    report('stage-cancelled-defined', `${id}: cancelled ${name} stage ID is defined again (${cancelled.get(id)})`, definedAt.get(id));
  }
  const milestones = new Set([...definitions.keys()].filter(x => !isTask(x)));
  for (const { id, path } of pageMilestones) {
    if (!milestones.has(id)) report('stage-page-undefined', `${path}: milestone page of ${id}, which no milestone row of the stage plan defines (ADR-0066)`, { path });
  }
  const tasks = new Set([...definitions.keys()].filter(x => !milestones.has(x)));
  for (const id of sorted(tasks)) {
    const parent = parentOf(id);
    if (!milestones.has(parent)) report('stage-parent-missing', `${id}: missing ${name} stage parent milestone`, definedAt.get(id));
    else definitions.get(parent)!.push(id);
  }
  for (const [id, deps] of definitions) {
    for (const dep of deps) {
      if (cancelled.has(dep)) report('stage-dep-cancelled', `${id}: depends on cancelled ${name} stage ID ${dep}`, definedAt.get(id));
      else if (!definitions.has(dep)) report('stage-dep-undefined', `${id}: undefined ${name} stage dependency ${dep}`, definedAt.get(id));
      else if (laterStage(dep, id)) report('stage-dep-later', `${id}: depends on later stage ${dep}`, definedAt.get(id));
    }
  }
  // A row of a rendered page with the mark whose task (a milestone: a task of it) the T56 of the same export lists is the
  // export's reading of its plan, which may be newer or older than the commit read: info (koine/0.3/A05/T07 D5 (d), 0.3's
  // DD-417 and DD-409; lib/ledger-view.ts exportGives). A page without the mark, one in git and a row T56 does not list: errors.
  for (const id of sorted([...states.keys()].filter(x => !definitions.has(x)))) {
    const given = exportGives(id, exportOf.get(id));
    const [level, why] = given ? ['info' as const, `; ${EXPORT_GIVES}`] : ['error' as const, ''];
    if (cancelled.has(id)) report('stage-status-cancelled', `${id}: cancelled ${name} stage ID has a status row${why}`, stateAt.get(id), level);
    else report('stage-status-undefined', `undefined ${name} stage state ID ${id}${why}`, stateAt.get(id), level);
  }
  // A switched stage: a milestone the export has no row of yet reads PLANNED, NOT RUN (koine/0.3/A05/T02 D3), and its
  // milestone rows are the ledger's, not checked against the tasks of the plan read here: sources/stage-pages.ts checks
  // them against the T56 of the same export (koine/0.3/A05/T06 D3).
  for (const id of sorted([...milestones].filter(x => !states.has(x) && !switchedStages.has(stageLabel(x))))) {
    report('stage-status-missing', `${id}: ${name} stage milestone missing from current status`, definedAt.get(id));
  }
  for (const [id, state] of states) {
    if (state !== 'COMPLETE' || switchedStages.has(stageLabel(id))) continue;
    for (const dep of definitions.get(id) ?? []) {
      if ((states.get(dep) ?? 'PLANNED') !== 'COMPLETE') report('stage-complete-dependency', `${id}: COMPLETE but ${name} stage dependency ${dep} is not COMPLETE`, stateAt.get(id));
    }
  }

  // Cross-milestone handoffs a task receives, one per naming row (guardrail 2).
  const received = new Map<string, Set<string>>([...tasks].map(t => [t, new Set<string>()]));
  for (const [source, named] of exclusions) {
    for (const target of named) if (received.has(target) && parentOf(target) !== parentOf(source)) received.get(target)!.add(source);
  }
  for (const target of sorted(received.keys())) {
    const from = received.get(target)!;
    if (from.size > HANDOFF_LIMIT) report('stage-handoffs', `${target}: receives ${from.size} cross-milestone handoffs, limit ${HANDOFF_LIMIT} (${sorted(from).join(', ')})`, definedAt.get(target));
  }

  // Cycles, in the order the plans define the IDs.
  const visited = new Set<string>();
  const active: string[] = [];
  let cyclic = false;
  const visit = (id: string): void => {
    if (active.includes(id)) {
      cyclic = true;
      const cycle = [...active.slice(active.indexOf(id)), id];
      report('stage-dep-cycle', `${name} stage dependency cycle: ${cycle.join(' -> ')}`, definedAt.get(id));
      return;
    }
    if (visited.has(id)) return;
    active.push(id);
    for (const dep of definitions.get(id) ?? []) visit(dep);
    active.pop();
    visited.add(id);
  };
  for (const id of definitions.keys()) visit(id);

  /** The tasks a reference stands for: a milestone means all of its tasks. */
  const closure = (id: string): string[] => {
    const defs = definitions.get(id);
    if (!defs) return [];
    return isTask(id) ? [id] : [...new Set(defs.filter(isTask))];
  };

  // Whether a task is COMPLETE to the queues, the depth and the reserved rows: by its status row, or, of a stage a switched
  // project left, by the ledger (SwitchedStage.closed).
  const complete = (id: string): boolean => (states.get(id) ?? switched?.closed?.get(id)) === 'COMPLETE';

  for (const [label, { path, entries }] of queues) {
    const stageTasks = new Set([...tasks].filter(t => stageLabel(t) === label));
    const position = new Map<string, number>();
    positions.set(label, position);
    entries.forEach(({ line, place, id }, i) => {
      const expected = i + 1;
      const at = { path, line };
      if (Number(place) !== expected) report('stage-queue-position', `${path}:${line}: queue position ${place}, expected ${expected}`, at);
      if (cancelled.has(id)) report('stage-queue-cancelled', `${path}:${line}: queue entry ${id} is cancelled`, at);
      else if (!stageTasks.has(id)) report('stage-queue-foreign', `${path}:${line}: queue entry ${id} is not a stage ${label} task`, at);
      else if (position.has(id)) report('stage-queue-duplicate', `${path}:${line}: duplicate queue entry ${id}`, at);
      else position.set(id, expected);
    });
    for (const id of sorted([...stageTasks].filter(t => !position.has(t)))) report('stage-queue-unqueued', `${id}: missing from the stage ${label} progress queue`, definedAt.get(id));
    for (const [id, place] of position) {
      for (const dep of definitions.get(id)!) {
        for (const needed of sorted(closure(dep))) {
          if (complete(needed) || !tasks.has(needed)) continue;
          const at = position.get(needed);
          if (at !== undefined) {
            if (at > place) report('stage-queue-order', `${id}: queued before its dependency ${needed}`, definedAt.get(id));
          } else if (stageLabel(needed) !== stageLabel(id)) {
            report('stage-queue-dependency', `${id}: depends on ${needed}, which is neither COMPLETE nor queued`, definedAt.get(id));
          }
        }
      }
    }
  }

  // Version checkpoints (ADR-0019): a partition of the stage's tasks, closed under dependencies.
  let checkpointCount = 0;
  for (const [label, path] of plans) {
    const doc = docs.get(path)!;
    const section = doc.section('版本检查点', 2);
    if (!section) continue;
    const legacy = input.closed?.has(path) ?? false;
    const found = doc.tables(section).filter(t => bindTable(t, 'T03', legacy))
      .flatMap(t => t.rows.map(r => ({ line: r.line, cells: r.cells.map(bare) }))).filter(r => r.cells.length > 0 && CHECKPOINT_TAG.test(r.cells[0]));
    checkpointCount += found.length;
    const tags = [...found.slice(1).map((_, i) => `v${label}.0-dev.${i + 1}`), `v${label}.0`];
    if (found.length > 0 && found.map(r => r.cells[0]).join('\n') !== tags.join('\n')) {
      report('stage-checkpoint-tags', `${path}: version checkpoint tags are not ${tags.join(', ')} in this order`, { path, line: section.line });
    }
    const stageTasks = new Set([...tasks].filter(t => stageLabel(t) === label));
    const owner = new Map<string, number>();
    found.forEach(({ line, cells }, index) => {
      const at = { path, line };
      if (cells.length !== CHECKPOINT_COLUMNS) {
        report('stage-checkpoint-row', `${path}:${line}: invalid version checkpoint row`, at);
        return;
      }
      const members = new Set([...references(cells[2], g)].flatMap(closure).filter(t => stageTasks.has(t)));
      for (const id of sorted([...members].filter(x => owner.has(x)))) {
        report('stage-checkpoint-overlap', `${path}:${line}: ${id} belongs to checkpoints ${found[owner.get(id)!].cells[0]} and ${cells[0]}`, at);
      }
      for (const id of members) if (!owner.has(id)) owner.set(id, index);
      const places = new Set<number | undefined>();
      for (const x of cells[3].matchAll(POSITIONS)) for (let n = Number(x[1]); n <= Number(x[2] ?? x[1]); n++) places.add(n);
      const queued = new Set([...members].map(id => positions.get(label)?.get(id)));
      if (places.size !== queued.size || [...places].some(n => !queued.has(n))) {
        report('stage-checkpoint-positions', `${path}:${line}: queue positions of checkpoint ${cells[0]} do not match its tasks`, at);
      }
    });
    for (const id of sorted([...stageTasks].filter(t => !owner.has(t)))) report('stage-checkpoint-missing', `${id}: missing from the stage ${label} version checkpoints`, definedAt.get(id));
    for (const id of sorted(owner.keys())) {
      const index = owner.get(id)!;
      for (const needed of sorted(new Set(definitions.get(id)!.flatMap(closure)))) {
        if ((owner.get(needed) ?? -1) > index) {
          report('stage-checkpoint-order', `${id}: checkpoint ${found[index].cells[0]} depends on ${needed} of the later checkpoint ${found[owner.get(needed)!].cells[0]}`, definedAt.get(id));
        }
      }
    }
    for (const id of sorted(queueReserved(doc, legacy).filter(x => owner.has(x)))) {
      if (owner.get(id) !== found.length - 1) report('stage-checkpoint-reserved', `${id}: reserved task is not in the last version checkpoint`, definedAt.get(id));
    }
  }

  // The depth counts unfinished tasks only, the task itself included (guardrail 9).
  const depth = new Map<string, number>();
  const chain = (id: string): number => {
    if (!depth.has(id)) {
      depth.set(id, 0);
      let below = 0;
      for (const dep of definitions.get(id)!) for (const needed of closure(dep)) below = Math.max(below, chain(needed));
      depth.set(id, complete(id) ? 0 : below + 1);
    }
    return depth.get(id)!;
  };
  const overview = `plans/${name}.md`;
  const delivery = docs.get(overview);
  const limit = delivery && depthLimit(overview, delivery, prose.get(overview)!, report);
  let longest = 0;
  if (!cyclic) for (const t of tasks) longest = Math.max(longest, chain(t));
  if (limit !== undefined && longest > limit) {
    const first = (xs: readonly string[]) => xs.reduce((best, x) => (chain(x) > chain(best) ? x : best));
    const critical = [first(sorted(tasks))];
    for (;;) {
      const below = definitions.get(critical.at(-1)!)!.flatMap(dep => sorted(closure(dep))).filter(x => (depth.get(x) ?? 0) > 0);
      if (below.length === 0) break;
      critical.push(first(below));
    }
    report('stage-depth', `${name} stage dependency depth ${longest} exceeds the limit ${limit}: ${[...critical].reverse().join(' -> ')}`, definedAt.get(critical[0]));
  }

  // The unfinished tasks that wait on each BLOCKED task, directly or transitively (guardrail 9).
  const dependents = new Map<string, Set<string>>([...tasks].map(t => [t, new Set<string>()]));
  for (const id of tasks) {
    for (const dep of definitions.get(id)!) for (const needed of closure(dep)) if (needed !== id) dependents.get(needed)!.add(id);
  }
  const downstream: Record<string, number> = {};
  for (const id of sorted([...tasks].filter(t => states.get(t) === 'BLOCKED'))) {
    const waiting = new Set<string>();
    const pending = [id];
    while (pending.length > 0) {
      for (const child of dependents.get(pending.pop()!)!) {
        if (waiting.has(child)) continue;
        waiting.add(child);
        pending.push(child);
      }
    }
    downstream[id] = [...waiting].filter(c => c !== id && states.get(c) !== 'COMPLETE').length;
  }

  // The status pages: the status rows and 下一步 of the current ones, the findings register of each and its reserved tasks
  // against 下一步 (sources/stage-pages.ts).
  checkStagePages({
    project: { name, ident: g.ident }, stages: stageReads, definitions, cancelled, tasks, states, complete, closure,
    docs, prose, current, report,
    ...(switched ? { switched: { stage: switched.stage, ...(switched.slots ? { slots: switched.slots } : {}), ...(switched.tasks ? { tasks: switched.tasks } : {}), ...(switched.derived ? { derived: true } : {}) } } : {}),
    ...(input.lowTaken?.has(name) ? { lowTaken: input.lowTaken.get(name) } : {}),
  });

  // References in every document: retired IDs, then cancelled and undefined IDs and ranges outside history and decisions.
  for (const t of p.cancelledTables) {
    const lines = prose.get(t.path);
    if (lines) allowed.set(t.path, sectionSpan(lines, t.depth, t.heading));
  }
  // The retired ID ledger (ADR-0071; sources/id-ledger.ts); a root without the project's stage plans has none to check.
  if (p.ledger && stages.length > 0) checkLedger(input.files, report, p.ledger, input.ledgerDigest);
  for (const path of prose.paths()) {
    // The rendered pages of the export are no documents of koine (koine/0.3/A05/T02 D3).
    if (path.startsWith('snapshot/')) continue;
    const parts = path.split('/');
    if (p.retired.some(r => prose.names(path, r.name)) && !retiredExempt(path)) {
      prose.get(path)!.forEach((text, i) => {
        for (const r of p.retired) {
          for (const id of sorted(new Set([...text.matchAll(r.pattern)].map(x => x[0])))) report('stage-retired', `${path}:${i + 1}: retired ID ${id}; ${r.reason}`, { path, line: i + 1 });
        }
      });
    }
    if (parts.includes('history') || parts.includes('decisions') || !prose.names(path, name)) continue;
    const lines = prose.get(path)!;
    const body = lines.join('\n');
    const lineOf = (needle: string) => {
      const at = lines.findIndex(l => l.includes(needle));
      return { path, ...(at === -1 ? {} : { line: at + 1 }) };
    };
    const kept = allowed.get(path);
    const rest = kept ? outside(lines, kept) : body;
    for (const id of sorted(new Set([...rest.matchAll(g.reference())].map(x => x[0]).filter(x => cancelled.has(x))))) {
      report('stage-cancelled-named', `${path}: cancelled ${name} stage ID ${id} is named outside the cancelled-task tables`, lineOf(id));
    }
    for (const id of sorted(new Set([...body.matchAll(g.reference())].map(x => x[0])))) {
      if (!definitions.has(id) && !cancelled.has(id)) report('stage-reference-undefined', `${path}: undefined ${name} stage reference ${id}`, lineOf(id));
    }
    for (const x of body.matchAll(g.range())) {
      const members = rangeMembers(x[1], x[2]);
      if (!members) {
        report('stage-range-invalid', `${path}: invalid ${name} stage ID range ${x[1]}–${x[2]}`, lineOf(x[1]));
        continue;
      }
      for (const id of members) {
        if (cancelled.has(id)) report('stage-range-cancelled', `${path}: range contains cancelled ${name} stage ID ${id}`, lineOf(x[1]));
        else if (!definitions.has(id)) report('stage-range-undefined', `${path}: range contains undefined ${name} stage ID ${id}`, lineOf(x[1]));
      }
    }
  }

  return {
    stages: stages.length, milestones: milestones.size, tasks: tasks.size, depth: longest,
    handoffs: Math.max(0, ...[...received.values()].map(s => s.size)), blocked: Object.keys(downstream).length,
    cancelled: cancelled.size, checkpoints: checkpointCount, downstream,
  };
}

/** The milestone ID of the `###` section of the rendered page `doc` that holds `line`, when it is one of `prefix` (`<p>/<x.y>/`). */
function milestoneSection(doc: MdDoc, line: number, prefix: string): string | undefined {
  const s = doc.allSections().find(x => x.depth === 3 && x.title.startsWith(prefix) && x.contains(line));
  return s && /^[A-Z]\d{2}$/.test(s.title.slice(prefix.length)) ? s.title : undefined;
}

/** Whether `id` is an ID the project retires. */
function retired(id: string, p: StageProject): boolean {
  return p.retired.some(r => new RegExp(`^(?:${r.pattern.source})$`).test(id));
}

/** Whether the file at `path` may name retired IDs. */
export function retiredExempt(path: string): boolean {
  const parts = path.split('/');
  const name = parts.at(-1)!;
  const exempt = new Set(parts.filter(x => RETIRED_EXEMPT.has(x)));
  if (name.startsWith(RETIRED_CURRENT)) exempt.delete('proposals');
  return exempt.size > 0 || name.includes(RETIRED_LEDGER);
}

/** The checks of every project of stageProjects on `input` (each project on its own). */
export function checkStages(input: StagesInput, ctx: ParseCtx): StagesResult {
  const docs = new Map<string, MdDoc>();
  const texts = new Map<string, string>();
  for (const path of sorted(input.files.keys())) {
    const text = input.files.get(path)!;
    texts.set(path, text);
    if (/^(?:plans|progress\/projects)\/[^/]+\.md$/.test(path)) docs.set(path, parsePage(text));
  }
  for (const [project, sw] of input.ledger ?? []) {
    if (sw.page === undefined) continue;
    const path = renderedPage(project, sw.stage);
    texts.set(path, sw.page);
    docs.set(path, parsePage(sw.page));
  }
  const prose = new PageProse(texts);
  const diagnostics: Diagnostic[] = [];
  const counts = new Map<ProjectId, StageCounts>();
  const current = currentStatusPages(input.files);
  for (const p of stageProjects().filter(x => !input.projects || input.projects.includes(x.name))) counts.set(p.name, checkProject(p, input, docs, prose, current, ctx, diagnostics));
  // The progress overview, once, on a run of every project (check-docs ran validate_overview after the five projects).
  if (!input.projects) checkOverview(input.files, (code, message, at) => diagnostics.push(diag('error', code, message, ctx.src(at.path, at.line))), new Set(input.ledger?.keys() ?? []), input.effective);
  return { diagnostics, counts };
}

/**
 * The plans of the closed stages: a version before its project's current one (the version table and
 * progress/README.md, as sources/plans.ts reads them), from the entities of the plans.
 */
export function closedStagePlans(entities: readonly Entity[]): Set<string> {
  const versions = entities.filter((e): e is Version => e.kind === 'version');
  const order = new Map(versions.map(v => [v.id, v.order]));
  const out = new Set<string>();
  for (const p of entities.filter((e): e is Project => e.kind === 'project')) {
    const now = p.currentVersion !== undefined ? order.get(p.currentVersion) : undefined;
    if (now === undefined) continue;
    for (const v of versions) if (v.project === p.id && v.order < now && v.plan) out.add(v.plan);
  }
  return out;
}

/**
 * The counts of each project as scripts/check-docs.py printed them (`<p>_stages=1`, …, `<p>_stage_downstream[<ID>]=n`;
 * koine/0.3/A01/T01 D3), one line per project in the order of stageProjects.
 */
export function stageCountLines(counts: ReadonlyMap<ProjectId, StageCounts>): string[] {
  return stageProjects().filter(p => counts.has(p.name)).map(p => {
    const c = counts.get(p.name)!;
    const n = p.name;
    const keys: [string, number][] = [
      [`${n}_stages`, c.stages], [`${n}_stage_milestones`, c.milestones], [`${n}_stage_tasks`, c.tasks], [`${n}_stage_depth`, c.depth],
      [`${n}_stage_handoffs`, c.handoffs], [`${n}_stage_blocked`, c.blocked], [`${n}_stage_cancelled`, c.cancelled],
      [`${n}_stage_checkpoints`, c.checkpoints], ...Object.entries(c.downstream).map(([id, v]): [string, number] => [`${n}_stage_downstream[${id}]`, v]),
    ];
    return keys.map(([k, v]) => `${k}=${v}`).join(', ');
  });
}

/**
 * The checks on koine at the commit of the run (not on a head read as history, checked by the checker of its time),
 * and the counts of each project (stageCountLines; none on a head read as history).
 */
export async function extractStages(ctx: ExtractCtx, closed: ReadonlySet<string>): Promise<{ part: Part; counts: string[] }> {
  const part = emptyPart();
  if (historyRun()) return { part, counts: [] };
  const paths = (await ctx.snap.listMarkdown()).filter(isMarkdownDocument);
  const texts = await Promise.all(paths.map(path => ctx.snap.readText(path)));
  const files = new Map<string, string>();
  paths.forEach((path, i) => {
    if (texts[i] !== undefined) files.set(path, texts[i]!);
  });
  const view = await ledgerViewOf(ctx);
  const ledger = new Map([...view.switched].map(([project, sw]): [string, SwitchedStage] => [project, {
    stage: sw.stage, since: sw.since, ...(sw.page !== undefined ? { page: sw.page } : {}),
    ...(sw.tasks ? { slots: new Map([...sw.tasks].flatMap(([id, t]) => (t.slot === undefined ? [] : [[id, t.slot] as const]))) } : {}),
    // the milestone rows of the rendered page against the T56 of the same export (koine/0.3/A05/T06 D3)
    ...(sw.tasks ? { tasks: new Map([...sw.tasks].map(([id, t]) => [id, [t.work, t.verdict] as const])) } : {}),
    ...(sw.derived ? { derived: true } : {}),
    closed: closedWork(view, project),
    src: (path, line) => ledgerSrc(view, ctx.build.key, path, line),
  }]));
  const effective = new Map(view.rows.map(r => [r.project, r.stage]));
  const result = checkStages({ files, closed, effective, ...(ledger.size > 0 ? { ledger } : {}), ...(view.lowTaken.size > 0 ? { lowTaken: view.lowTaken } : {}) }, ctx);
  part.diagnostics.push(...result.diagnostics);
  return { part, counts: stageCountLines(result.counts) };
}
