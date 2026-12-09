// Stage plans (plans/<p>-<stage>.md): milestones, tasks, criteria, version checkpoints, the
// progress queue, cancelled tasks, the dependency graph and the cross-project relations written
// in task rows and in the plan's own prerequisite tables. A stage plan split by milestone
// (ADR-0066) is read as its index page joined with its milestone pages (joinStagePlan).
//
// Rules follow casxi-build scripts/check_krepi_stages.py (see the survey, plans.md §1–§7): tables
// are found by header text, IDs use ASCII look-arounds and EN DASH ranges (shared/ids.ts), a
// milestone reference stands for all of its tasks, every task row has six cells. Drift is reported
// as diagnostics; a bad row never stops the parse.

import { posix } from 'node:path';
import type {
  Budget, Checkpoint, Criterion, Day, Diagnostic, Edge, EdgeKind, EntityId, Md, Milestone, ProjectId, Task, Version,
} from '../../shared/model.ts';
import { parseWorkId, scanRefs, type Ref } from '../../shared/ids.ts';
import { diag, type ParseCtx } from '../lib/context.ts';
import { alternation, projectPattern, ruleHas } from '../lib/projects.ts';
import { bindTable, budgetScales, tableSpec, type BoundTable } from '../lib/spec.ts';
import { parseMd, type MdDoc, type MdRow, type MdSection, type MdTable } from '../../parse/md.ts';
import {
  activeProjects, archivedStageFile, milestonePlanFile, NONE, stageFile, budgetHead, cell, labelAround, mentionRole, negatedBefore, oneLine,
  parseBudget, parsePositions, plain, resolvePath, splitCriteria, splitTop, stripTicks, uniq,
} from './plans-util.ts';
import { scopeRefs } from './plans-scope.ts';
import { splitOutside } from '../lib/three-cells.ts';

const CHECKPOINT_TAG = /^v\d+\.\d+\.\d+(?:-dev\.\d+)?$/;

/** Everything one stage plan yields. Entities are complete model objects (status fields at their defaults). */
export interface StagePlan {
  project: ProjectId;
  stage: string;
  version: EntityId;
  path: string;
  title?: string;
  milestones: Milestone[];
  /** Defined tasks (cancelled ones excluded), in plan row order. */
  tasks: Task[];
  /** Tasks listed under 取消的任务 (work CANCELLED). */
  cancelled: Task[];
  criteria: Criterion[];
  checkpoints: Checkpoint[];
  edges: Edge[];
  diagnostics: Diagnostic[];
  /** The plan changes of the queue that are no tasks (Version.queueChanges). */
  queueChanges: NonNullable<Version['queueChanges']>;
  /** Archived with its project (plans/archive/<p>-<stage>.md): a frozen version. */
  archived?: {
    /** Day of the `> **已冻结（YYYY-MM-DD）。**` banner. */
    day?: Day;
    /** The banner paragraph as written. */
    banner?: Md;
    /** First paragraph of `## 阶段目标`. */
    goal?: Md;
    /** The archived status page the plan links (progress/archive/<p>-<stage>.md). */
    statusPage?: string;
  };
}

interface Row {
  task: Task;
  line: number;
  deliverable: Md;
  criteria: Md;
  excludes: Md;
  deps: Md;
  critParts: ReturnType<typeof splitCriteria>['parts'];
  depRefs: string[];
}

const workRefs = (raw: string): Ref[] => scanRefs(raw, { bareNumbers: false }).filter(r => r.kind === 'work');

/** The names of type `id`'s columns (lib/spec.ts) that a table bound by an old header lacks. */
function headerMismatch(t: MdTable, b: BoundTable): string[] {
  const spec = tableSpec();
  return (spec?.names(b.type) ?? []).filter((_, i) => spec!.index(b.type, i, t.headers) === -1);
}

/** The tables of `tables` that are of `type` (lib/spec.ts; old headers too when `legacy`), bound. */
function typed(tables: readonly MdTable[], type: string, legacy: boolean): { t: MdTable; b: BoundTable }[] {
  return tables.flatMap(t => {
    const b = bindTable(t, type, legacy);
    return b ? [{ t, b }] : [];
  });
}

/** Raw cell of the type's column `i`, or undefined. */
const colCell = (b: BoundTable, row: MdRow, i: number) => (b.col(i) === -1 ? undefined : row.cells[b.col(i)]);

/**
 * The progress queue of a stage plan: the first table of type T04 (lib/spec.ts; old headers too when
 * `legacy`) in its `## 推进队列` section, undefined without one; `section` is undefined when the plan
 * has no such section. The one reading of the queue: the entities here and the queue checks of
 * sources/stages.ts take it (DD-169, koine/0.3/A01/T01 D2).
 */
export function queueTable(doc: MdDoc, legacy: boolean): { section?: MdSection; table?: { t: MdTable; b: BoundTable } } {
  const section = doc.section('推进队列', 2);
  if (!section) return {};
  const table = typed(doc.tables(section), 'T04', legacy)[0];
  return table ? { section, table } : { section };
}

/**
 * The scale and limit of a budget whose old reading gives no scale, from the head of its first clause
 * (Budget.head): `size`; a limit in `批` as `batchLimit`, in `PR` or `atlas/ 的 PR` as `prLimit`, with the
 * text after the scale up to the next “，” outside brackets as `prLimitText` (as the old reading takes it).
 */
export function budgetFromHead(b: Budget, head: NonNullable<Budget['head']>): void {
  if (!['S', 'M', 'L', 'XL'].includes(head.size)) return;
  b.size = head.size as Budget['size'];
  if (head.unit === '批') {
    b.batchLimit = head.limit;
    return;
  }
  b.prLimit = head.limit;
  const afterScale = splitOutside(splitOutside(b.raw.trim(), '；')[0], '，')[1];
  if (afterScale) b.prLimitText = afterScale.trim();
}

/**
 * The task ids the queue of a stage plan marks reserved (T04's 预留 cell `是`; ADR-0079 decision 9). The
 * reserved rows are the ones the `**SR：` line names; after the migration the line states the rule only
 * and names none, and the column gives them (koine/0.3/A02/T00 inventory no 71): the three readers
 * (Task.reserved here, sources/stages.ts and sources/stage-pages.ts) take these only then, or where the
 * plan has no `**SR：` line.
 */
export function queueReserved(doc: MdDoc, legacy: boolean): string[] {
  const { table } = queueTable(doc, legacy);
  if (!table || table.b.col(2) === -1) return [];
  return table.t.rows.filter(row => colCell(table.b, row, 2)?.trim() === '是').map(row => stripTicks(colCell(table.b, row, 1) ?? '')).filter(Boolean);
}

/** A milestone's section of a stage plan page and the task tables (T02) in it. */
export interface TaskTables {
  milestone: string;
  section: MdSection;
  tables: { t: MdTable; b: BoundTable }[];
}

