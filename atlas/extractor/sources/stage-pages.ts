// The checks of the stage status pages that koine/0.3/A01/T01 batch 2 moved from scripts/check_krepi_stages.py
// (check_register, check_status_page, check_next_steps and the reserved tasks of validate_stages), and of the progress
// overview that batch 3 moved (validate_overview; progress/data/koine-0.3/a01-t01-port-map.tsv names each Python
// function and test and where it went). Every judgment is an error, as the checker's were, with the checker's message
// but the overview's; sources/stages.ts runs them for each project after the checks of the plans, in the checker's
// order, and the overview's once after the projects.
//
// - The findings register (`finding-register`, `finding-state-table`, `finding-date`, `finding-severity`,
//   `finding-assignee-format`, `finding-assignee-unknown`): the tables of the `## 发现登记` section of a status page
//   whose header starts with 编号, 日期 and 状态 (those after its `### 已处置` are the disposed table) have the
//   columns of T14 (docs/governance/metadata.md#表类型), both the same; only the pages of LEGACY_FINDING_HEADER keep
//   the old columns of T14's variant. The 状态 of an entry matches its table: OPEN in the open table, a state of
//   DISPOSED_STATES under `### 已处置` (ADR-0070); the 日期 cell is a valid YYYY-MM-DD; an entry dated SEVERITY_FROM or
//   later starts 发现 with （高） or （中） (TS-08, ADR-0073), but on the export's rendered page and on the pages of a
//   project in 台账, where low findings are registered too (metadata.md#发现, ADR-0082 decision 12; koine/0.3/A04/T03
//   D3, 0.3's DD-372); a page a rollback restored lists those registered while the project was in 台账, and they are not
//   judged either while the row is 已回退 (koine/0.3/A04/T07 D3, 0.3's DD-376). The last column, 承接任务, is — or backticked task IDs
//   separated by 、, each once; this project's IDs there are defined and not cancelled (another project's are checked
//   by that project's run as in running text). On a switched stage's rendered page one the T56 of the same export lists
//   is defined too: the export may have read a later plan than the commit (0.3's DD-429).
// - The reserved tasks of the plan (the 预留 column of its queue) against the first task ID of each `## 下一步` item, on a page with
//   the 承接任务 column (`reserved-next-step`; ADR-0056 decisions 11 and 14): IN PROGRESS starts an item; PLANNED
//   without an OPEN entry that names it is idle and starts none; in koine (PROJECT_RULES.reservedFirst of
//   lib/projects.ts) a PLANNED one that an OPEN entry names, its dependencies COMPLETE (those of a stage a switched
//   project left by the ledger), takes an active slot and starts an item. The join compares the slots of TS-17 with
//   `## 下一步` (`active-slot-mismatch`), and says nothing of a reserved row these checks report (0.3's DD-223, DD-503).
// - The current stage status pages (the first link of the record cell of each row of the progress overview's project
//   table, T16, with their milestone pages), except those of UNREWRITTEN_STATUS_PAGES (koine/0.2/G01/T00, D2 and D3;
//   docs/governance/metadata.md#计划与状态页的表): a task row's note names no queue position
//   (`stage-status-queue-position`); a milestone row's work state and result (`stage-milestone-state`) and its note
//   (`stage-milestone-note`) are as the milestone's tasks give them; `## 下一步` has the shape of the rule
//   (`next-step-shape`) and at most N + NEXT_EXTRA items, N the one row of the T54 table of `## 活动位数`
//   (`slot-count-unparsed` when the section has no such row; INITIAL_SLOTS then and without the section).
// - The progress overview (checkOverview; batch 3 moved validate_overview, overview_table, overview_link and
//   normal_label): the work state of each project row against the stage status page the first link of its record cell
//   names (docs/governance/tracking.md#工作状态与验证结果). progress/README.md has a project table
//   (`readme-project-table`), each row of its cells (`readme-project-row`); the first link of the record cell is a
//   stage status page, progress/projects/<p>-<x.y>.md with the stage plan plans/<p>-<x.y>.md of the same name
//   (`readme-record-link`; OD-D90), and of a project with a row of the ledger effectivity table (T55) the page of the
//   stage that row gives, whatever its 状态 (`readme-record-stage`; docs/governance/tracking.md#台账生效表, 0.3's DD-451);
//   the work state is PLANNED or IN PROGRESS (`readme-state-value`) and is the one the
//   page's status rows give (`readme-state-stale`): PLANNED when every one is PLANNED, also when it has none, else IN
//   PROGRESS. Rows after the migration's header are judged when their 状态 is 进行 and their 工作状态 is not 见台账 (the
//   projects the ledger gives, OD-D198 question 10). These keep the messages the extractor gave them as warnings
//   before (the site reads readme-state-stale's), not the checker's.
//
// The tables are read by the table spec (lib/spec.ts): status rows are the rows of T08 and T09 tables (also those
// the overview derives a project's state from, DD-148), the slots the T54 table of its section, the overview's project
// table T16 (both headers) with the first link of its record cell as the parser gives it (DD-150); the findings tables
// are those of the section by their first three columns, as the checker read them, and `## 下一步` is read by line, as
// the checker did.

import { posix } from 'node:path';
import type { ProjectId } from '../../shared/model.ts';
import type { MdDoc, MdRow } from '../../parse/md.ts';
import { ruleHas } from '../lib/projects.ts';
import { bindTable, tableSpec, type BoundTable } from '../lib/spec.ts';
import { findingTablesOf, ident, sectionSpan, typedRows } from './stage-read.ts';
import { EFFECTIVITY_PAGE, STATE_FROM_LEDGER, statusPagePath } from '../lib/ledger-view.ts';
import { parsePage } from '../lib/memory.ts';
import { DERIVED_MARK } from '../../ledger/export/snapshot.ts';
import { assigneeCell } from './status.ts';
import { queueReserved } from './plans-stage.ts';