/**
 * The task tables of a stage plan page: the tables of type T02 (lib/spec.ts; old headers too when
 * `legacy`) in each section whose title is a milestone ID `isMilestone` takes followed by its name,
 * where the spec places T02 (各里程碑一节, `### <ID> <名称>`; the H1 `# <ID> <名称>` of a milestone
 * page). A task table elsewhere on the page is not read. The one reading of the task rows: the task
 * entities here and the definitions the checks of sources/stages.ts judge take it (0.3's DD-221).
 */
export function taskTables(doc: MdDoc, isMilestone: (id: string) => boolean, legacy: boolean): TaskTables[] {
  return doc.allSections().flatMap(section => {
    const m = /^(\S+)\s+(.+)$/.exec(section.title);
    return m && isMilestone(m[1]) ? [{ milestone: m[1], section, tables: typed(doc.tables(section), 'T02', legacy) }] : [];
  });
}

/** A milestone page of a split stage plan (milestonePlanFile) and its text. */
export interface MilestonePage {
  path: string;
  text: string;
}

/** The milestone pages in `files` of the live stage plan at `path` (plans/<p>-<x.y>.md), in path order. */
export function milestonePages(files: Readonly<Record<string, string>>, path: string): MilestonePage[] {
  const live = stageFile().exec(path);
  if (!live) return [];
  return Object.keys(files).sort().flatMap(p => {
    const m = milestonePlanFile().exec(p);
    return m && m[1] === live[1] && m[2] === live[2] ? [{ path: p, text: files[p] }] : [];
  });
}

/** A split stage plan joined into one text (joinStagePlan). */
export interface JoinedStagePlan {
  text: string;
  /** Where line n of `text` comes from: at[n - 1], a path and a 1-based line. */
  at: { path: string; line: number }[];
  diagnostics: Diagnostic[];
}

/**
 * The lines of a milestone page after its H1 and the first block after it (the paragraph that links
 * back to the index page, whatever kind of block it is), numbered; the blocks are the parse layer's
 * (parse/md.ts). A table right after the H1 is kept.
 */
export function pageBody(text: string): { line: number; text: string }[] {
  const doc = parseMd(text);
  const lines = doc.lines.slice();
  if (lines[lines.length - 1] === '') lines.pop();
  const blocks = doc.blocks();
  const h1 = blocks.find(b => b.type === 'heading' && doc.headings.some(h => h.line === b.line && h.depth === 1 && h.atxLine));
  const after = blocks.find(b => b.line > (h1 ? h1.endLine : 0));
  // 0-based index of the first body line: the table itself, or the line after the first block.
  const n = !after ? lines.length : after.type === 'table' ? after.line - 1 : after.endLine;
  const body = lines.slice(n).map((l, i) => ({ line: n + i + 1, text: l }));
  while (body.length > 0 && body[body.length - 1].text.trim() === '') body.pop();
  return body;
}

/**
 * A stage plan split by milestone (ADR-0066 decisions 2–5) as one text, read as the plan was before the split: the
 * index page `text` at `path`, where the body of each milestone section (`### <milestone ID> …`, a line linking its
 * page) becomes the body of the milestone page after the page's H1 and the first block after it (the link back to the index
 * page). A page whose milestone has no section on the index page is appended as a section of its own, with a
 * warning. `at` maps each line to its page: a section's heading to its page's H1, its body to the page's lines.
 */
export function joinStagePlan(text: string, path: string, pages: readonly MilestonePage[], ctx: ParseCtx): JoinedStagePlan {
  const lines = text.split('\n');
  const byMilestone = new Map<string, MilestonePage>();
  for (const page of pages) {
    const m = milestonePlanFile().exec(page.path);
    if (m) byMilestone.set(`${m[1]}/${m[2]}/${m[3].toUpperCase()}`, page);
  }
  const replaced = new Map<number, { end: number; page: MilestonePage }>();
  const used = new Set<MilestonePage>();
  for (const s of parseMd(text).allSections()) {
    const page = byMilestone.get(/^(\S+)\s/.exec(s.title)?.[1] ?? '');
    if (!page || used.has(page)) continue;
    used.add(page);
    replaced.set(s.line, { end: Math.max(s.line, s.endLine), page });
  }
  const out: string[] = [];
  const at: JoinedStagePlan['at'] = [];
  const diagnostics: Diagnostic[] = [];
  const emit = (line: string, from: { path: string; line: number }) => {
    out.push(line);
    at.push(from);
  };
  const emitBody = (page: MilestonePage) => {
    for (const b of pageBody(page.text)) emit(b.text, { path: page.path, line: b.line });
  };
  for (let n = 1; n <= lines.length; n++) {
    const r = replaced.get(n);
    if (!r) {
      emit(lines[n - 1], { path, line: n });
      continue;
    }
    emit(lines[n - 1], { path: r.page.path, line: 1 });
    emitBody(r.page);
    n = r.end;
  }
  for (const page of pages.filter(p => !used.has(p))) {
    const title = parseMd(page.text).title ?? posix.basename(page.path, '.md');
    diagnostics.push(diag('warning', 'plan-milestone-page-unlinked', `${page.path}: ${path} has no section for this milestone page`, ctx.src(page.path, 1)));
    if (out[out.length - 1] !== '') emit('', { path: page.path, line: 1 });
    emit(`## ${title}`, { path: page.path, line: 1 });
    emitBody(page);
    emit('', { path: page.path, line: 1 });
  }
  return { text: out.join('\n'), at, diagnostics };
}

/**
 * Parse one stage plan. `path` must match plans/<p>-<stage>.md, or plans/archive/<p>-<stage>.md for
 * a plan archived with its project: then the result carries `archived` and its diagnostics are
 * summarised per code as 'info' (a frozen page is never edited again, so the older formats it was
 * written in are expected). `pages` are the milestone pages of a live plan split by milestone
 * (milestonePages): the plan is then read joined with them (joinStagePlan), and the source of
 * each entity and diagnostic is the page its line comes from.
 */
export function parseStagePlan(text: string, path: string, ctx: ParseCtx, pages: readonly MilestonePage[] = [], closed = false): StagePlan | undefined {
  const live = stageFile().exec(path);
  const fm = live ?? archivedStageFile().exec(path);
  if (!fm) return undefined;
  if (live && pages.length > 0) {
    const joined = joinStagePlan(text, path, pages, ctx);
    const where = (line?: number) => (line !== undefined ? joined.at[line - 1] : undefined);
    const src: ParseCtx['src'] = (p, line, endLine, anchor) => {
      const a = p === path ? where(line) : undefined;
      if (!a) return ctx.src(p, line, endLine, anchor);
      const b = where(endLine);
      return ctx.src(a.path, a.line, b && b.path === a.path ? b.line : undefined, anchor);
    };
    const out = parseStage(parseMd(joined.text), path, fm[1] as ProjectId, fm[2], { ...ctx, src }, line => where(line)?.path ?? path, closed);
    out.diagnostics.push(...joined.diagnostics);
    return out;
  }
  const doc = parseMd(text);
  const out = parseStage(doc, path, fm[1] as ProjectId, fm[2], ctx, undefined, closed);
  if (live) return out;
  out.archived = archiveFacts(doc, path, out.project, out.stage);
  out.diagnostics = summarizeArchived(out.diagnostics);
  return out;
}