/** The progress overview, whose project table names the current stage status page of each project. */
export const OVERVIEW_PAGE = 'progress/README.md';
const STATUS_PAGE = /^progress\/projects\/[a-z]+-\d+\.\d+\.md$/;
/** The export's rendered page of a stage (lib/ledger-view.ts renderedPage). */
const RENDERED_PAGE = /^snapshot\/[a-z]+-\d+\.\d+\/status\.md$/;
/**
 * The current pages that are not rewritten yet to the status-row and 下一步 rules, which are not reported (the
 * transition constant of koine/0.2/G01/T00, D5): empty since koine/0.2/C00/T00 rewrote krepi 0.1, the last page. Its
 * fate is koine/0.3/A00/T02's. A Set the tests may fill for a case, as the checker's tests patched the constant.
 */
export const UNREWRITTEN_STATUS_PAGES = new Set<string>();
/**
 * The pages that keep the old columns of the findings register (T14's variant without 承接任务): kalyx 0.1, closed. A Set
 * the tests may change for a case, as the checker's tests patched the constant.
 */
export const LEGACY_FINDING_HEADER = new Set(['progress/projects/kalyx-0.1.md']);
/**
 * Entries dated SEVERITY_FROM or later are high or medium findings (ADR-0073 decisions 6 and 7, the day after its
 * merge, as SIZE_FROM of sources/front-matter.ts): their 发现 cell starts with （高） or （中）.
 */
export const SEVERITY_FROM = '2026-12-02';
const SEVERITY = ['（高）', '（中）'];
const OPEN_STATE = 'OPEN';
const DISPOSED_STATES = ['ABSORBED', 'RESOLVED', 'TRANSFERRED', 'DEFERRED'];
const ENTRY_DATE = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;
const WORK = new Set(['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE']);
const RESULT = new Set(['NOT RUN', 'PASS', 'FAILED', 'QUALIFIED']);
const RULE = 'docs/governance/metadata.md#计划与状态页的表';
/** A queue position in a status note: "第 n 位", with runs and lists ("队列第 1–4 位", "第 24–36、41 位"). */
const QUEUE_POSITION = /第\s*\d+(?:\s*[–-]\s*\d+)?(?:\s*[、，,]\s*\d+(?:\s*[–-]\s*\d+)?)*\s*位/;
/** The states a milestone note lists, in this order; PLANNED is not written. */
const NOTE_STATES = ['COMPLETE', 'IN PROGRESS', 'BLOCKED'];
const TASK_COUNT = /(\d+) 个任务/;
const NOTE_TASKS = /T(\d{2})(?:–T(\d{2}))?/g;
const NOTE_SEGMENT = new RegExp(`^(T\\d{2}(?:–T\\d{2})?(?:、T\\d{2}(?:–T\\d{2})?)*) (${NOTE_STATES.join('|')})$`);
/** The tags of a 下一步 item (ADR-0079 decision 3); WAIT_TAGS only in the projects that pass over decision tasks (koine). */
export const NEXT_TAGS = ['活动', '已开工', '未开工', '可执行', '不在活动位', '纯等待负责人决定', '决定后收尾'];
/** The two wait tags (also read by the importer, koine/0.3/A05/T02: OD-D285 question 3). */
export const WAIT_TAGS = ['纯等待负责人决定', '决定后收尾'];
/** The projects that pass over decision tasks (TS-17, koine's cell; PROJECT_RULES.passOver of lib/projects.ts). */
export const passesOver = (project: string): boolean => ruleHas('passOver', project);
const CRITERIA_KEYS = 'D\\d+(?:[、–]D\\d+)*';
const NEXT_SHAPE = new RegExp(`^(\\d+)\\. \`([^\`]+)\`(?:（([^（）]+)）)?：`
  + `(?:本批判据待开工记录|批 \\d+，(?:${CRITERIA_KEYS}|不勾判据)|${CRITERIA_KEYS})`
  + '；剩余预算 (?:XL|[SML])，[^；。]+，用 \\d+(?:、\\d+)*。$');
const NEXT_ITEM = /^\d+\.\s+`([^`]+)`/gm;
const NEXT_LIST_ITEM = /^\d+\.\s/;
/** 下一步 lists at most N + NEXT_EXTRA items (TS-17); N is INITIAL_SLOTS without the 活动位数 section (ADR-0079 decision 2). */
export const NEXT_EXTRA = 2;
/**
 * The number of active slots of a stage whose status page has no `## 活动位数` section (T54): the initial value 3 of
 * ADR-0079 decision 2. koine 0.3's initial value, 4, is written in the section of its page (decision 14); the other
 * current pages have no section until the owner changes their N, and take 3. A page that has the section gives its own
 * (StatusPageInfo.slots). The one value of the extractor: the active slots of join.ts take it too.
 */
export const INITIAL_SLOTS = 3;
const SLOT_COUNT = /^[1-9][0-9]*$/;

/** A string as Python's repr() writes it (the checker's messages quote cells with !r). */
export function pyRepr(s: string): string {
  const quote = s.includes("'") && !s.includes('"') ? '"' : "'";
  let out = quote;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (ch === '\\') out += '\\\\';
    else if (ch === quote) out += `\\${quote}`;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (ch !== ' ' && /[\p{C}\p{Z}]/u.test(ch)) {
      out += c < 0x100 ? `\\x${c.toString(16).padStart(2, '0')}` : c < 0x10000 ? `\\u${c.toString(16).padStart(4, '0')}` : `\\U${c.toString(16).padStart(8, '0')}`;
    } else out += ch;
  }
  return out + quote;
}

const sorted = (xs: Iterable<string>) => [...xs].sort();
const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The columns of the findings register (T14) and the old ones (its variant without 承接任务). */
function findingHeaders(): { header: string[]; old: string[] } {
  const spec = tableSpec();
  const header = spec?.names('T14') ?? [];
  const old = spec?.type('T14')?.headers.slice(1).find(v => v.length === header.length - 1) ?? header.slice(0, -1);
  return { header, old };
}

/** A findings table: its header line and cells, whether it is under `### 已处置`, its rows (line, raw cells). */
interface FindingTable {
  line: number;
  header: string[];
  disposed: boolean;
  rows: { line: number; cells: string[] }[];
}

/** The findings tables of the page as the reader of the status pages finds them (stage-read.ts findingTablesOf). */
export function findingTables(doc: MdDoc): FindingTable[] {
  return findingTablesOf(doc, false).map(({ t, disposed }) => ({
    line: t.line, header: t.headers.map(h => h.trim()), disposed, rows: t.rows.map(r => ({ line: r.line, cells: r.cells })),
  }));
}

/**
 * The date of a 日期 cell written as YYYY-MM-DD, or undefined when it is not a valid date: the years 1–9999 as written,
 * as the checker's datetime.date takes them (setUTCFullYear, not Date.UTC, which reads the years 0–99 as 1900–1999).
 */
export function entryDate(cell: string): string | undefined {
  const m = ENTRY_DATE.exec(cell);
  if (!m) return undefined;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const at = new Date(0);
  at.setUTCFullYear(y, mo - 1, d);
  if (y < 1 || at.getUTCFullYear() !== y || at.getUTCMonth() !== mo - 1 || at.getUTCDate() !== d) return undefined;
  return cell;
}

/** The task IDs that start the numbered items of the `## 下一步` section of the page's lines. */
export function nextStepTasks(lines: readonly string[]): Set<string> {
  const span = sectionSpan(lines, 2, '下一步');
  if (!span) return new Set();
  return new Set([...lines.slice(span[0] - 1, span[1]).join('\n').matchAll(NEXT_ITEM)].map(m => m[1]));
}

/** The task numbers a milestone note writes for one state ("T00、T02–T04"), or undefined when a run goes backwards. */
export function noteTasks(text: string): Set<number> | undefined {
  const numbers = new Set<number>();
  for (const m of text.matchAll(NOTE_TASKS)) {
    if (m[2] !== undefined && Number(m[2]) < Number(m[1])) return undefined;
    for (let n = Number(m[1]); n <= Number(m[2] ?? m[1]); n++) numbers.add(n);
  }
  return numbers;
}

/** The tasks as the rule writes them: runs of three or more as "Ta–Tb", the others one by one, separated by 、. */
export function noteTaskText(numbers: Iterable<number>): string {
  const runs: number[][] = [];
  for (const n of [...numbers].sort((a, b) => a - b)) {
    const last = runs.at(-1);
    if (last && last.at(-1) === n - 1) last.push(n);
    else runs.push([n]);
  }
  const two = (n: number) => String(n).padStart(2, '0');
  return runs.flatMap(r => (r.length >= 3 ? [`T${two(r[0])}–T${two(r.at(-1)!)}`] : r.map(n => `T${two(n)}`))).join('、');
}

/**
 * The work state and result of a milestone from those of its tasks (a task without a status row is PLANNED and NOT
 * RUN): PLANNED when every task is, COMPLETE when every task is, else IN PROGRESS; the result is NOT RUN until every
 * task is COMPLETE, then FAILED when a task FAILED, else QUALIFIED when a task is, else PASS.
 */
export function derivedMilestone(tasks: readonly string[], states: ReadonlyMap<string, [string, string]>): [string, string] {
  const rows = tasks.map(t => states.get(t) ?? ['PLANNED', 'NOT RUN']);
  if (rows.every(([w]) => w === 'PLANNED')) return ['PLANNED', 'NOT RUN'];
  if (!rows.every(([w]) => w === 'COMPLETE')) return ['IN PROGRESS', 'NOT RUN'];
  const results = new Set(rows.map(([, r]) => r));
  return ['COMPLETE', results.has('FAILED') ? 'FAILED' : results.has('QUALIFIED') ? 'QUALIFIED' : 'PASS'];
}

/** The task numbers of each state of NOTE_STATES that some task of the milestone has, in that order. */
function noteStates(tasks: readonly string[], states: ReadonlyMap<string, [string, string]>): Map<string, Set<number>> {
  const given = new Map<string, Set<number>>();
  for (const state of NOTE_STATES) {
    const numbers = new Set(tasks.filter(t => (states.get(t)?.[0] ?? 'PLANNED') === state).map(t => Number(t.slice(-2))));
    if (numbers.size > 0) given.set(state, numbers);
  }
  return given;
}

/** Where the task count is among the `；` segments of a note (the first segment after the name that is one); their number without one. */
function countAt(parts: readonly string[]): number {
  for (let i = 1; i < parts.length; i++) if (new RegExp(`^${TASK_COUNT.source}$`).test(parts[i])) return i;
  return parts.length;
}

/**
 * The part of a milestone note its tasks give, as the rule writes it: the task count, then the tasks of each state of
 * NOTE_STATES that some task has, in that order ("4 个任务；T00 IN PROGRESS"). The rendered page of a switched stage
 * writes it (ledger/import/render.ts; koine/0.3/A05/T06 D3).
 */
export function milestoneCounts(tasks: readonly string[], states: ReadonlyMap<string, [string, string]>): string {
  return [`${tasks.length} 个任务`, ...[...noteStates(tasks, states)].map(([state, numbers]) => `${noteTaskText(numbers)} ${state}`)].join('；');
}

/** TS-19: a status note links to history instead of narrating it; its characters at most (stages.ts, `stage-status-note`). */
export const STATUS_NOTE_LIMIT = 300;

/** Whether a milestone note can write `name` and be read back: not empty, without a task count or a queue position (计划与状态页的表, 状态行). */
export const isNoteName = (name: string): boolean => name.trim() !== '' && !TASK_COUNT.test(name) && !QUEUE_POSITION.test(name);

/** The name a milestone note writes: its segments before the task count, the whole note without one (as milestoneNote reads it). */
export function milestoneName(note: string): string {
  const parts = note.split('；');
  return parts.slice(0, countAt(parts)).join('；');
}

/**
 * The note after its name that the tasks of a milestone give ("4 个任务；T00 IN PROGRESS"), or undefined when `note`
 * writes it: a name that names no queue position and no task count, the task count, then the tasks of each state of
 * NOTE_STATES that some task has, in that order, compared as sets. The name ends before the first segment that is the
 * task count, so a whole 成果 written as the name may hold ；.
 */