/** Diagnostics of an archived plan: one 'info' per code, with the count and the first message. */
function summarizeArchived(list: Diagnostic[]): Diagnostic[] {
  const by = new Map<string, Diagnostic[]>();
  for (const d of list) (by.get(d.code) ?? by.set(d.code, []).get(d.code)!).push(d);
  return [...by.values()].map(ds => ds.length === 1
    ? { ...ds[0], level: 'info' as const }
    : { ...ds[0], level: 'info' as const, message: `${ds.length} × ${ds[0].code} in a frozen plan, e.g. ${ds[0].message}` });
}

/** Banner, goal and status page of an archived stage plan. */
function archiveFacts(doc: MdDoc, path: string, project: string, stage: string): NonNullable<StagePlan['archived']> {
  const out: NonNullable<StagePlan['archived']> = {};
  const quote = doc.root.children.find(n => n.type === 'blockquote');
  const banner = quote ? doc.rawOf(quote).replace(/^>\s?/gm, '').trim() : undefined;
  const day = banner ? /已(?:冻结|归档)（(\d{4}-\d{2}-\d{2})）/.exec(banner)?.[1] : undefined;
  if (banner && day) out.banner = banner;
  if (day) out.day = day;
  const goalSec = doc.section('阶段目标', 2);
  if (goalSec) {
    const para = doc.root.children.find(n => n.type === 'paragraph' && n.position && n.position.start.line > goalSec.line && n.position.start.line <= goalSec.endLine);
    if (para) out.goal = doc.rawOf(para).trim();
  }
  const want = new RegExp(`^progress\\/(?:archive|projects)\\/${project}-${stage.replace('.', '\\.')}\\.md$`);
  for (const l of doc.links()) {
    const target = resolvePath(path, l.url);
    if (target && want.test(target)) {
      out.statusPage = target;
      break;
    }
  }
  return out;
}