export function milestoneNote(note: string, tasks: readonly string[], states: ReadonlyMap<string, [string, string]>): string | undefined {
  const given = noteStates(tasks, states);
  const expected = milestoneCounts(tasks, states);
  const parts = note.split('；');
  const at = countAt(parts);
  const name = parts.slice(0, at).join('；');
  const count = at < parts.length ? new RegExp(`^${TASK_COUNT.source}$`).exec(parts[at]) : null;
  const written = new Map<string, Set<number> | undefined>();
  for (const part of parts.slice(at + 1)) {
    const m = NOTE_SEGMENT.exec(part);
    if (!m || written.has(m[2])) return expected;
    written.set(m[2], noteTasks(m[1]));
  }
  const equal = written.size === given.size && [...given].every(([state, numbers]) => {
    const w = written.get(state);
    return w !== undefined && w.size === numbers.size && [...numbers].every(n => w.has(n));
  });
  const order = sameList([...written.keys()], [...given.keys()]);
  if (!isNoteName(name) || !count || Number(count[1]) !== tasks.length || !equal || !order) {
    return expected;
  }
  return undefined;
}

/** Where a judgment points: a path and maybe a line. */
type At = { path: string; line?: number };
/** A judgment: an error unless `level` says otherwise (the milestone rows of a rendered page without its mark are info). */
type Report = (code: string, message: string, at?: At, level?: 'error' | 'info') => void;

/**
 * The number of active slots N of a status page (ADR-0079 decision 2): the one row of the T54 table in its
 * `## 活动位数` section, a positive integer; INITIAL_SLOTS without the section, and also, with an error, when the
 * section has no such table of one such row.
 */
export function slotCount(path: string, doc: MdDoc, report: Report): number {
  const section = doc.allSections().find(s => s.depth === 2 && s.title === '活动位数');
  if (!section) return INITIAL_SLOTS;
  const found = doc.tables(section).map(t => ({ t, b: bindTable(t, 'T54') })).filter(x => x.b);
  if (found.length === 1 && found[0].t.rows.length === 1) {
    const col = found[0].b!.col(0);
    const cell = col === -1 ? undefined : found[0].t.rows[0].cells[col];
    if (cell !== undefined && SLOT_COUNT.test(cell)) return Number(cell);
  }
  const header = tableSpec()?.names('T54').join('|') ?? 'T54';
  report('slot-count-unparsed', `${path}:${section.line}: 活动位数 is not one row of a ${header} table whose first cell is a positive integer; `
    + `${INITIAL_SLOTS} is taken (docs/governance/metadata.md#t54-状态页活动位数)`, { path, line: section.line });
  return INITIAL_SLOTS;
}

/** The project a page belongs to, as the checks need it. */
export interface PageProject {
  name: ProjectId;
  /** The project's ID, anchored: stage major, minor, stream, milestone number, task number. */
  ident: RegExp;
}

/**
 * The `## 下一步` section of a status page against the rule (D3 of koine/0.2/G01/T00; ADR-0079 decision 3): at most one
 * paragraph of at most one sentence before the list, nothing after it, items of NEXT_SHAPE numbered from 1 with the
 * tags of NEXT_TAGS (WAIT_TAGS only where passesOver), and at most N + NEXT_EXTRA items.
 */
export function checkNextSteps(path: string, doc: MdDoc, lines: readonly string[], p: PageProject, report: Report): void {
  const slots = slotCount(path, doc, report);
  const span = sectionSpan(lines, 2, '下一步');
  if (!span) return;
  const shape = (n: number, message: string) => report('next-step-shape', `${path}:${n}: ${message}`, { path, line: n });
  const intro: string[] = [];
  const items: [number, string][] = [];
  const reported = new Set<string>();
  let blank = false;
  for (let n = span[0] + 1; n <= Math.min(span[1], lines.length); n++) {
    const line = lines[n - 1];
    if (!line.trim()) {
      blank = true;
      continue;
    }
    if (NEXT_LIST_ITEM.test(line)) items.push([n, line]);
    else if (items.length > 0) {
      if (!reported.has('after')) {
        reported.add('after');
        shape(n, `下一步 has text after or between its items; each item is one line and the list ends the section (${RULE})`);
      }
    } else {
      if (((blank && intro.length > 0) || /^\s*[-*+]\s/.test(line)) && !reported.has('intro')) {
        reported.add('intro');
        shape(n, `下一步 has more than one paragraph before its list; the introduction is at most one sentence of projection (${RULE})`);
      }
      intro.push(line);
    }
    blank = false;
  }
  const sentences = intro.join(' ').replace(/`[^`]*`/g, '').split('。').filter(s => s.trim());
  if (sentences.length > 1) {
    shape(span[0], `the introduction of 下一步 has ${sentences.length} sentences; it is at most one sentence of projection, the rest belongs in the history records or the plans (${RULE})`);
  }
  items.forEach(([n, line], i) => {
    const place = i + 1;
    const m = NEXT_SHAPE.exec(line);
    if (!m) {
      shape(n, `下一步 item ${place} is not n. \`<Task ID>\`（<tags>）：<criteria>；剩余预算 <size>，<cap>，用 <n>。 (${RULE})`);
      return;
    }
    if (Number(m[1]) !== place) shape(n, `下一步 item ${place} is numbered ${m[1]}`);
    const w = p.ident.exec(m[2]);
    if (!w || w[5] === undefined) shape(n, `下一步 item ${place} names ${m[2]}, not a ${p.name} task`);
    for (const tag of m[3] ? m[3].split('，') : []) {
      if (WAIT_TAGS.includes(tag) && !passesOver(p.name)) {
        shape(n, `下一步 item ${place} has the tag ${pyRepr(tag)}, which marks the decision task koine passes over; a ${p.name} task waiting on the owner holds its slot, tagged 活动，已开工, and its status row says what it waits for (${RULE})`);
      } else if (!NEXT_TAGS.includes(tag)) {
        shape(n, `下一步 item ${place} has the tag ${pyRepr(tag)}; the tags are ${NEXT_TAGS.join('、')} (${RULE})`);
      }
    }
  });
  const limit = slots + NEXT_EXTRA;
  if (items.length > limit) shape(span[0], `下一步 has ${items.length} items, limit ${limit} (TS-17)`);
}

/** One stage of a project, as the status page checks read it. */
export interface StageRead {
  /** `x.y`. */
  label: string;
  /** The index stage plan, when it was read. */
  plan?: string;
  /** The index status page, when it was read. */
  state?: string;
  /** The status pages that were read: the index page, then the milestone pages (ADR-0066). */
  parts: string[];
}

export interface StagePagesInput {
  project: PageProject;
  stages: readonly StageRead[];
  /** ID → dependencies (a milestone: its tasks), as the plan checks read them. */
  definitions: ReadonlyMap<string, readonly string[]>;
  cancelled: ReadonlyMap<string, string>;
  tasks: ReadonlySet<string>;
  /** ID → work state of its last valid status row. */
  states: ReadonlyMap<string, string>;
  /** Whether a task is COMPLETE: by its status row, or, of a stage a switched project left, by the ledger (stages.ts). */
  complete: (id: string) => boolean;
  /** The tasks a reference stands for (a milestone: its tasks). */
  closure: (id: string) => string[];
  docs: ReadonlyMap<string, MdDoc>;
  /** Each document's lines without front matter and fenced code. */
  prose: Pick<ReadonlyMap<string, string[]>, 'get'>;
  /** The current stage status pages (currentStatusPages). */
  current: ReadonlySet<string>;
  report: Report;
  /**
   * The project's switched stage (koine/0.3/A05/T02 D3): its page is the export's rendered page, whose rows are the
   * ledger's; the slots are T56's `slot` column (absent while the export writes no tasks.tsv). The pages of the stages
   * it left are not judged (koine/0.3/A04/T07 D2).
   */
  switched?: LedgerRead;
  /** The low findings the project took in 台账 before it was rolled back (lib/ledger-view.ts lowTaken; koine/0.3/A04/T07 D3). */
  lowTaken?: ReadonlySet<string>;
}

/**
 * A stage read from the export (StagePagesInput.switched): its slots and the tasks of its T56 (`tasks.tsv` of the same
 * export: task → its work state and result, the tasks of a plan cancelled with events of the ledger among them), and
 * whether its rendered page carries the mark DERIVED_MARK (ledger/export/snapshot.ts: its milestone rows derived from
 * that T56; koine/0.3/A05/T06 D3).
 */
export interface LedgerRead {
  stage: string;
  slots?: ReadonlyMap<string, boolean>;
  tasks?: ReadonlyMap<string, readonly [string, string]>;
  derived?: boolean;
}

/** The checks of the status pages of one project's stages (the checker's order: status rows, register, reserved). */
export function checkStagePages(input: StagePagesInput): void {
  const { project: p, report } = input;
  for (const stage of input.stages) {
    if (stage.state === undefined) continue;
    const path = stage.state;
    const doc = input.docs.get(path)!;
    const lines = input.prose.get(path)!;
    // A switched stage (koine/0.3/A05/T02 D3): the rendered page is current; its 下一步 is the ledger's and not checked,
    // its task notes and its slots are; its milestone rows are checked against the T56 of the same export (koine/0.3/A05/T06
    // D3); its reserved tasks are judged by T56's slots.
    const ledger = input.switched?.stage === stage.label ? input.switched : undefined;
    if (ledger) checkStatusPage(input, stage, ledger);
    else if (input.current.has(path) && !UNREWRITTEN_STATUS_PAGES.has(path)) checkStatusPage(input, stage);
    // The severity of an entry is the transition's (low findings are not registered) on the pages in git of a project not
    // in 台账 only (koine/0.3/A04/T03 D3), but for the low findings a rolled back project took there: they are on the page
    // the rollback restored (koine/0.3/A04/T07 D3).
    const severity = input.switched === undefined && !RENDERED_PAGE.test(path);
    const assigned = checkRegister(path, doc, p, input.definitions, input.cancelled, report, severity, input.lowTaken, ledger?.tasks);
    if (assigned === undefined || stage.plan === undefined) continue;
    // The queue's 预留 column, as Task.reserved and stage-checkpoint-reserved read it (plans-stage.ts queueReserved).
    const planDoc = input.docs.get(stage.plan);
    const reserved = planDoc ? queueReserved(planDoc, false) : [];
    if (ledger && !ledger.slots) continue;
    // `listed`: the tasks in an active slot, by 下一步 or, on a switched stage, by the export (T56 slot).
    const listed = ledger ? new Set([...ledger.slots!].flatMap(([id, slot]) => (slot ? [id] : []))) : nextStepTasks(lines);
    const [none, idle, take] = ledger
      ? ['the export gives it no active slot (T56 slot)', 'it takes no active slot, but the export gives it one (T56 slot)', 'the export gives it one (T56 slot)']
      : ['no item of 下一步 starts with it', 'no item of 下一步 starts with it', 'an item of 下一步 starts with it'];
    for (const id of sorted(reserved.filter(x => input.tasks.has(x)))) {
      const w = p.ident.exec(id)!;
      // The checker compared the stage as numbers (stage_of).
      if (`${Number(w[1])}.${Number(w[2])}` !== stage.label.split('.').map(Number).join('.')) continue;
      const state = input.states.get(id) ?? 'PLANNED';
      const ready = (input.definitions.get(id) ?? []).every(dep => input.closure(dep).every(needed => input.complete(needed)));
      const at = { path };
      if (state === 'IN PROGRESS' && !listed.has(id)) {
        report('reserved-next-step', `${path}: reserved task ${id} is IN PROGRESS, but ${none}`, at);
      } else if (state === 'PLANNED' && !assigned.has(id) && listed.has(id)) {
        report('reserved-next-step', `${path}: reserved task ${id} is idle: no OPEN finding names it in 承接任务, so ${idle} (ADR-0056)`, at);
      } else if (state === 'PLANNED' && assigned.has(id) && ready && ruleHas('reservedFirst', p.name) && !listed.has(id)) {
        report('reserved-next-step', `${path}: reserved task ${id} is runnable: an OPEN finding names it in 承接任务 and its dependencies are COMPLETE, so it takes an active slot and ${take} (ADR-0056)`, at);
      }
    }
  }
}