/** `pathAt` names the page a line of a joined plan comes from, for the messages (the path otherwise). */
function parseStage(doc: MdDoc, path: string, project: ProjectId, stage: string, ctx: ParseCtx, pathAt?: (line?: number) => string, closed = false): StagePlan {
  const version = `${project}@${stage}`;
  const out: StagePlan = {
    project, stage, version, path, title: doc.title,
    milestones: [], tasks: [], cancelled: [], criteria: [], checkpoints: [], edges: [], diagnostics: [], queueChanges: [],
  };
  const d = (level: Diagnostic['level'], code: string, message: string, line?: number) =>
    out.diagnostics.push(diag(level, code, `${pathAt?.(line) ?? path}: ${message}`, ctx.src(path, line)));
  const own = (id: string) => {
    const w = parseWorkId(id);
    return w !== undefined && w.project === project && w.stage === stage;
  };
  // A frozen plan (plans/archive/, by its original path) and the plan of a closed stage (`closed`: a version
  // before the project's current one, parsePlans) are read with the old headers of lib/legacy.ts too.
  const legacy = closed || archivedStageFile().test(path);
  const names = (type: string) => tableSpec()?.names(type).join(' | ') ?? type;
  const scales = budgetScales(tableSpec()?.type('T02')?.columns[5]?.note ?? '');
  const units = tableSpec()?.enumeration('预算单位') ?? [];

  // ---- milestone tables (definitions) ----
  interface MsRow { id: string; outcome: Md; close: Md; line: number }
  const msRows = new Map<string, MsRow>();
  // T01: ID, 成果, 关闭条件.
  const msTables = typed(doc.tables(), 'T01', legacy);
  if (msTables.length === 0) d('error', 'plan-no-milestone-table', `no milestone table (| ${names('T01')} |)`);
  for (const { t, b } of msTables) {
    const c = { id: b.col(0), outcome: b.col(1), close: b.col(2) };
    for (const row of t.rows) {
      const id = stripTicks(cell(row, c.id));
      const w = parseWorkId(id);
      if (!w || w.isTask || !own(id)) {
        d('warning', 'plan-milestone-row', `milestone table row ${JSON.stringify(id)} is not a ${version} milestone`, row.line);
        continue;
      }
      if (row.cells.length !== t.headers.length) d('warning', 'table-cell-count', `${id}: ${row.cells.length} cells, header has ${t.headers.length}`, row.line);
      if (msRows.has(id)) d('error', 'plan-duplicate-milestone', `${id} defined twice`, row.line);
      msRows.set(id, { id, outcome: cell(row, c.outcome), close: cell(row, c.close), line: row.line });
    }
  }

  // ---- milestone sections and their task tables ----
  const rows: Row[] = [];
  const taskIds = new Set<string>();
  const sections = new Map<string, MdSection>();
  const taskTablesOf = new Map<string, TaskTables['tables']>();
  for (const x of taskTables(doc, id => { const w = parseWorkId(id); return !!w && !w.isTask && own(id); }, legacy)) {
    if (sections.has(x.milestone)) d('error', 'plan-duplicate-section', `two sections for ${x.milestone}`, x.section.line);
    sections.set(x.milestone, x.section);
    taskTablesOf.set(x.milestone, x.tables);
  }

  for (const [msId, sec] of sections) {
    const def = msRows.get(msId);
    if (!def) d('warning', 'plan-milestone-undefined', `section ${msId} has no row in the milestone table`, sec.line);
    const w = parseWorkId(msId)!;
    const body = sectionBody(doc, sec);
    const ms: Milestone = {
      id: msId, kind: 'milestone', title: sec.title.slice(msId.length).trim(), project, version,
      stream: w.stream, number: w.ms,
      outcome: def?.outcome ?? '', closeCondition: def?.close ?? '',
      ...(body.exit ? { exitCondition: body.exit } : {}),
      ...(body.closes ? { closesRequirements: body.closes } : {}),
      ...(body.intro ? { intro: body.intro, summary: body.intro.split('\n\n')[0] } : {}),
      tasks: [], work: 'PLANNED', result: 'NOT RUN', statusHistory: [],
      src: ctx.src(path, sec.line, sec.endLine, sec.anchor),
    };
    if (!body.exit) d('info', 'plan-no-exit-condition', `${msId}: no **退出条件：** line`, sec.line);
    out.milestones.push(ms);

    // T02: Task ID, 交付物, 验收依赖, 完成判据, 不含, 预算.
    const tables = taskTablesOf.get(msId)!;
    if (tables.length === 0) d('warning', 'plan-no-task-table', `${msId}: no task table`, sec.line);
    for (const { t, b } of tables) {
      const missing = b.legacy ? headerMismatch(t, b) : [];
      if (missing.length > 0) d('warning', 'table-header-drift', `${msId}: task table lacks ${missing.join(', ')}`, t.line);
      const ci = { id: b.col(0), del: b.col(1), dep: b.col(2), crit: b.col(3), exc: b.col(4), bud: b.col(5) };
      for (const row of t.rows) {
        const r = taskRow(row, ci, t, ms);
        if (r) {
          rows.push(r);
          ms.tasks.push(r.task.id);
          taskIds.add(r.task.id);
        }
      }
    }
    const stated = /(?:本节 )?(\d+) 个任务/.exec(plain(ms.closeCondition))?.[1];
    if (stated && Number(stated) !== ms.tasks.length) d('warning', 'plan-count-mismatch', `${msId}: 关闭条件 states ${stated} tasks, the section has ${ms.tasks.length}`, def?.line);
    const exitStated = ms.exitCondition ? /本节 (\d+) 个任务/.exec(plain(ms.exitCondition))?.[1] : undefined;
    if (exitStated && Number(exitStated) !== ms.tasks.length) d('warning', 'plan-count-mismatch', `${msId}: 退出条件 states ${exitStated} tasks, the section has ${ms.tasks.length}`, sec.line);
  }
  for (const id of msRows.keys()) {
    if (!sections.has(id)) {
      const def = msRows.get(id)!;
      d('warning', 'plan-milestone-no-section', `${id} has no ### section`, def.line);
      const w = parseWorkId(id)!;
      out.milestones.push({
        id, kind: 'milestone', title: plain(def.outcome).split('：')[0], project, version, stream: w.stream, number: w.ms,
        outcome: def.outcome, closeCondition: def.close, tasks: [], work: 'PLANNED', result: 'NOT RUN', statusHistory: [],
        src: ctx.src(path, def.line),
      });
    }
  }
  // Milestones in the order of the milestone tables (sections can be ordered differently).
  const msOrder = [...msRows.keys()];
  out.milestones.sort((a, b) => idx(msOrder, a.id) - idx(msOrder, b.id));

  function taskRow(row: MdRow, ci: Record<string, number>, t: MdTable, ms: Milestone): Row | undefined {
    const id = stripTicks(cell(row, ci.id));
    const w = parseWorkId(id);
    if (!w || !w.isTask) {
      if (id !== '') d('warning', 'plan-task-row', `${ms.id}: row ${JSON.stringify(id.slice(0, 40))} is not a task ID`, row.line);
      return undefined;
    }
    if (!own(id)) {
      d('error', 'plan-task-stage', `${id} does not belong to ${version}`, row.line);
      return undefined;
    }
    if (w.milestone !== ms.id) d('warning', 'plan-task-parent', `${id} is listed under ${ms.id}`, row.line);
    if (row.cells.length !== t.headers.length) d('warning', 'table-cell-count', `${id}: ${row.cells.length} cells, header has ${t.headers.length}`, row.line);
    if (taskIds.has(id)) d('error', 'plan-duplicate-task', `${id} defined twice`, row.line);
    const deliverable = cell(row, ci.del), deps = cell(row, ci.dep), criteria = cell(row, ci.crit);
    const excludes = cell(row, ci.exc), budget = cell(row, ci.bud);
    const split = splitCriteria(criteria);
    if (!split.contiguous) d('warning', 'plan-criteria-numbering', `${id}: criteria are not numbered D1…Dn at cell start, <br> or 。`, row.line);
    if (split.lead !== '') d('info', 'plan-criteria-lead', `${id}: text before D1 in 完成判据`, row.line);
    for (const p of split.parts) {
      out.criteria.push({
        id: `${id}#${p.key}`, kind: 'criterion', title: `${id} ${p.key}`, project, task: id, key: p.key, text: p.text,
        progress: [], src: ctx.src(path, row.line),
      });
    }
    const depsPlain = plain(deps);
    const note = /^[—-]\s*（(.*)）$/.exec(depsPlain);
    const refs = workRefs(deps);
    const depRefs = uniq(refs.filter(r => parseWorkId(r.id)?.project === project).map(r => r.id));
    if (refs.length === 0 && !NONE.test(depsPlain) && !note) d('warning', 'plan-deps-unparsed', `${id}: 验收依赖 ${JSON.stringify(depsPlain.slice(0, 60))} names no ID`, row.line);
    const b = parseBudget(budget);
    // The head of the first clause as T02 writes it after the migration, the scales and units from the spec (ADR-0079 decision 10).
    const head = budgetHead(plain(budget), scales, units);
    if (head && (head.rest === '' || head.rest?.startsWith('，'))) {
      const { rest: _rest, ...h } = head;
      b.head = h;
    }
    // The migration window (koine/0.3/A02/T00 inventory no 71): a cell the old reading reads no scale from
    // (`M，≤3 PR` is no `M；…`) takes its scale and limit from the head; the old reading stays first.
    if (!b.size && b.head) budgetFromHead(b, b.head);
    if (!b.size) d('warning', 'plan-budget-unparsed', `${id}: 预算 does not start with S/M/L；`, row.line);
    else if (b.prLimit === undefined && b.batchLimit === undefined) d('info', 'plan-budget-no-cap', `${id}: no PR cap in 预算`, row.line);
    const task: Task = {
      id, kind: 'task', title: id, project, version, milestone: ms.id, stream: w.stream,
      deliverable, deps: [], depsRaw: deps, ...(note ? { depsNote: note[1] } : {}),
      criteria: split.parts.map(p => `${id}#${p.key}`), excludes, budget: b,
      work: 'PLANNED', result: 'NOT RUN', statusHistory: [], records: [], batches: [], prs: [], adrs: [],
      findings: [], artifacts: [], ...(split.lead ? { criteriaLead: split.lead } : {}), src: ctx.src(path, row.line),
    };
    out.tasks.push(task);
    return { task, line: row.line, deliverable, criteria, excludes, deps, critParts: split.parts, depRefs };
  }

  // ---- cancelled tasks ----
  const cancelledIds = new Set<string>();
  const cancelSec = doc.section('取消的任务', 2);
  if (cancelSec) {
    // T05: 取消的 ID, 取消日期, 原范围, 继任.
    for (const { t, b } of typed(doc.tables(cancelSec), 'T05', legacy)) {
      for (const row of t.rows) {
        const id = stripTicks(colCell(b, row, 0) ?? '');
        const w = parseWorkId(id);
        if (!w || !w.isTask || !own(id)) {
          d('warning', 'plan-cancelled-row', `cancelled row ${JSON.stringify(id)} is not a ${version} task`, row.line);
          continue;
        }
        if (taskIds.has(id)) d('error', 'plan-cancelled-defined', `${id} is cancelled and defined`, row.line);
        cancelledIds.add(id);
        const scope = colCell(b, row, 2) ?? '';
        const day = /\d{4}-\d{2}-\d{2}/.exec(colCell(b, row, 1) ?? '')?.[0];
        out.cancelled.push({
          id, kind: 'task', title: plain(scope) || id, project, version, milestone: w.milestone, stream: w.stream,
          deliverable: scope, deps: [], depsRaw: '', criteria: [], excludes: '', budget: { raw: '' },
          work: 'CANCELLED', result: 'NOT RUN', statusHistory: [], records: [], batches: [], prs: [], adrs: [],
          findings: [], artifacts: [],
          cancelled: { ...(day ? { day } : {}), successor: colCell(b, row, 3) ?? '' },
          src: ctx.src(path, row.line),
        });
      }
    }
  }

  const byId = new Map(out.tasks.map(t => [t.id, t]));
  const msById = new Map(out.milestones.map(m => [m.id, m]));
  /** Tasks a reference stands for (a milestone means all of its tasks). */
  const closure = (ref: string): string[] => {
    if (byId.has(ref)) return [ref];
    const ms = msById.get(ref);
    return ms ? ms.tasks : [];
  };

  // ---- dependencies (own project; milestone references expanded) ----
  for (const r of rows) {
    const deps: string[] = [];
    for (const ref of r.depRefs) {
      const w = parseWorkId(ref)!;
      if (w.stage !== stage) {
        deps.push(ref);   // an earlier stage of the same project (allowed by the checker; resolved by the caller)
        continue;
      }
      if (cancelledIds.has(ref)) d('error', 'plan-dep-cancelled', `${r.task.id} depends on cancelled ${ref}`, r.line);
      const members = closure(ref);
      if (members.length === 0) d('error', 'plan-dep-undefined', `${r.task.id} depends on undefined ${ref}`, r.line);
      deps.push(...members.filter(m => m !== r.task.id));
    }
    r.task.deps = uniq(deps);
    for (const dep of r.task.deps) {
      out.edges.push({ from: r.task.id, to: dep, kind: 'depends', structured: true, src: ctx.src(path, r.line) });
    }
  }
  if (hasCycle(out.tasks)) d('error', 'plan-dep-cycle', 'the dependency graph has a cycle');

  // ---- progress queue ----
  // The positions, entries, order and the unqueued tasks are judged by sources/stages.ts on the same table
  // (queueTable), at the level of the checker it replaced (DD-169, koine/0.3/A01/T01 batch 1).
  const { section: queueSec, table: queue } = queueTable(doc, legacy);
  const queueOf = new Map<string, number>();
  const queueCheckpoint = new Map<string, { tag: string; line: number }>();
  if (!queueSec) d('error', 'plan-no-queue', 'no ## 推进队列 section');
  else {
    // T04: 位次, Task ID, 预留, 检查点, 线, 目标 (each variant has some of them).
    if (!queue) d('error', 'plan-no-queue', `no queue table (one of the T04 headers: ${(tableSpec()?.type('T04')?.headers.slice(1) ?? []).map(h => `| ${h.join(' | ')} |`).join(', ')})`, queueSec.line);
    else {
      const { t: qt, b: qb } = queue;
      // The plan changes that are no tasks: the `P<n>：` items of a list before the table (T04, ADR-0079 decision 7).
      for (const item of doc.listItems(queueSec)) {
        const p = /^P(\d+)：([\s\S]*)$/.exec(item.raw.trim());
        if (p && item.line < qt.line) out.queueChanges.push({ key: `P${p[1]}`, text: p[2].trim(), src: ctx.src(path, item.line) });
      }
      for (const row of qt.rows) {
        const place = stripTicks(colCell(qb, row, 0) ?? '');
        // P0, P1: plan changes, not tasks, written in the table before the migration (目标 their text).
        if (/^P\d+$/.test(place)) out.queueChanges.push({ key: place, text: (colCell(qb, row, 5) ?? '').trim(), src: ctx.src(path, row.line) });
        if (!/^\d+$/.test(place)) continue;
        const n = Number(place);
        const id = stripTicks(colCell(qb, row, 1) ?? '');
        const task = byId.get(id);
        if (!task) continue;
        queueOf.set(id, n);
        task.queue = n;
        const goal = colCell(qb, row, 5);
        if (goal !== undefined && !NONE.test(goal.trim())) {
          task.queueLabel = goal;
          task.title = plain(goal) || id;
        }
        // The 线 cell, a structural column (koine 0.1–0.3); it orders only and gives no active slot (ADR-0079 decision 14).
        const line = colCell(qb, row, 4);
        if (line !== undefined && stripTicks(line) !== '' && !NONE.test(stripTicks(line))) task.queueLine = stripTicks(line);
        // The 预留 cell (T04, ADR-0079 decision 9): 是 or —; the reserved rows are still the ones the SR line names (D5).
        const reserved = colCell(qb, row, 2)?.trim();
        if (reserved === '是') task.queueReserved = true;
        else if (reserved !== undefined && NONE.test(reserved)) task.queueReserved = false;
        const cp = colCell(qb, row, 3);
        if (cp !== undefined && !NONE.test(cp.trim())) queueCheckpoint.set(id, { tag: stripTicks(cp), line: row.line });
      }
    }
  }

  // ---- version checkpoints ----
  const cpSec = doc.section('版本检查点', 2);
  if (cpSec) {
    // T03: 版本（标签）, 标题, 任务, 队列位次, 检查点门之外的要求.
    const checkpoints = typed(doc.tables(cpSec), 'T03', legacy)[0];
    if (!checkpoints) d('warning', 'plan-no-checkpoint-table', `section 版本检查点 has no table (| ${names('T03')} |)`, cpSec.line);
    else {
      const { t: ct, b: cb } = checkpoints;
      const owner = new Map<string, string>();
      const found = ct.rows.filter(r => CHECKPOINT_TAG.test(stripTicks(colCell(cb, r, 0) ?? '')));
      const expect = [...found.slice(1).map((_, i) => `v${stage}.0-dev.${i + 1}`), `v${stage}.0`];
      const tags = found.map(r => stripTicks(colCell(cb, r, 0)!));
      if (found.length > 0 && tags.join() !== expect.join()) d('warning', 'plan-checkpoint-tags', `checkpoint tags are ${tags.join(', ')}, expected ${expect.join(', ')}`, ct.line);
      found.forEach((row, order) => {
        const tag = tags[order];
        const id = `${project}@${tag}`;
        const tasksCell = colCell(cb, row, 2) ?? '';
        const members: string[] = [];
        for (const r of workRefs(tasksCell)) {
          if (!own(r.id)) continue;
          if (cancelledIds.has(r.id)) d('error', 'plan-checkpoint-cancelled', `${tag} names cancelled ${r.id}`, row.line);
          const c = closure(r.id);
          if (c.length === 0 && !cancelledIds.has(r.id)) d('error', 'plan-checkpoint-undefined', `${tag} names undefined ${r.id}`, row.line);
          members.push(...c);
        }
        const tasks = uniq(members);
        for (const t of tasks) {
          if (owner.has(t)) d('error', 'plan-checkpoint-overlap', `${t} belongs to ${owner.get(t)} and ${tag}`, row.line);
          else owner.set(t, id);
        }
        const stated = /（(\d+) 项/.exec(tasksCell)?.[1];
        if (stated && Number(stated) !== tasks.length) d('warning', 'plan-count-mismatch', `${tag}: 任务 states ${stated} tasks, the cell names ${tasks.length}`, row.line);
        const posRaw = colCell(cb, row, 3) ?? '';
        const places = new Set(parsePositions(posRaw));
        const actual = new Set(tasks.map(t => queueOf.get(t)).filter((n): n is number => n !== undefined));
        if (places.size !== actual.size || [...places].some(p => !actual.has(p))) {
          d('warning', 'plan-checkpoint-positions', `${tag}: 队列位次 ${posRaw} do not match the queue positions of its tasks`, row.line);
        }
        const title = colCell(cb, row, 1) ?? '';
        const content = colCell(cb, row, 4);
        out.checkpoints.push({
          id, kind: 'checkpoint', title: plain(title) || tag, project, version, tag, order, tasks,
          ...(posRaw ? { queueRange: posRaw } : {}), ...(content ? { content } : {}),
          summary: title, src: ctx.src(path, row.line),
        });
      });
      for (const t of out.tasks) {
        const cp = owner.get(t.id);
        if (cp) t.checkpoint = cp;
        else if (found.length > 0) d('error', 'plan-checkpoint-missing', `${t.id} belongs to no checkpoint`, t.src?.line);
      }
      for (const t of out.tasks) {
        const order = (id?: string) => out.checkpoints.find(c => c.id === id)?.order ?? -1;
        for (const dep of t.deps) {
          if (order(owner.get(dep)) > order(t.checkpoint)) d('warning', 'plan-checkpoint-order', `${t.id} (${t.checkpoint}) depends on ${dep} of a later checkpoint`, t.src?.line);
        }
      }
    }
  }
  for (const [id, q] of queueCheckpoint) {
    const t = byId.get(id);
    if (t && t.checkpoint !== `${project}@${q.tag}`) d('warning', 'plan-queue-checkpoint', `${id}: queue says ${q.tag}, checkpoint table says ${t.checkpoint ?? 'none'}`, q.line);
  }

  // ---- relations written in task rows ----
  const push = (from: string, to: string, kind: EdgeKind, structured: boolean, line: number, label?: string) => {
    out.edges.push({ from, to, kind, structured, ...(label ? { label } : {}), src: ctx.src(path, line) });
  };
  for (const r of rows) {
    const id = r.task.id;
    // Own-project handoffs: IDs named in 不含 (guardrail 2 counts the cross-milestone ones).
    for (const ref of workRefs(r.excludes)) {
      const w = parseWorkId(ref.id)!;
      if (w.project !== project) continue;
      if (ref.id === id) continue;
      push(id, ref.id, 'handoff', true, r.line, labelAround(r.excludes, ref.start, ref.end, ref.id));
    }
    // Cross-project mentions, classified by column.
    const cols: [Md, 'criteria' | 'excludes' | 'deliverable' | 'deps'][] = [
      [r.deliverable, 'deliverable'], [r.deps, 'deps'], [r.criteria, 'criteria'], [r.excludes, 'excludes'],
    ];
    // IDs the row says it does not wait on ("不等 `X`" in any cell): no prerequisite of the row names them.
    const notWaiting = new Set<string>();
    for (const [raw] of cols) for (const ref of workRefs(raw)) if (negatedBefore(raw, ref.start)) notWaiting.add(ref.id);
    for (const [raw, col] of cols) {
      for (const ref of workRefs(raw)) {
        const w = parseWorkId(ref.id);
        if (!w || w.project === project) continue;
        const label = labelAround(raw, ref.start, ref.end, ref.id);
        if (col === 'criteria') {
          // A criterion waits on another project's work only where its clause says so explicitly
          // (mentionRole); conditional inputs, record-only and boundary mentions are references, and
          // so is "作为 X 的前提" ('reverse': X's own plan row states what it waits on).
          let role = mentionRole(raw, ref.start, ref.end);
          if ((role === 'declared' || role === 'marked') && [...notWaiting].some(n => ref.id === n || ref.id.startsWith(`${n}/`))) {
            if (role === 'declared') d('warning', 'plan-prereq-negated', `${id}: 完成判据 labels ${ref.id} a prerequisite, but the row says 不等 it`, r.line);
            role = 'negated';
          }
          if (role === 'declared' || role === 'marked') {
            const part = r.critParts.find(p => ref.start >= p.start && ref.start < p.end);
            const crit = /(?:`?\s*)D(\d+)(?![0-9])/.exec(raw.slice(ref.end, ref.end + 6));
            const to = crit && crit.index <= 2 ? `${ref.id}#D${crit[1]}` : ref.id;
            out.edges.push({
              from: part ? `${id}#${part.key}` : id, to: w.isTask ? to : ref.id, kind: 'criterion-prereq',
              structured: role === 'declared', ...(role === 'declared' ? { declared: true as const } : {}), label, src: ctx.src(path, r.line),
            });
          } else {
            push(id, ref.id, 'cross-ref', false, r.line, label);
          }
        } else if (col === 'excludes') {
          push(id, ref.id, 'handoff', false, r.line, label);
        } else if (col === 'deliverable') {
          const seg = raw.slice(Math.max(0, ref.start - 80), ref.end);
          const sentence = seg.slice(Math.max(seg.lastIndexOf('。'), seg.lastIndexOf('；')) + 1);
          push(id, ref.id, sentence.includes('承接') ? 'takes-over' : 'cross-ref', false, r.line, label);
        } else {
          // Only the projects of PROJECT_RULES.foreignDependencies may (a warning); every other one, a project founded
          // later too, writes its own dependencies only (OD-D355).
          if (activeProjects().includes(w.project)) d(ruleHas('foreignDependencies', project) ? 'warning' : 'error', 'plan-dep-foreign', `${id} names ${ref.id} in its dependency cell; cross-project prerequisites belong in the criteria`, r.line);
          push(id, ref.id, 'cross-ref', false, r.line, label);
        }
      }
    }
    // Locked tags of another project: "锁定为 `v0.1.0`", "锁定 kalyx 标签 `v0.3.0`".
    for (const raw of [r.deliverable, r.criteria]) {
      for (const m of raw.matchAll(/锁定[^。；`]{0,16}`(v\d+\.\d+\.\d+(?:-dev\.\d+)?)`/g)) {
        const before = raw.slice(0, m.index! + m[0].length);
        const names = [...before.matchAll(/(?<![0-9A-Za-z_/])(krepi|kalyx|kosmo|kyto|koine)(?![0-9A-Za-z_/])/g)].map(x => x[1]);
        const other = names.reverse().find(n => n !== project);
        if (!other) continue;
        const label = labelAround(raw, m.index!, m.index! + m[0].length, m[1]);
        push(id, `${other}@${m[1]}`, 'locks', false, r.line, label);
      }
    }
  }
  // Cross-project mentions in milestone 成果 cells (e.g. kyto H00 "承接 `krepi/0.1/F00/T04` 的工具部分").
  for (const ms of out.milestones) {
    const def = msRows.get(ms.id);
    if (!def) continue;
    for (const ref of workRefs(def.outcome)) {
      const w = parseWorkId(ref.id);
      if (!w || w.project === project) continue;
      const seg = def.outcome.slice(Math.max(0, ref.start - 80), ref.end);
      const sentence = seg.slice(Math.max(seg.lastIndexOf('。'), seg.lastIndexOf('；')) + 1);
      push(ms.id, ref.id, sentence.includes('承接') ? 'takes-over' : 'cross-ref', false, def.line, labelAround(def.outcome, ref.start, ref.end, ref.id));
    }
  }

  // ---- reserved rows: the tasks the `**SR：` line names (共用判据 SR; whether they are runnable is the join's) ----
  const sr = /^\*\*SR：.*$/m.exec(doc.text);
  const named = new Set(sr ? scanRefs(sr[0], { bareNumbers: false }).filter(r => r.kind === 'work').map(r => r.id) : []);
  // Where the line names none (the migrated writing), the queue's 预留 column (no 71).
  for (const id of named.size === 0 ? queueReserved(doc, legacy) : []) named.add(id);
  for (const t of out.tasks) if (named.has(t.id)) t.reserved = { runnable: false };

  // ---- structured prerequisite tables ----
  // T06 (等待的判据, 前提, 关系, 未满足时, or the variant without 关系) and T07.
  for (const { t, b } of typed(doc.tables(), 'T06', legacy)) {
    out.edges.push(...(b.col(2) === -1 ? criterionPrereqTable(t, project, path, ctx, out.diagnostics) : prerequisiteTable(t, b, project, path, ctx, out.diagnostics)));
  }
  for (const { t } of typed(doc.tables(), 'T07', legacy)) out.edges.push(...consumerTable(t, project, version, path, ctx, out.diagnostics));

  out.edges = dedupeEdges(out.edges);
  return out;
}

/** Intro paragraph(s), **退出条件：** and **关闭的需求：** of a milestone section (before its table). */
export function sectionBody(doc: MdDoc, sec: MdSection): { intro?: Md; exit?: Md; closes?: Md } {
  const intro: string[] = [];
  let exit: string | undefined, closes: string | undefined;
  // The intro ends at the section's first table of the top level (the parse layer's blocks).
  const table = doc.blocks().find(b => b.type === 'table' && b.line >= sec.bodyLine && b.line <= sec.endLine);
  const stop = table ? table.line : sec.endLine + 1;
  for (let n = sec.bodyLine; n < stop; n++) {
    const line = doc.textOfLine(n);
    const e = /^\*\*退出条件[：:]\*\*\s*(.*)$/.exec(line);
    const c = /^\*\*关闭的需求[：:]\*\*\s*(.*)$/.exec(line);
    if (e) exit = e[1].trim();
    else if (c) closes = c[1].trim();
    else if (exit === undefined && closes === undefined) intro.push(line);
  }
  const text = intro.join('\n').trim();
  return { ...(text ? { intro: text } : {}), ...(exit ? { exit } : {}), ...(closes ? { closes } : {}) };
}

/**
 * The kyto-style criterion prerequisite table `| 等待的判据 | 前提 | 未满足时 |`: cell 0 names the
 * waiting criterion ("（`kyto/0.1/E00/T00` D5）"), 前提 lists clauses separated by "；", each naming
 * one or more IDs and the criterion they refer to ("`X` 的 ADR（其 D4）", "`X`、`Y` 的 D4"). "同上"
 * repeats the row above.
 */
export function criterionPrereqTable(t: MdTable, project: ProjectId, path: string, ctx: ParseCtx, diags: Diagnostic[]): Edge[] {
  const out: Edge[] = [];
  let prev: { to: string; label: string }[] = [];
  let prevUnmet = '';
  const [waitCol, preCol, unmetCol] = [0, 1, 3].map(i => tableSpec()?.index('T06', i, t.headers) ?? -1);
  for (const row of t.rows) {
    const waitRaw = cell(row, waitCol);
    const preRaw = cell(row, preCol);
    // 未满足时 as written (T06; ADR-0079 decision 8), "同上" the row above's, as for 前提: a note, no fact read from it.
    const written = unmetCol === -1 ? '' : cell(row, unmetCol).trim();
    const unmet = plain(written) === '同上' ? prevUnmet : NONE.test(written) ? '' : written;
    prevUnmet = unmet;
    const waiting = criterionRefs(waitRaw)[0];
    if (!waiting) {
      diags.push(diag('warning', 'plan-prereq-row', `${path}: 等待的判据 names no criterion`, ctx.src(path, row.line)));
      continue;
    }
    let targets: { to: string; label: string }[];
    if (plain(preRaw) === '同上') targets = prev;
    else {
      targets = [];
      for (const clause of splitTop(preRaw, '；')) {
        const label = plain(clause);
        for (const to of criterionRefs(clause, true)) targets.push({ to, label });
      }
      prev = targets;
    }
    if (targets.length === 0) diags.push(diag('warning', 'plan-prereq-row', `${path}: 前提 of ${waiting} names no ID`, ctx.src(path, row.line)));
    for (const tg of targets) {
      const cross = parseWorkId(tg.to.split('#')[0])?.project !== project;
      out.push({
        from: waiting, to: tg.to, kind: 'criterion-prereq', structured: true,
        label: tg.label + (cross && !tg.label.includes('跨项目') ? '（跨项目）' : ''),
        src: ctx.src(path, row.line), ...(unmet ? { unmet } : {}),
      });
    }
  }
  return out;
}

/**
 * A reference of a reference list (引用列表 of docs/governance/metadata.md: a task, milestone or criterion,
 * a tag `<repository key>@<tag>`, or an entry reference `krepi「名称」`, names written together sharing the
 * project) as the entities it stands for: the work ID, the criterion `<task>#Dn`, the checkpoint
 * `<project>@<tag>`, the target-scope items `scope:<project>:<name>`; [] when it is none of them.
 */
function listRef(item: string): { ids: EntityId[]; project?: string } {
  const x = stripTicks(item.trim());
  const crit = /^(.+)#(D\d+)$/.exec(x);
  const w = parseWorkId(crit ? crit[1] : x);
  if (w && w.id === (crit ? crit[1] : x) && (!crit || w.isTask)) return { ids: [x], project: w.project };
  const tag = /^([a-z][a-z0-9-]*)@(v\d+\.\d+\.\d+(?:-dev\.\d+)?)$/.exec(x);
  if (tag) return { ids: [x], project: tag[1] };
  const entries = scopeRefs(x);
  const projects = tableSpec()?.projectKeys.map(k => k.key) ?? [];
  if (entries.length > 0 && entries[0].start === 0 && entries[0].end === x.length && entries[0].project && projects.includes(entries[0].project)) {
    return { ids: entries.map(e => `scope:${e.project}:${e.name}`), project: entries[0].project };
  }
  return { ids: [] };
}

/**
 * The prerequisite table of the header T06 has after the migration, `| 等待的判据 | 前提 | 关系 | 未满足时 |`
 * (ADR-0079 decision 8): 等待的判据 and 前提 are reference lists separated by "、" (listRef), 关系 is 前提
 * or 锁定 (value type 前提关系), 未满足时 is text. Each criterion of 等待的判据 gets an edge to each
 * reference of 前提: `criterion-prereq` for 前提, `locks` for 锁定, labelled with the reference as written
 * (and 跨项目 for another project's), the row's 未满足时 as `unmet` (no fact is read from it). "同上" is not
 * written in this header and not read: a cell that names nothing is reported. The variant without 关系
 * (kyto 0.1 before its migration) is criterionPrereqTable's.
 */
function prerequisiteTable(t: MdTable, b: BoundTable, project: ProjectId, path: string, ctx: ParseCtx, diags: Diagnostic[]): Edge[] {
  const out: Edge[] = [];
  const relations: Record<string, EdgeKind> = { 前提: 'criterion-prereq', 锁定: 'locks' };
  for (const row of t.rows) {
    const warn = (message: string) => diags.push(diag('warning', 'plan-prereq-row', `${path}: ${message}`, ctx.src(path, row.line)));
    const items = (i: number) => splitOutside(colCell(b, row, i) ?? '', '、').filter(x => x !== '');
    const waiting: EntityId[] = [];
    for (const item of items(0)) {
      const x = stripTicks(item);
      if (/#D\d+$/.test(x) && listRef(x).ids.length === 1) waiting.push(x);
      else warn(`等待的判据 ${JSON.stringify(x)} is not a criterion reference`);
    }
    const relation = plain(colCell(b, row, 2) ?? '').trim();
    const kind = relations[relation];
    if (!kind) {
      warn(`关系 ${JSON.stringify(relation)} is not 前提 or 锁定`);
      continue;
    }
    const written = (colCell(b, row, 3) ?? '').trim();
    const unmet = NONE.test(written) ? '' : written;
    const targets: { to: EntityId; label: string }[] = [];
    for (const item of items(1)) {
      const r = listRef(item);
      if (r.ids.length === 0) {
        warn(`前提 ${JSON.stringify(plain(item))} is not a reference`);
        continue;
      }
      const label = plain(item).trim() + (kind === 'criterion-prereq' && r.project !== project ? '（跨项目）' : '');
      for (const to of r.ids) targets.push({ to, label });
    }
    if (items(1).length === 0) warn(`前提 of ${waiting.join('、') || 'the row'} names no reference`);
    for (const from of waiting) {
      for (const tg of targets) out.push({ from, to: tg.to, kind, structured: true, label: tg.label, src: ctx.src(path, row.line), ...(unmet ? { unmet } : {}) });
    }
  }
  return out;
}

/**
 * Criterion ids named in `raw`: each work ID followed by "Dn" (directly or via "（其 Dn）"), or, with
 * `shared`, all IDs of a clause taking the first "Dn" after the first ID ("`X`、`Y` 的 D4").
 */
function criterionRefs(raw: string, shared = false): string[] {
  const refs = workRefs(raw).filter(r => parseWorkId(r.id)?.isTask);
  if (refs.length === 0) return [];
  if (shared) {
    const d = /D(\d+)/.exec(raw.slice(refs[0].end));
    return uniq(refs.map(r => (d ? `${r.id}#D${d[1]}` : r.id)));
  }
  return uniq(refs.map(r => {
    const d = /^`?\s*(?:的 ADR（其 )?D(\d+)/.exec(raw.slice(r.end));
    return d ? `${r.id}#D${d[1]}` : r.id;
  }));
}

/**
 * The kosmo-style consumer table `| 消费方 | 要 kosmo 的什么 | 最迟时点 | 0.1 的落点 |`: what the plan's
 * project owes each consumer (a task of another project, or "krepi 0.1 阶段门" / "krepi 0.2 前复核的
 * ADR" for a version) and by when. The table states deliveries, not the consumers' prerequisites
 * (rows say "只复述", "不作 kyto 的判据", "非判据意见"): each own-project task or criterion of the 落点
 * cell (else the version) gets a `cross-ref` with `supplies` to each consumer.
 */
export function consumerTable(t: MdTable, project: ProjectId, version: EntityId, path: string, ctx: ParseCtx, diags: Diagnostic[]): Edge[] {
  const out: Edge[] = [];
  // T07: 消费方, 要 kosmo 的什么, 最迟时点, 0.1 的落点.
  const [consumerCol, what, when, landing] = [0, 1, 2, 3].map(i => tableSpec()?.index('T07', i, t.headers) ?? -1);
  for (const row of t.rows) {
    const cRaw = cell(row, consumerCol);
    const lRaw = cell(row, landing);
    const consumers = uniq(workRefs(cRaw).filter(r => parseWorkId(r.id)?.project !== project).map(r => r.id));
    const versionMatch = projectPattern('consumer-version', n => new RegExp(`(${alternation(n.founded)}) (\\d+\\.\\d+)`)).exec(plain(cRaw));
    const fromVersion = consumers.length === 0 && versionMatch ? `${versionMatch[1]}@${versionMatch[2]}` : undefined;
    if (consumers.length === 0 && !fromVersion) {
      diags.push(diag('warning', 'plan-consumer-row', `${path}: 消费方 ${JSON.stringify(plain(cRaw).slice(0, 40))} names no task or version`, ctx.src(path, row.line)));
      continue;
    }
    const targets = uniq(workRefs(lRaw).filter(r => parseWorkId(r.id)?.project === project).map(r => {
      const d = /^`?\s*D(\d+)/.exec(lRaw.slice(r.end));
      return d ? `${r.id}#D${d[1]}` : r.id;
    }));
    const label = oneLine([plain(cell(row, what)), when >= 0 ? `最迟：${plain(cell(row, when))}` : ''].filter(Boolean).join('；'));
    const suppliers = targets.length > 0 ? targets : [version];
    for (const to of fromVersion ? [fromVersion] : consumers) {
      for (const from of suppliers) {
        out.push({
          from, to, kind: 'cross-ref', structured: true, supplies: true,
          label: label.length > 160 ? `${label.slice(0, 159)}…` : label, src: ctx.src(path, row.line),
        });
      }
    }
  }
  return out;
}

/**
 * One edge per (from, to, kind), a structured one winning over prose; target-scope edges are kept
 * apart (a target-scope version summary and a task-level one may join the same two versions).
 */
export function dedupeEdges(edges: Edge[]): Edge[] {
  const seen = new Map<string, Edge>();
  for (const e of edges) {
    const k = `${e.from}\u0000${e.to}\u0000${e.kind}\u0000${e.targetScope ? 'scope' : ''}`;
    const prev = seen.get(k);
    if (!prev) seen.set(k, e);
    else if (e.structured && !prev.structured) seen.set(k, e);
  }
  return [...seen.values()];
}

function idx(list: string[], x: string): number {
  const i = list.indexOf(x);
  return i === -1 ? list.length : i;
}

function hasCycle(tasks: Task[]): boolean {
  const deps = new Map(tasks.map(t => [t.id, t.deps]));
  const state = new Map<string, 1 | 2>();
  const visit = (id: string): boolean => {
    const s = state.get(id);
    if (s === 1) return true;
    if (s === 2) return false;
    state.set(id, 1);
    for (const d of deps.get(id) ?? []) if (visit(d)) return true;
    state.set(id, 2);
    return false;
  };
  return tasks.some(t => visit(t.id));
}