/**
 * The findings register of a status page. Returns the task IDs that an OPEN entry names in its 承接任务 cell, or
 * undefined when the page has no register or keeps the old columns (no reserved task is checked then). `severity`:
 * whether an entry's severity is judged (`finding-severity`; not on a rendered page or a project in 台账); `lowTaken`:
 * the entries it is not judged of (StagePagesInput.lowTaken). `exported`: the tasks of the T56 of the export a rendered
 * page came with (LedgerRead.tasks): one the plan read does not define yet is no undefined task, and one it has
 * cancelled is reported whether or not T56 lists it.
 */
export function checkRegister(path: string, doc: MdDoc, p: PageProject, definitions: ReadonlyMap<string, readonly string[]>, cancelled: ReadonlyMap<string, string>, report: Report, severity = true, lowTaken?: ReadonlySet<string>, exported?: ReadonlyMap<string, unknown>): Set<string> | undefined {
  const tables = findingTables(doc);
  if (tables.length === 0) return undefined;
  const { header: FINDING_HEADER, old: OLD_FINDING_HEADER } = findingHeaders();
  const first = tables[0].header;
  for (const t of tables) {
    const at = { path, line: t.line };
    if (!sameList(t.header, FINDING_HEADER) && !sameList(t.header, OLD_FINDING_HEADER)) {
      report('finding-register', `${path}:${t.line}: the findings register has the columns ${FINDING_HEADER.join(' | ')}`, at);
      return undefined;
    }
    if (!sameList(t.header, first)) {
      report('finding-register', `${path}:${t.line}: the ${t.disposed ? 'disposed' : 'open'} findings table has other columns than the first one`, at);
      return undefined;
    }
  }
  for (const t of tables) {
    for (const { line, cells } of t.rows) {
      if (cells.length !== t.header.length) continue;
      const at = { path, line };
      const state = cells[2];
      if (t.disposed && !DISPOSED_STATES.includes(state)) {
        report('finding-state-table', `${path}:${line}: ${cells[0]} is ${pyRepr(state)} under ### 已处置, which holds ${DISPOSED_STATES.join(', ')}; an entry that is OPEN again (a DEFERRED entry whose handling task the owner named) moves back to the open table (ADR-0070)`, at);
      } else if (!t.disposed && state !== OPEN_STATE) {
        report('finding-state-table', `${path}:${line}: ${cells[0]} is ${pyRepr(state)} in the open findings table; a disposed entry moves under ### 已处置 (ADR-0070)`, at);
      }
      const day = entryDate(cells[1]);
      if (day === undefined) {
        report('finding-date', `${path}:${line}: ${cells[0]} has the 日期 ${pyRepr(cells[1])}; write a valid date as YYYY-MM-DD (${RULE})`, at);
      } else if (severity && day >= SEVERITY_FROM && !SEVERITY.some(s => cells[4].startsWith(s)) && !lowTaken?.has(cells[0])) {
        report('finding-severity', `${path}:${line}: ${cells[0]} is dated ${cells[1]}, on or after ${SEVERITY_FROM}, so its 发现 cell starts with （高） or （中）; a low finding is one line in its record, not an entry (TS-08, ADR-0073)`, at);
      }
    }
  }
  if (sameList(first, OLD_FINDING_HEADER)) {
    if (!LEGACY_FINDING_HEADER.has(path)) {
      report('finding-register', `${path}:${tables[0].line}: the findings register lacks the 承接任务 column (ADR-0056); only the closed kalyx 0.1 page (LEGACY_FINDING_HEADER) keeps the old columns`, { path, line: tables[0].line });
    }
    return undefined;
  }
  const assigned = new Set<string>();
  for (const t of tables) {
    for (const { line, cells } of t.rows) {
      if (cells.length !== FINDING_HEADER.length) continue;
      const at = { path, line };
      const cell = cells.at(-1)!;
      if (!assigneeCell().test(cell)) {
        report('finding-assignee-format', `${path}:${line}: 承接任务 of ${cells[0]} is — or backticked task IDs separated by 、, not ${pyRepr(cell)}`, at);
        continue;
      }
      const named = [...cell.matchAll(/`([^`]+)`/g)].map(m => m[1]);
      for (const id of sorted(new Set(named.filter((x, i) => named.indexOf(x) !== i)))) {
        report('finding-assignee-format', `${path}:${line}: 承接任务 of ${cells[0]} names ${id} twice`, at);
      }
      for (const id of sorted(new Set(named))) {
        if (!id.startsWith(`${p.name}/`)) continue;
        if (cancelled.has(id)) report('finding-assignee-unknown', `${path}:${line}: 承接任务 of ${cells[0]} names the cancelled task ${id}`, at);
        else if (!definitions.has(id) && !exported?.has(id)) report('finding-assignee-unknown', `${path}:${line}: 承接任务 of ${cells[0]} names the undefined task ${id}`, at);
      }
      if (cells[2] === 'OPEN') for (const id of named) assigned.add(id);
    }
  }
  return assigned;
}

/**
 * The status rows and 下一步 of a current stage status page (D2 and D3 of koine/0.2/G01/T00): no queue position in a
 * task row's note, and each milestone row's work state, result and note as its tasks in the stage plan give them. The
 * rows are those of the stage's status pages (the index page and its milestone pages, ADR-0066); 下一步 is the index
 * page's.
 *
 * A switched stage's rendered page (`ledger`; koine/0.3/A05/T02 D3): 下一步 is the ledger's and not
 * checked. Its milestone rows are judged as a page's (T08), but against the export the page came with, not the plan of
 * the commit read (koine/0.3/A05/T06 D3, design row 18): a milestone's tasks are those of the stage's T56 (`tasks.tsv`)
 * whose ID less its last segment is the milestone's, cancelled ones with events among them, each with T56's work state
 * and result. Errors only on a page that carries the mark (DERIVED_MARK: the renderer derived its milestone rows from that
 * T56); on one without it (an export before the mark) they are info. Without a T56 nothing is judged; a page with the
 * mark and no T56 beside it (no export writes one: the mark comes with the T56 the renderer read) is one info,
 * `stage-milestone-unchecked`.
 */
function checkStatusPage(input: StagePagesInput, stage: StageRead, ledger?: LedgerRead): void {
  const { project: p, report } = input;
  const written = new Map<string, { path: string; line: number; work: string; result: string; note: string }>();
  for (const path of stage.parts) {
    for (const { line, cells } of typedRows(input.docs.get(path)!, ['T08', 'T09'], false)) {
      const w = cells.length > 0 ? p.ident.exec(cells[0]) : null;
      if (w && `${w[1]}.${w[2]}` === stage.label && cells.length === 4 && WORK.has(cells[1]) && RESULT.has(cells[2]) && !written.has(cells[0])) {
        written.set(cells[0], { path, line, work: cells[1], result: cells[2], note: cells[3] });
      }
    }
  }
  const states = new Map<string, [string, string]>([...written].map(([id, w]) => [id, [w.work, w.result]]));
  for (const [id, w] of written) {
    const at = { path: w.path, line: w.line };
    if (p.ident.exec(id)![5] !== undefined) {
      const found = QUEUE_POSITION.exec(w.note);
      if (found) {
        report('stage-status-queue-position', `${w.path}:${w.line}: the note of ${id} names the queue position ${pyRepr(found[0])}; the progress queue alone orders the tasks (TS-17, ${RULE})`, at);
      }
      continue;
    }
    if (ledger && !ledger.tasks) continue;
    // on a rendered page: the tasks of T56, and their states; the message names the export, and is info without the mark
    const t56 = ledger?.tasks;
    const tasks = t56 ? sorted([...t56.keys()].filter(t => p.ident.exec(t)?.[5] !== undefined && t.slice(0, t.lastIndexOf('/')) === id))
      : sorted((input.definitions.get(id) ?? []).filter(dep => p.ident.exec(dep)?.[5] !== undefined));
    const given = t56 ? new Map([...t56].map(([t, s]): [string, [string, string]] => [t, [s[0], s[1]]])) : states;
    const level = ledger && !ledger.derived ? 'info' : 'error';
    const via = ledger ? ' in the T56 (tasks.tsv) of the same export' : '';
    const why = level === 'info' ? '; the page has no mark of derived milestone rows (an export before koine/0.3/A05/T06), so this is info' : '';
    const derived = derivedMilestone(tasks, given);
    if (w.work !== derived[0] || w.result !== derived[1]) {
      report('stage-milestone-state', `${w.path}:${w.line}: ${id} is ${w.work} ${w.result}, but its tasks${via} give ${derived.join(' ')} (${RULE})${why}`, at, level);
    }
    const expected = milestoneNote(w.note, tasks, given);
    if (expected !== undefined) {
      report('stage-milestone-note', `${w.path}:${w.line}: the note of ${id} is ${pyRepr(w.note)}, but its tasks${via} give <name>；${expected}, the name naming no queue position or task count (${RULE})${why}`, at, level);
    }
  }
  if (ledger?.derived && !ledger.tasks && stage.state !== undefined) {
    report('stage-milestone-unchecked', `${stage.state}: the rendered page says its milestone rows are derived (${DERIVED_MARK}), but the export has no T56 (tasks.tsv) of ${p.name} ${stage.label} beside it; they are not checked`, { path: stage.state }, 'info');
  }
  // A switched stage: 下一步 is the ledger's (koine/0.3/A05/T02 D3); the slots of the rendered page are still read.
  if (ledger) slotCount(stage.state!, input.docs.get(stage.state!)!, report);
  else checkNextSteps(stage.state!, input.docs.get(stage.state!)!, input.prose.get(stage.state!)!, p, report);
}

/** A row of the overview's project table (T16) and the page its record cell names. */
interface OverviewRow {
  row: MdRow;
  /** Whether the row has the header's cells. */
  whole: boolean;
  /**
   * The repository path the first link of the record cell (当前权威记录) names: '' when the cell has no link, the link
   * is to another site or cannot be decoded, or the row is not whole.
   */
  target: string;
  /** `target` when it is a stage status page: progress/projects/<p>-<x.y>.md with plans/<p>-<x.y>.md, both documents. */
  page?: string;
}

/**
 * The overview's project table: the first T16 table of progress/README.md (either header) and its rows; undefined
 * without the overview, null when it has no such table.
 */
function overviewTable(files: ReadonlyMap<string, string>): { b: BoundTable; headers: string[]; rows: OverviewRow[] } | null | undefined {
  const text = files.get(OVERVIEW_PAGE);
  if (text === undefined) return undefined;
  const found = parsePage(text).tables().map(t => ({ t, b: bindTable(t, 'T16') })).find(x => x.b);
  if (!found) return null;
  const b = found.b!;
  const col = b.col(6);
  const rows = found.t.rows.map((row): OverviewRow => {
    const whole = row.cells.length === found.t.headers.length;
    // The first link of the cell, as the parser gives it (DD-150): inline, reference and autolinks, extended ones too.
    const link = whole && col !== -1 ? row.links.find(l => l.cell === col) : undefined;
    if (!link || /^[a-z][a-z0-9+.-]*:/i.test(link.url) || link.url.startsWith('//')) return { row, whole, target: '' };
    let target: string;
    try {
      target = posix.normalize(posix.join(posix.dirname(OVERVIEW_PAGE), decodeURIComponent(link.url.replace(/[?#].*$/s, ''))));
    } catch {
      return { row, whole, target: '' };
    }
    const page = STATUS_PAGE.test(target) && files.has(target) && files.has(`plans/${posix.basename(target)}`) ? target : undefined;
    return { row, whole, target, ...(page ? { page } : {}) };
  });
  return { b, headers: found.t.headers, rows };
}

/**
 * The current stage status pages: the page the first link of the record cell (当前权威记录) of each row of the
 * progress overview's project table (T16, either header) names, when it is progress/projects/<p>-<x.y>.md and the
 * stage plan plans/<p>-<x.y>.md of the same name is a document too.
 */
export function currentStatusPages(files: ReadonlyMap<string, string>): Set<string> {
  return new Set((overviewTable(files)?.rows ?? []).flatMap(r => (r.page ? [r.page] : [])));
}

/** The 状态 of a project row that the overview judges (T16); the 工作状态 of a project the ledger gives is STATE_FROM_LEDGER. */
const PROJECT_IN_PROGRESS = '进行';
/** The two work states of a project row (docs/governance/tracking.md#工作状态与验证结果). */
const OVERVIEW_STATES = ['PLANNED', 'IN PROGRESS'];

/**
 * The work states of the status rows of the stage whose index status page is `page` (the rows of the T08 and T09 tables
 * of it and of its milestone pages, ADR-0066, whose first cell is a milestone or task ID; DD-148), as written.
 */
function stageStates(files: ReadonlyMap<string, string>, page: string): string[] {
  const stem = page.slice(0, -'.md'.length);
  const out: string[] = [];
  for (const [path, text] of files) {
    if (path !== page && !(path.startsWith(`${stem}-`) && /^[a-z]\d{2}\.md$/.test(path.slice(stem.length + 1)))) continue;
    for (const { cells } of typedRows(parsePage(text), ['T08', 'T09'], false)) if (cells.length >= 2 && ident().test(cells[0])) out.push(cells[1]);
  }
  return out;
}

/**
 * The progress overview's project rows against the stage status pages (the checker's validate_overview; see the head
 * of this module). Nothing is judged without progress/README.md. The messages are those the extractor gave as
 * warnings before batch 3 (the site reads readme-state-stale's), the row's project named by its key, the last word of
 * its Project cell; the two judgments it did not make are worded alike. `switched`: the projects in 台账; `effective`:
 * the stage of each project with a row of the ledger effectivity table (T55), 影子 and 已回退 included.
 */
export function checkOverview(
  files: ReadonlyMap<string, string>, report: (code: string, message: string, at: At) => void, switched: ReadonlySet<string> = new Set(),
  effective: ReadonlyMap<string, string> = new Map(),
): void {
  const table = overviewTable(files);
  if (table === undefined) return;
  if (table === null) {
    const headers = tableSpec()?.type('T16')?.headers ?? [];
    report('readme-project-table', `${OVERVIEW_PAGE} has no project table with the header ${headers.map(h => h.join(' | ')).join(' or ')}`, { path: OVERVIEW_PAGE });
    return;
  }
  const { b } = table;
  const stateCol = b.col(1), workCol = b.col(2);
  for (const { row, whole, target, page } of table.rows) {
    const at = { path: OVERVIEW_PAGE, line: row.line };
    if (!whole) {
      report('readme-project-row', `${OVERVIEW_PAGE}: a project row has the cells ${table.headers.join(' | ')}; this one has ${row.cells.length}`, at);
      continue;
    }
    // After the migration (koine/0.3/C00/T00) the table has every project; only those in progress have a work state.
    if (stateCol !== -1 && row.plain[stateCol].trim() !== PROJECT_IN_PROGRESS) continue;
    const name = row.plain[0].trim();
    const project = (/·\s*(\S+)\s*$/.exec(name)?.[1] ?? name).toLowerCase();
    const written = workCol === -1 ? '' : row.cells[workCol].trim();
    // Both places say the current stage: the current status pages and the ledger's plan view take it from this link, the
    // export's stage and the pointer page from the table.
    const stage = effective.get(project);
    if (page !== undefined && stage !== undefined && page !== statusPagePath(project, stage)) {
      report('readme-record-stage', `${OVERVIEW_PAGE}: the first link of the record cell of ${project} is ${page}, but the ledger effectivity table `
        + `(${EFFECTIVITY_PAGE}, 台账生效表) gives stage ${stage}: an instantiation changes both in one pull request`, at);
    }
    // A switched project's work state is the ledger's: its cell is `见台账`, and only a switched project's is
    // (T16; metadata.md#指向页; koine/0.3/A05/T02 D3); its first link is still its pointer page.
    if (switched.has(project) !== (written === STATE_FROM_LEDGER)) {
      report('readme-state-value', switched.has(project)
        ? `${OVERVIEW_PAGE} shows ${project} as ${written}, but ${project} is switched to the ledger (docs/governance/tracking.md, 台账生效表): its work state is ${STATE_FROM_LEDGER}`
        : `${OVERVIEW_PAGE} shows ${project} as ${STATE_FROM_LEDGER}, but ${project} is not switched to the ledger (docs/governance/tracking.md, 台账生效表): its work state is PLANNED or IN PROGRESS`, at);
      continue;
    }
    if (written === STATE_FROM_LEDGER) {
      if (page === undefined) {
        report('readme-record-link', `${OVERVIEW_PAGE}: the first link of the record cell of ${project} is not a stage status page `
          + 'progress/projects/<project>-<stage>.md with the stage plan plans/<project>-<stage>.md', at);
      }
      continue;
    }
    if (page === undefined) {
      report('readme-record-link', `${OVERVIEW_PAGE}: the first link of the record cell of ${project} is not a stage status page `
        + 'progress/projects/<project>-<stage>.md with the stage plan plans/<project>-<stage>.md', at);
      continue;
    }
    const started = stageStates(files, page).some(s => s !== 'PLANNED');
    if (!OVERVIEW_STATES.includes(written)) {
      const derived = started ? 'IN PROGRESS (it has started work)' : 'PLANNED (every status row of it is PLANNED)';
      report('readme-state-value', `${OVERVIEW_PAGE} shows ${project} as ${written}, but a project row is PLANNED or IN PROGRESS; ${target} gives ${derived}`, at);
    } else if (written === 'PLANNED' && started) {
      report('readme-state-stale', `${OVERVIEW_PAGE} shows ${project} as PLANNED, but ${target} has started work`, at);
    } else if (written === 'IN PROGRESS' && !started) {
      report('readme-state-stale', `${OVERVIEW_PAGE} shows ${project} as IN PROGRESS, but every row of ${target} is PLANNED`, at);
    }
  }
}
