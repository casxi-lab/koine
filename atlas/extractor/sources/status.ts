// Status pages (progress/projects/<p>-<x.y>.md), the progress overview (progress/README.md) and
// the registers the status pages hold.
//
// From a status page: milestone and task status rows (T08, T09), version checkpoint receipts (T11),
// the 活动位数 (T54), the 下一步 list, owner decisions (T12, the `### 已决定` sub-table T13, and
// decided items that survive only in the section's intro prose), findings (T14, with its `### 已处置`
// sub-table), the kyto sample register (T15) and the page's 更新时间. From progress/README.md: the
// project overview rows (T16), the frozen/archived/repo-only paragraphs and the R-stage table (T17).
// The tables are those whose headers the table spec gives (extractor/lib/spec.ts); a page that is
// not current (archived, a closed stage's, or a version in history) is read with the old headers of
// extractor/lib/legacy.ts too (the early findings registers, the CAS and System status tables). The
// values of 工作状态, 验证结果, 发现状态, 样件状态 and 项目状态 and the finding prefixes are the spec's
// (extractor/lib/vocab.ts).
//
// All parsers are pure (text + a SourceRef for the file at its commit in, model objects out; the
// spec is the run's), so they work on any commit's version of a page. Columns are chosen by their
// position in the type's column list; a free-text verification cell (`PASS，仅模拟：…`) contributes
// its leading vocabulary token. Drift is reported as Diagnostics, never thrown. Survey:
// casxi-atlas-survey/status.md and git.md §3.
//
// What only the wording gives (下一步, a decision named in prose, the state, source and tasks of a finding without the
// columns, the paragraphs of the overview before T16 had 状态 and 继任) is the old reading's (extractor/old-reading/),
// called with the permit the page has; the decisions and findings of a switched project come from the ledger's events
// (ledger-registers.ts).

import { posix } from 'node:path';
import { parseWorkId, scanRefs } from '../../shared/ids.ts';
import type {
  Budget, Day, Diagnostic, Entity, EntityId, Finding, FindingState, Md, OwnerDecision, Project, ProjectId, Result, Sample,
  SourceRef, Work,
} from '../../shared/model.ts';
import { originalPath } from '../lib/archive.ts';
import { diag, emptyPart, sourceRef, type ExtractCtx, type Part } from '../lib/context.ts';
import {
  closedStages, ledgerSrc, ledgerViewOf, pointerOf, readBeside, renderedPage, stageReads, STATE_FROM_LEDGER, statusPagePath, type LedgerStage,
} from '../lib/ledger-view.ts';
import { parsePage, readLeaf, type Facts, type Leaf } from '../lib/memory.ts';
import { alternation, projectNames, projectPattern } from '../lib/projects.ts';
import { bindTable, historyRun, tableSpec, type BoundTable } from '../lib/spec.ts';
import { vocab } from '../lib/vocab.ts';
import {
  findingEventsOf, inheritSameAs, introSources, OldReading, ownerTaskSplit, parseNext, parseOwnerDecisions, projectSentences, proseSource, proseState, sameAsOf,
  transferredToOf, type Permit, type SourceHint,
} from '../old-reading/index.ts';
import type { MdDoc, MdRow, MdSection, MdTable } from '../../parse/md.ts';
import { fromExport, ledgerRegisters } from './ledger-registers.ts';
import { findingTablesOf } from './stage-read.ts';

/** Bump when the parse result changes shape or meaning (cache keys, consumers). */
export const STATUS_PARSER_VERSION = 1;

// ---------------------------------------------------------------------------------------------
// Result types (local extensions of the model are listed in the module report)

export interface FindingEvent {
  finding: EntityId;
  /** krepi notes: `KD-121 新登记`, `KD-26 已删去`, `KD-108 改写`; kosmo: `建议归本任务的发现：UD-02`. */
  event: 'registered' | 'deleted' | 'rewritten' | 'suggested';
}

/** One milestone or task status row. */
export interface StatusInfo {
  id: EntityId;
  kind: 'milestone' | 'task';
  work: Work;
  result: Result;
  /** 说明 (or the historical 当前范围与缺口 / 证据与边界 / 判据与证据 cell), raw Markdown. */
  note?: Md;
  /** `Linear 显示名` of early system.md versions. */
  name?: string;
  /** The work cell as written, when it held more than the vocabulary token. */
  workText?: Md;
  /** The verification cell as written, when it held more than the vocabulary token. */
  resultText?: Md;
  findingEvents?: FindingEvent[];
  /** Path of the status page the row is on. */
  page: string;
  src: SourceRef;
}

/** A 版本检查点 row of a status page (the plan holds membership and gates). */
export interface CheckpointStatus {
  id: EntityId;                  // "krepi@v0.1.0-dev.1"
  project: ProjectId;
  version?: EntityId;            // "krepi@0.1"
  tag: string;                   // "v0.1.0-dev.1"
  order: number;                 // row order on the page, from 0
  tagged: boolean;
  /** 标签 cell as written ("未打", or "`v0.1.0` → `f9ca441`（标签对象 `f86d501`）；…"). */
  tagCell: Md;
  /** 收据 cell as written; undefined for "—". */
  receipt?: Md;
  sha?: string;                  // commit the tag points to, as written (short)
  /** Receipt records (casxi-build paths), in cell order; the first is current. */
  records: EntityId[];
  /** Day of the first receipt record (from its file name). */
  day?: Day;
  src: SourceRef;
}

/** One `下一步` item: `N. \`ID\`（tags）：body`. */
export interface NextItem {
  task: EntityId;
  ordinal: number;
  /** The item without its list marker. */
  raw: Md;
  tags: string[];
  tagsRaw: Md;
  body: Md;
  /**
   * In an active slot, from the tags: `活动`, `在活动位`, `进入活动位` → true; `不在活动位`, `不占活动位`,
   * `离开活动位`, `未满足`, `…后进入活动位`, `…后可执行`, `BLOCKED` → false; otherwise undefined.
   */
  active?: boolean;
  /** The tag `已开工` → true, `未开工` → false (the values of the 注 of T10; 0.2's DD-169). */
  started?: boolean;
  queue?: number;                // `第 N 位`
  budget?: Budget;
  /** PRs used so far (`用 N`), when written. */
  used?: number;
  src: SourceRef;
}

export interface FindingX extends Finding {
  /** `同 KD-34` in 建议归属. */
  sameAs?: EntityId[];
  /** `已在 [...] 登记为 KD-72`. */
  transferredTo?: EntityId;
  /** PR named as the source (`PR #314 评审`, or the 来源 column). */
  sourcePr?: EntityId;
  /** 来源 cell as written (6-column format). */
  sourceText?: Md;
  /** Row is in the `### 已处置` sub-table. */
  resolvedTable?: boolean;
}

export interface OwnerDecisionX extends OwnerDecision {
  /**
   * Where the state comes from: an open row, a `### 已决定` row, the section intro prose, or a data file or front matter
   * of a decision no register holds (sources/stated-decisions.ts); 'history' is the join's, of a row a past commit had.
   */
  stateSource: 'table' | 'decided-table' | 'prose' | 'history' | 'stated';
  decidedDay?: Day;
  /** The prose clause or the 结论 cell that records the decision. */
  decidedText?: Md;
  /**
   * ADRs of `decidedBy` that the page names for this OD only in a list of several ADRs for several
   * ODs without "分别", so the page does not say which decided which. The join keeps such an ADR
   * only when other evidence names the pair, and removes this field (not in the bundle).
   */
  listedAdrs?: EntityId[];
  /** The records whose front matter `resolves` it, of one no register holds; the join removes this field (not in the bundle). */
  resolvedBy?: EntityId[];
}

/** Merge a prose mention of a decided OD into an earlier one: deciders add up; an ADR stays
 *  "listed" (ambiguous) only when no mention names it unambiguously. */
export function mergeProseDecision(prev: OwnerDecisionX, od: OwnerDecisionX): void {
  const clear = (o: OwnerDecisionX) => (o.decidedBy ?? []).filter(id => !(o.listedAdrs ?? []).includes(id));
  const sure = new Set([...clear(prev), ...clear(od)]);
  prev.decidedBy = uniq([...(prev.decidedBy ?? []), ...(od.decidedBy ?? [])]);
  const listed = uniq([...(prev.listedAdrs ?? []), ...(od.listedAdrs ?? [])]).filter(id => !sure.has(id));
  if (listed.length > 0) prev.listedAdrs = listed;
  else delete prev.listedAdrs;
}

/**
 * A decision `e` that `entities` hold already, from another page of the project (the same decided OD can be named on
 * two: kalyx 0.1 and 0.2): a row takes the place of what prose says, and prose adds its deciders to what is there.
 * False when `e` or what holds its number is no decision.
 */
export function mergeDecision(entities: Entity[], e: Entity): boolean {
  const at = entities.findIndex(x => x.id === e.id);
  if (at === -1 || entities[at].kind !== 'owner-decision' || e.kind !== 'owner-decision') return false;
  const [prev, od] = [entities[at] as OwnerDecisionX, e as OwnerDecisionX];
  if (prev.stateSource === 'prose' && od.stateSource !== 'prose') entities[at] = od;
  else if (od.stateSource === 'prose') mergeProseDecision(prev, od);
  return true;
}

export interface StatusPageInfo {
  path: string;
  project: ProjectId;
  stage?: string;
  version?: EntityId;
  title?: string;
  updated?: Day;
  updatedLine?: number;
  /** Page lives under progress/archive/. */
  archived: boolean;
  sections: { title: string; anchor: string; line: number }[];
  /** Whether the first findings table has the 承接任务 column (absent: no findings table). */
  assigneeColumn?: boolean;
  /**
   * The number of active slots N (TS-17, ADR-0079 decision 2): the one row of the table in the
   * `## 活动位数` section (T54), a positive integer; absent without the section (the join takes the
   * initial value) or when the section has no such row (sources/stage-pages.ts reports it on a current page,
   * error `slot-count-unparsed`).
   */
  slots?: number;
  /** The other two cells of that row (T54): the decision that set N (none for "—") and the day it took effect, when written so; a switched stage's from T60, with its seq. */
  slotsSet?: { decision?: EntityId; day?: Day; seq?: number };
}

export interface StatusPage {
  page: StatusPageInfo;
  status: Map<EntityId, StatusInfo>;
  checkpoints: CheckpointStatus[];
  next: NextItem[];
  ownerDecisions: OwnerDecisionX[];
  findings: FindingX[];
  samples: Sample[];
  /** A rendered page's rows of its decisions and findings (registerRows). */
  rows?: ReadonlyMap<string, SourceRef>;
  updated?: Day;
  diagnostics: Diagnostic[];
}

export interface ProjectOverview {
  project: ProjectId;
  displayName: string;
  /** 工作状态 column of the 已启动项目 table (absent for paragraph-only projects). */
  work?: Work;
  state: Project['state'];
  /** 当前权威记录 cell, raw. */
  record?: Md;
  /**
   * The first link of the record cell, when it is a stage status page path
   * (progress/projects/<project>-<x.y>.md); the cell's other links are not read for it.
   */
  statusPage?: EntityId;
  /** Resolved link targets (casxi-build paths, ADR ids). */
  links: EntityId[];
  frozen?: { day: Day; adr?: EntityId; successor?: ProjectId };
  src: SourceRef;
}

export interface StageStatus {
  key: string;                   // "R03"
  /** `M03` on the earliest README versions (R00–R06 were M00–M06). */
  legacyKey?: string;
  name: string;
  work: Work;
  result: Result;
  resultText?: Md;
  /** 范围与证据入口 (or the earlier 实际记录) cell, raw. */
  evidence: Md;
  links: EntityId[];
  src: SourceRef;
}

export interface ProgressReadme {
  projects: ProjectOverview[];
  stages: StageStatus[];
  /** README has no 更新时间 line today; read when present. */
  updated?: Day;
  diagnostics: Diagnostic[];
}

export interface StatusPart extends Part {
  /** Live status pages (progress/projects/): milestone and task id → status. */
  status: Record<EntityId, StatusInfo>;
  /** Archived pages (progress/archive/): status rows of system/…, cas/…, kyma/… ids. */
  archived: Record<EntityId, StatusInfo>;
  /** Task id → 下一步 item text, for every item. */
  next: Record<EntityId, Md>;
  nextItems: NextItem[];
  /** Tasks whose 下一步 item says they are in an active slot. */
  active: EntityId[];
  checkpoints: Record<EntityId, CheckpointStatus>;
  pages: StatusPageInfo[];
  projects: ProjectOverview[];
  stages: StageStatus[];
}

// ---------------------------------------------------------------------------------------------
// Vocabulary and identifiers

const FINDING_ID = /^[A-Z]{2}-\d{2,4}$/;
export const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Leading vocabulary token of a cell (plain text, backticks dropped). */
function leadingToken<T extends string>(plain: string, re: RegExp): { value: T; exact: boolean } | undefined {
  const s = plain.replace(/`/g, '').trim();
  const m = re.exec(s);
  if (!m) return undefined;
  return { value: m[1] as T, exact: s === m[1] };
}

export const uniq = <T>(xs: T[]): T[] => [...new Set(xs)];

export function truncate(s: string, n: number): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length <= n ? one : `${one.slice(0, n - 1)}…`;
}

/** Shorthand task number chained after a full task id: `、`T01``、`T03``. */
const CHAINED_TASK = /^`?(?:、|，|和|与| 与 |、 )`(T\d{2})`(?![0-9A-Za-z_–])/;

/** One mention of work ids in a text: a full id (or a range) and the shorthand numbers chained after it. */
export interface WorkMention { ids: string[]; start: number; end: number }

export function workMentions(text: string): WorkMention[] {
  const out: WorkMention[] = [];
  for (const r of scanRefs(text).filter(x => x.kind === 'work')) {
    const prev = out.at(-1);
    if (prev && prev.start === r.start && r.range) { prev.ids.push(r.id); continue; }   // members of one range
    const m: WorkMention = { ids: [r.id], start: r.start, end: r.end };
    const w = r.range ? undefined : parseWorkId(r.id);
    if (w?.isTask) {
      for (;;) {
        const c = CHAINED_TASK.exec(text.slice(m.end));
        if (!c) break;
        m.ids.push(`${w.milestone}/${c[1]}`);
        m.end += c[0].length;
      }
    }
    out.push(m);
  }
  return out;
}

/** Work ids named in `text` (ranges expanded), plus `、`-chained shorthand (`` `kyto/0.1/E00/T00`、`T01` ``). */
export function workIds(text: string): string[] {
  return uniq(workMentions(text).flatMap(m => m.ids));
}

// ---------------------------------------------------------------------------------------------
// Links and paths

/** Repository path a relative link in `fromPath` points to (anchor and query dropped), or undefined. */
export function resolveLink(fromPath: string, url: string): { path: string; anchor?: string } | undefined {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) return undefined;
  const hash = url.indexOf('#');
  const anchor = hash === -1 ? undefined : url.slice(hash + 1);
  let rel = hash === -1 ? url : url.slice(0, hash);
  const q = rel.indexOf('?');
  if (q !== -1) rel = rel.slice(0, q);
  if (rel === '') return { path: fromPath, ...(anchor ? { anchor } : {}) };
  try {
    rel = decodeURI(rel);
  } catch {
    // keep as written
  }
  const joined = posix.normalize(posix.join(posix.dirname(fromPath), rel));
  if (joined.startsWith('..') || posix.isAbsolute(joined)) return undefined;
  return { path: joined, ...(anchor ? { anchor } : {}) };
}

/** Entity id of a casxi-build path: `ADR-NNNN` for decision files, else the original path (lib/archive.ts). */
export function targetId(path: string): EntityId {
  const m = /^docs\/decisions\/(\d{4})-[^/]*\.md$/.exec(path);
  return m ? `ADR-${m[1]}` : originalPath(path);
}

const dayOfRecord = (path: string): Day | undefined => /\/(\d{4}-\d{2}-\d{2})-[^/]*$/.exec(path)?.[1];

/**
 * Project and stage of a status page path (progress/projects or progress/archive), by its original path;
 * `milestone` for a milestone page of a stage status page split by milestone
 * (progress/projects/<p>-<x.y>-<milestone>.md, ADR-0066), which holds task rows only. The project is one of the key
 * table (lib/projects.ts): a paged one under progress/projects/, any under progress/archive/.
 */
export function pageMeta(path: string): { project: ProjectId; stage?: string; milestone?: string; archived: boolean } | undefined {
  const m = /^progress\/(projects|archive)\/([a-z]+)(?:-(\d+\.\d+)(?:-([a-z]\d{2}))?|-[a-z]+)?\.md$/.exec(originalPath(path));
  if (!m || !(m[1] === 'archive' ? projectNames().all : projectNames().paged).includes(m[2])) return undefined;
  if (m[4] && m[1] !== 'projects') return undefined;
  return {
    project: m[2] as ProjectId, ...(m[3] ? { stage: m[3] } : {}), ...(m[4] ? { milestone: m[4].toUpperCase() } : {}),
    archived: m[1] === 'archive',
  };
}

/** End (exclusive) of the full-width parenthetical opening at `open`, or -1. */
export function closingParen(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '（') depth++;
    else if (text[i] === '）') {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

// ---------------------------------------------------------------------------------------------
// Status page

export interface StatusPageOptions {
  project?: ProjectId;
  stage?: string;
  /** Parse the registers (checkpoints, 下一步, owner decisions, findings, samples). Default true. */
  registers?: boolean;
  /**
   * The page is not current (archived, a closed stage's, or a version in history): its tables are
   * read with the old headers of extractor/lib/legacy.ts too. Default false.
   */
  legacy?: boolean;
  /**
   * The page is a switched project's pointer page (koine/0.3/A05/T02 D3; metadata.md#指向页): only the
   * exception sections that stay on it are read (版本检查点, 样件登记); the seven sections are the
   * export's, read from the rendered page, never from the pointer page. Default false.
   */
  pointer?: boolean;
  /**
   * The page is the export's rendered page of a switched stage (koine/0.3/A05/T02 D3): only its milestone and task rows
   * are read. Its decisions and findings are read from the events it was rendered from (sources/ledger-registers.ts;
   * koine/0.3/A02/T01 D3), its 活动位数 is T60's, and the exception sections stay on the pointer page.
   */
  rendered?: boolean;
  /**
   * The path the page's relative links resolve from; default its source's. A rendered page's is its status page's
   * (lib/ledger-view.ts pageForm: the links as the page writes them; inventory no 75).
   */
  base?: string;
  /**
   * What the old reading may read (old-reading/permit.ts); by default as before the switch: a text read on its own, the
   * importer's page and the shadow comparison's.
   */
  old?: OldReading;
  /** The stage the project switched at, when it did (LedgerStage.since): its earlier stages were closed before the switch. */
  since?: string;
  /**
   * The stage checks judge the page (sources/stages.ts, stage-pages.ts: a page of a stage with a plan, not in history nor in
   * the archive): what they report of it the reader does not say again, a task row's work state (`stage-status-row`; 0.3's
   * DD-220) and, on the current page, an item of 下一步 (`next-step-shape`; DD-223). Default false.
   */
  judged?: boolean;
}

/**
 * Parse one status page. `src` names the file at its commit (repo, path, sha); its path resolves
 * relative links and, when `opts` omits them, gives the project and stage.
 */
export function parseStatusPage(text: string, src: SourceRef, opts: StatusPageOptions = {}): StatusPage {
  const doc = parsePage(text);
  const at = (line?: number, endLine?: number, anchor?: string) => sourceRef(src.repo, src.sha, src.path, line, endLine, anchor);
  const diagnostics: Diagnostic[] = [];
  const meta = pageMeta(src.path);
  const project = opts.project ?? meta?.project;
  const stage = opts.stage ?? meta?.stage;
  if (!project) diagnostics.push(diag('warning', 'status-page-unknown', `cannot tell the project of ${src.path}`, at()));
  const proj = (project ?? 'build') as ProjectId;
  const version = stage ? `${proj}@${stage}` : undefined;

  // 更新时间 (bullet on project pages; a plain paragraph on WORKSPACE.md).
  let updated: Day | undefined, updatedLine: number | undefined;
  for (let n = 1; n <= Math.min(doc.lines.length, 30); n++) {
    const l = doc.textOfLine(n);
    const u = /^(?:[-*]\s+)?更新时间：\s*(\d{4}-\d{2}-\d{2})/.exec(l);
    if (u && !updated) {
      updated = u[1];
      updatedLine = n;
    }
  }

  const page: StatusPageInfo = {
    path: src.path,
    project: proj,
    ...(stage ? { stage } : {}),
    ...(version ? { version } : {}),
    ...(doc.title ? { title: doc.title } : {}),
    ...(updated ? { updated, updatedLine } : {}),
    archived: meta?.archived ?? false,
    sections: doc.headings.filter(h => h.depth === 2).map(h => ({ title: h.text, anchor: h.anchor, line: h.line })),
  };

  const permit = (opts.old ?? new OldReading()).permit({ kind: 'page', file: src.path, project: proj, ...(stage ? { stage } : {}), ...(opts.since ? { since: opts.since } : {}) });
  const ctx: PageCtx = { doc, src, base: opts.base ?? src.path, at, diagnostics, project: proj, stage, version, legacy: opts.legacy ?? false, judged: opts.judged ?? false, permit };
  const status = opts.pointer ? new Map<EntityId, StatusInfo>() : parseStatusTables(ctx);
  const result: StatusPage = {
    page, status, checkpoints: [], next: [], ownerDecisions: [], findings: [], samples: [],
    ...(updated ? { updated } : {}), diagnostics,
  };
  if (opts.registers === false) return result;
  if (opts.rendered) {
    const register = findingTablesOf(doc, false).find(x => x.bound)?.bound;
    if (register) page.assigneeColumn = register.col(6) !== -1;
    result.rows = registerRows(ctx);
    return result;
  }
  result.checkpoints = parseCheckpoints(ctx);
  if (opts.pointer) {
    result.samples = parseSamples(ctx);
    return result;
  }
  const slots = parseSlotCount(ctx);
  if (slots !== undefined) {
    page.slots = slots.count;
    if (slots.decision || slots.day) page.slotsSet = { ...(slots.decision ? { decision: slots.decision } : {}), ...(slots.day ? { day: slots.day } : {}) };
  }
  if (permit) {
    const said = diagnostics.length;
    result.next = parseNext(permit, ctx);
    if (opts.judged && !opts.legacy) diagnostics.length = said;   // next-item-unparsed alone
    result.ownerDecisions = parseOwnerDecisions(permit, ctx);
  }
  const register = parseFindings(ctx);
  result.findings = register.findings;
  if (register.assigneeColumn !== undefined) page.assigneeColumn = register.assigneeColumn;
  result.samples = parseSamples(ctx);
  return result;
}

export interface PageCtx {
  doc: MdDoc;
  src: SourceRef;
  /** Where relative links resolve from (StatusPageOptions.base). */
  base: string;
  at: (line?: number, endLine?: number, anchor?: string) => SourceRef;
  diagnostics: Diagnostic[];
  project: ProjectId;
  stage?: string;
  version?: string;
  /** Read the old headers too (StatusPageOptions.legacy). */
  legacy: boolean;
  /** The stage checks judge the page (StatusPageOptions.judged). */
  judged?: boolean;
  /** The leave to read its wording, when it may be (StatusPageOptions.old). */
  permit?: Permit;
}

/** The tables of `doc` (or of `within`) that are of one of `types`, bound (lib/spec.ts). */
export function typed(ctx: PageCtx, types: string | readonly string[], within?: MdSection): { t: MdTable; b: BoundTable }[] {
  const out: { t: MdTable; b: BoundTable }[] = [];
  for (const t of ctx.doc.tables(within)) {
    const b = bindTable(t, types, ctx.legacy);
    if (b) out.push({ t, b });
  }
  return out;
}

/**
 * The tables of the section that the spec's summary table names for `types[0]` (its 节 cell, one
 * backticked heading) that are of none of `types`: each is the warning `table-header-drift` and is
 * not read. A page that is not current reads the old headers of lib/legacy.ts too.
 */
export function reportDrift(ctx: PageCtx, types: readonly string[]): void {
  const spec = tableSpec();
  const where = spec?.type(types[0])?.section;
  if (!spec || !where) return;
  const section = ctx.doc.allSections().find(s => s.depth === where.depth && s.title.trim() === where.title);
  if (!section) return;
  for (const t of ctx.doc.tables(section)) {
    if (bindTable(t, types, ctx.legacy)) continue;
    const want = types.map(id => `${id}'s ${spec.names(id).join(' | ')}`).join(' or ');
    ctx.diagnostics.push(diag('warning', 'table-header-drift',
      `a table under ${'#'.repeat(where.depth)} ${where.title} has the header "${t.headers.join(' | ')}", not ${want}; not read`, ctx.at(t.line, undefined, section.anchor)));
  }
}

/** Raw and plain cell of the type's column `i` (undefined when the table has none). */
export const cellOf = (b: BoundTable, row: MdRow, i: number) => (b.col(i) === -1 ? undefined : row.cells[b.col(i)]);
export const plainOfCol = (b: BoundTable, row: MdRow, i: number) => (b.col(i) === -1 ? undefined : row.plain[b.col(i)]);

export function rowWidth(ctx: PageCtx, t: MdTable, row: MdRow, what: string): boolean {
  if (row.cells.length === t.headers.length) return true;
  ctx.diagnostics.push(diag('warning', 'table-row-width',
    `${what} row has ${row.cells.length} cells, header has ${t.headers.length}`, ctx.at(row.line)));
  return row.cells.length >= t.headers.length;
}

export function linkTargets(ctx: PageCtx, links: { url: string }[]): EntityId[] {
  const out: EntityId[] = [];
  for (const l of links) {
    const r = resolveLink(ctx.base, l.url);
    if (r) out.push(targetId(r.path));
  }
  return uniq(out);
}

function parseStatusTables(ctx: PageCtx): Map<EntityId, StatusInfo> {
  const { at, diagnostics } = ctx;
  const out = new Map<EntityId, StatusInfo>();
  const v = vocab();
  // T08 and T09 share a header: the columns are the id, 工作状态, 验证结果 and 说明.
  for (const { t, b } of typed(ctx, ['T08', 'T09'])) {
    const id = b.col(0), work = b.col(1), result = b.col(2), note = b.col(3);
    const name = b.extra.name ?? -1;
    const anchor = t.section?.anchor;
    const header = t.headers.join(' | ');
    if (b.legacy) {
      diagnostics.push(diag('info', 'status-header-variant', `status table header "${header}"`, at(t.line, undefined, anchor)));
    }
    for (const row of t.rows) {
      if (!rowWidth(ctx, t, row, 'status')) continue;
      const ident = row.plain[id].replace(/`/g, '').trim();
      const w = parseWorkId(ident);
      if (!w) {
        diagnostics.push(diag('warning', 'status-bad-id', `status row id "${ident}" is not a milestone or task id`, at(row.line, undefined, anchor)));
        continue;
      }
      if ((w.project !== ctx.project || w.stage !== ctx.stage) && ctx.project !== 'build') {
        diagnostics.push(diag('warning', 'status-foreign-id', `${ident} does not belong to ${ctx.version ?? ctx.project}`, at(row.line, undefined, anchor)));
      }
      const wt = leadingToken<Work>(row.plain[work], v.workToken);
      const rt = leadingToken<Result>(row.plain[result], v.resultToken);
      if (!wt) {
        // The checks judge the rows of the page's own stage alone.
        if (!(ctx.judged && w.project === ctx.project && w.stage === ctx.stage)) diagnostics.push(diag('error', 'status-vocabulary', `${ident}: work state "${truncate(row.plain[work], 40)}" is not in the vocabulary`, at(row.line, undefined, anchor)));
        continue;
      }
      const info: StatusInfo = { id: ident, kind: w.isTask ? 'task' : 'milestone', work: wt.value, result: rt?.value ?? 'NOT RUN', page: ctx.src.path, src: at(row.line, undefined, anchor) };
      if (!wt.exact) info.workText = row.cells[work];
      if (!rt) {
        diagnostics.push(diag('warning', 'status-result-unparsed', `${ident}: verification cell "${truncate(row.plain[result], 40)}" has no leading vocabulary token; read as NOT RUN`, info.src));
        info.resultText = row.cells[result];
      } else if (!rt.exact) {
        info.resultText = row.cells[result];
        diagnostics.push(diag('info', 'status-free-text', `${ident}: verification cell read as its leading token ${rt.value}`, info.src));
      }
      if (name !== -1 && row.plain[name]) info.name = row.plain[name];
      let noteRaw = note !== -1 ? row.cells[note] : undefined;
      if (noteRaw === undefined && info.resultText !== undefined && rt) {
        // `验证结果与验收条件`: the rest of the cell after the token is the note.
        noteRaw = info.resultText.replace(v.resultLead, '').replace(/^[\s，：；,:]+/, '') || undefined;
      }
      if (noteRaw) {
        info.note = noteRaw;
        const events = ctx.permit ? findingEventsOf(ctx.permit, noteRaw) : [];
        if (events.length > 0) info.findingEvents = events;
      }
      if (out.has(ident)) {
        diagnostics.push(diag('warning', 'status-duplicate', `${ident} has more than one status row; the first is kept`, info.src));
        continue;
      }
      out.set(ident, info);
    }
  }
  return out;
}

function parseCheckpoints(ctx: PageCtx): CheckpointStatus[] {
  const { at, diagnostics } = ctx;
  const out: CheckpointStatus[] = [];
  reportDrift(ctx, ['T11']);
  for (const { t, b } of typed(ctx, 'T11')) {
    const anchor = t.section?.anchor;
    for (const row of t.rows) {
      if (!rowWidth(ctx, t, row, 'checkpoint')) continue;
      const tag = (plainOfCol(b, row, 0) ?? '').replace(/`/g, '').trim();
      if (!/^v\d+\.\d+\.\d+(?:-dev\.\d+)?$/.test(tag)) {
        diagnostics.push(diag('warning', 'checkpoint-bad-tag', `checkpoint "${tag}" is not a version tag`, at(row.line, undefined, anchor)));
        continue;
      }
      const tagCell = cellOf(b, row, 1) ?? '';
      const receiptCell = cellOf(b, row, 2) ?? '';
      const tagPlain = (plainOfCol(b, row, 1) ?? '').trim();
      const cp: CheckpointStatus = {
        id: `${ctx.project}@${tag}`, project: ctx.project, ...(ctx.version ? { version: ctx.version } : {}), tag, order: out.length,
        tagged: false, tagCell, records: [], src: at(row.line, undefined, anchor),
      };
      if (tagPlain !== '未打' && tagPlain !== '' && tagPlain !== '—') {
        // The commit of the tag in force is the cell's first; an earlier tag of the name is a checkpoint record's (join.ts).
        const sha = /→\s*`?([0-9a-f]{7,40})`?/.exec(tagCell)?.[1];
        if (sha) cp.sha = sha;
        cp.tagged = cp.sha !== undefined;
        if (!cp.tagged) diagnostics.push(diag('warning', 'checkpoint-tag-unparsed', `${cp.id}: tag cell names no commit`, cp.src));
      }
      const receiptPlain = (plainOfCol(b, row, 2) ?? '').trim();
      if (receiptPlain !== '' && receiptPlain !== '—' && receiptPlain !== '-') {
        cp.receipt = receiptCell;
        const col = b.col(2);
        cp.records = linkTargets(ctx, row.links.filter(l => l.cell === col));
        const day = cp.records.length > 0 ? dayOfRecord(cp.records[0]) : undefined;
        if (day) cp.day = day;
      }
      out.push(cp);
    }
  }
  return out;
}

/**
 * The 活动位数 of a status page (T54 of docs/governance/metadata.md; ADR-0079 decision 2): the
 * `## 活动位数` section holds one table of T54's header with one row, whose first cell is a positive
 * integer. Undefined without the section, and when the section has no such row: the page counts as having none
 * (the initial value); on a current page sources/stage-pages.ts reports it (error `slot-count-unparsed`, the checker's
 * judgment, koine/0.3/A01/T01 batch 2).
 */
function parseSlotCount(ctx: PageCtx): { count: number; decision?: EntityId; day?: Day } | undefined {
  const { doc } = ctx;
  const section = doc.allSections().find(s => s.depth === 2 && s.title === '活动位数');
  if (!section) return undefined;
  const rows = typed(ctx, 'T54', section).flatMap(({ t, b }) => t.rows.map(row => ({ b, row })));
  const cell = rows.length === 1 ? plainOfCol(rows[0].b, rows[0].row, 0)?.trim() : undefined;
  if (cell === undefined || !/^[1-9]\d*$/.test(cell)) return undefined;
  // 决定 (a decision number, or "—" for the initial value) and 日期 (T54; ADR-0079 decision 2).
  const decision = plainOfCol(rows[0].b, rows[0].row, 1)?.trim() ?? '';
  const day = plainOfCol(rows[0].b, rows[0].row, 2)?.trim() ?? '';
  return {
    count: Number(cell),
    ...(/^OD-[A-Z]?\d+$/.test(decision) ? { decision } : {}),
    ...(/^\d{4}-\d{2}-\d{2}$/.test(day) ? { day } : {}),
  };
}

/** The row of each decision and finding on a rendered page: the first of its 编号 in the tables of the two registers (T12–T14), with the anchor a page's row has. */
function registerRows({ doc, at }: PageCtx): Map<string, SourceRef> {
  const out = new Map<string, SourceRef>();
  const findings = doc.allSections().find(s => s.depth === 2 && s.title === '发现登记');
  for (const t of doc.tables()) {
    if (!t.sectionPath.some(s => s === '待负责人决定' || s === '发现登记')) continue;
    const anchor = findings?.contains(t.line) ? findings.anchor : t.section?.anchor;
    for (const row of t.rows) if (!out.has(row.plain[0])) out.set(row.plain[0], at(row.line, undefined, anchor));
  }
  return out;
}

// ---- owner decisions

const OD_TITLE_MAX = 60;

/**
 * Title of an owner decision: the first clause of the question (up to the first "；" or "。"), at
 * most 60 characters. A topic before "：" stays with what it asks — "Linear：恢复同步，还是在跟踪约定里
 * 明确停用", not "Linear". Parenthetical asides are dropped: one right before "：" ("构建系统与固定工具链
 * 版本（原 OD-06）：…") and a trailing one ("…加简体中文（决定字体体积与…）"); other parentheticals only
 * when the clause is still too long. A clause that is still too long is cut at the last "，", "、" or
 * "：" that keeps at least 16 characters, else truncated with "…".
 */
export function odTitle(question: string): string {
  let head = question.replace(/\s+/g, ' ').trim();
  const cut = head.search(/[；;。]/);
  if (cut >= 4) head = head.slice(0, cut).trim();
  head = dropParens(head, (s, close) => close === s.length || s[close] === '：' || s[close] === ':');
  if (head.length > OD_TITLE_MAX) head = dropParens(head, () => true);
  if (head.length <= OD_TITLE_MAX) return head;
  const window = head.slice(0, OD_TITLE_MAX);
  const at = Math.max(window.lastIndexOf('，'), window.lastIndexOf('、'), window.lastIndexOf('：'));
  return at >= 16 ? head.slice(0, at) : truncate(head, OD_TITLE_MAX);
}

/** Remove full-width parenthetical groups `（…）` (never at the very start) for which `drop(text, end)` holds. */
function dropParens(text: string, drop: (s: string, close: number) => boolean): string {
  let out = text;
  let from = 0;
  for (;;) {
    const open = out.indexOf('（', from);
    if (open === -1) return out;
    const close = closingParen(out, open);
    if (close === -1) return out;
    if (open >= 2 && drop(out, close)) {
      out = (out.slice(0, open).trimEnd() + out.slice(close)).trim();
      from = open;
    } else {
      from = close;
    }
  }
}

// ---- findings

/** The record directory of a founded project (lib/projects.ts). */
const activeDirs = () => projectPattern('active-record-dirs', p => new RegExp(`^progress\\/history\\/(${alternation(p.founded)})\\/`));

/**
 * A 承接任务 cell (docs/governance/metadata.md#计划与状态页的表): — or task ids joined by 、 without spaces; the one pattern
 * of the cell, which the stage checks judge by too (sources/stage-pages.ts, error `finding-assignee-format`). A task
 * id is backticked, of a founded project with its streams (lib/projects.ts; kyma ids are retired, ADR-0036).
 */
export const assigneeCell = () => projectPattern('assignee-cell', p => {
  const letters = [...new Set(p.founded.map(f => p.streams[f]).join(''))].join('');
  const assignee = `\`(?:${alternation(p.founded)})/\\d+\\.\\d+/[${letters}]\\d{2}/T\\d{2}\``;
  return new RegExp(`^(?:—|${assignee}(?:、${assignee})*)$`);
});

/**
 * The tasks of a 承接任务 cell as written, or a problem and none when the cell is not — or backticked task ids
 * joined by 、, or names a task twice (sources/stage-pages.ts reports it, error `finding-assignee-format`).
 */
export function assigneesOf(cell: string): { tasks: EntityId[]; problem?: string } {
  const v = cell.trim();
  if (!assigneeCell().test(v)) return { tasks: [], problem: `is — or backticked task ids separated by 、, not ${JSON.stringify(v)}` };
  const tasks = [...v.matchAll(/`([^`]+)`/g)].map(m => m[1]);
  const twice = [...new Set(tasks.filter((t, i) => tasks.indexOf(t) !== i))];
  if (twice.length > 0) return { tasks: [], problem: `names ${twice.join(', ')} twice` };
  return { tasks };
}

/**
 * The record that registered a finding, of the repository paths its 来源 and 发现 cells link to: the record of an active
 * project whose slug names the source task, else `hint` (a section intro's), else the first one not dated after the
 * finding (later links are follow-ups added when the row was rewritten).
 */
export function sourceRecordOf(links: readonly string[], sourceTask: EntityId | undefined, day: Day | undefined, hint?: EntityId): EntityId | undefined {
  const records = uniq(links.filter(p => activeDirs().test(p)));
  const slug = sourceTask ? taskSlug(sourceTask) : undefined;
  const bySlug = slug ? records.find(r => r.includes(`-${slug}-`) || r.endsWith(`-${slug}.md`)) : undefined;
  return bySlug ?? hint ?? records.find(r => !day || (dayOfRecord(r) ?? '') <= day);
}

function parseFindings(ctx: PageCtx): { findings: FindingX[]; assigneeColumn?: boolean } {
  const { doc, at, diagnostics } = ctx;
  const out: FindingX[] = [];
  const seen = new Set<string>();
  const section = doc.allSections().find(s => s.depth === 2 && s.title === '发现登记');
  const { permit } = ctx;
  const hints = section && permit ? introSources(permit, ctx, section) : new Map<string, SourceHint>();
  let assigneeColumn: boolean | undefined;
  const v = vocab();
  // A table of the section whose header is not T14's is not read (the early registers are, on a page
  // that is not current: lib/legacy.ts).
  reportDrift(ctx, ['T14']);
  // T14: 编号, 日期, 状态, 来源, 发现, 建议归属, 承接任务 (the early registers of lib/legacy.ts lack some), only in the
  // `## 发现登记` section and its `### 已处置` (the spec's T14; 0.2's DD-169), as the stage checks find them (stage-read.ts).
  for (const { t, bound: b, disposed: resolvedTable } of findingTablesOf(doc, ctx.legacy)) {
    if (!b) continue;
    const anchor = section?.anchor ?? '';
    const stateCol = b.col(2);
    const sourceCol = b.col(3);
    const textCol = b.col(4);
    const assigneeCol = b.col(6);
    assigneeColumn ??= assigneeCol !== -1;
    for (const row of t.rows) {
      if (!rowWidth(ctx, t, row, 'finding')) continue;
      const number = (plainOfCol(b, row, 0) ?? '').replace(/`/g, '').trim();
      if (!FINDING_ID.test(number)) {
        diagnostics.push(diag('warning', 'finding-bad-id', `finding id "${number}"`, at(row.line, undefined, anchor)));
        continue;
      }
      const src = at(row.line, undefined, anchor);
      if (seen.has(number)) {
        diagnostics.push(diag('warning', 'finding-duplicate', `${number} has more than one row; the first is kept`, src));
        continue;
      }
      seen.add(number);
      const prefixProject = v.findingProjects.get(number.slice(0, 2));
      if (prefixProject && prefixProject !== ctx.project) {
        diagnostics.push(diag('warning', 'finding-prefix-project', `${number} is registered on a ${ctx.project} page`, src));
      }
      // The 日期 cell, the state against its table and the 承接任务 cell are judged by sources/stage-pages.ts (errors
      // finding-date, finding-state-table, finding-assignee-format; koine/0.3/A01/T01 batch 2, 0.2's DD-151).
      const day = (plainOfCol(b, row, 1) ?? '').trim();
      const text = textCol !== -1 ? row.cells[textCol] : '';
      const owner = cellOf(b, row, 5) ?? '';
      const ownerPlain = plainOfCol(b, row, 5) ?? '';

      let state: FindingState = 'open';
      let stateSource: Finding['stateSource'] = 'none';
      if (stateCol !== -1) {
        stateSource = 'column';
        const value = row.plain[stateCol].replace(/`/g, '').trim().toUpperCase();
        // AWAITING-OWNER is no state of the spec: only a page read with the old headers knows it (lib/legacy.ts).
        state = (ctx.legacy ? v.legacyFindingStates : v.findingStates)[value] ?? 'unknown';
      } else {
        // A row of `### 已处置` without a 状态 column is resolved (as timeline.ts reads it).
        const p = (permit && proseState(permit, ownerPlain)) ?? (resolvedTable ? 'resolved' : undefined);
        if (p) {
          state = p;
          stateSource = 'prose';
        }
      }

      const split = permit ? ownerTaskSplit(permit, owner) : { owners: [], rejected: [] };
      let assignees: EntityId[] | undefined;
      if (assigneeCol !== -1) {
        assignees = assigneesOf(row.cells[assigneeCol] ?? '').tasks;
      }
      // With the column, it alone names the tasks that handle the finding; 建议归属 still says which declined it.
      const owners = assignees ?? split.owners;
      const rejected = split.rejected.filter(id => !owners.includes(id));
      const f: FindingX = {
        id: number, kind: 'finding', title: truncate(textCol !== -1 ? row.plain[textCol] : '', 60) || number,
        project: ctx.project, ...(ctx.version ? { version: ctx.version } : {}), number,
        ...(DAY.test(day) ? { day } : {}),
        text, owner, state, stateSource, ownerTasks: owners, ...(assignees ? { assignees } : {}), present: true, src,
      };
      if (rejected.length > 0) f.rejectedBy = rejected;
      if (resolvedTable) f.resolvedTable = true;
      const same = permit ? sameAsOf(permit, ownerPlain) : [];
      if (same.length > 0) f.sameAs = same;
      const moved = permit && state === 'transferred' ? transferredToOf(permit, ownerPlain) : undefined;
      if (moved) f.transferredTo = moved;

      // Source: the 来源 column, else prose in 发现, else the section intro.
      const sourceRaw = sourceCol !== -1 ? row.cells[sourceCol] : undefined;
      if (sourceRaw !== undefined) {
        f.sourceText = sourceRaw;
        const task = scanRefs(sourceRaw).find(r => r.kind === 'work')?.id;
        if (task) f.sourceTask = task;
        const pr = scanRefs(sourceRaw).find(r => r.kind === 'pr')?.id;
        if (pr) f.sourcePr = pr;
      } else {
        const proseSrc = permit ? proseSource(permit, text) : {};
        if (proseSrc.task) f.sourceTask = proseSrc.task;
        if (proseSrc.pr) f.sourcePr = proseSrc.pr;
      }
      const hint = hints.get(number);
      // The intro's task only fills in a source the row does not state: a 来源 cell naming a PR (the
      // register writes the PR when no task produced the row, casxi-build #362 item 7) stays the PR.
      if (!f.sourceTask && !f.sourcePr && hint?.task) f.sourceTask = hint.task;
      const linkCells = new Set([textCol, sourceCol].filter(i => i !== -1));
      const record = sourceRecordOf(row.links.filter(l => linkCells.has(l.cell)).flatMap(l => resolveLink(ctx.base, l.url)?.path ?? []), f.sourceTask, f.day, hint?.record);
      if (record) f.sourceRecord = record;
      out.push(f);
    }
  }
  if (permit) inheritSameAs(permit, out);
  return { findings: out, ...(assigneeColumn !== undefined ? { assigneeColumn } : {}) };
}

/** `f03-t00` for `kalyx/0.2/F03/T00` (history record slugs omit the stage). */
function taskSlug(id: string): string | undefined {
  const w = parseWorkId(id);
  return w?.isTask ? `${w.stream.toLowerCase()}${w.ms}-t${w.task}` : undefined;
}

// ---- samples

function parseSamples(ctx: PageCtx): Sample[] {
  const { at, diagnostics } = ctx;
  const out: Sample[] = [];
  const states = vocab().sampleStates;
  reportDrift(ctx, ['T15']);
  // T15: 样件（型号）, 依据, 数量, 状态, 记录.
  for (const { t, b } of typed(ctx, 'T15')) {
    const anchor = t.section?.anchor;
    const recordCol = b.col(4);
    for (const row of t.rows) {
      if (!rowWidth(ctx, t, row, 'sample')) continue;
      const state = (plainOfCol(b, row, 3) ?? '').trim();
      const src = at(row.line, undefined, anchor);
      if (!states.has(state)) diagnostics.push(diag('warning', 'sample-state-vocabulary', `sample state "${state}" is not in the vocabulary`, src));
      out.push({
        id: `sample:${ctx.project}:${out.length + 1}`, kind: 'sample', project: ctx.project,
        title: truncate(plainOfCol(b, row, 0) ?? '', 120),
        basis: cellOf(b, row, 1) ?? '', quantity: cellOf(b, row, 2) ?? '', state: cellOf(b, row, 3) ?? '',
        records: linkTargets(ctx, row.links.filter(l => l.cell === recordCol)),
        src,
      });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// progress/README.md

/**
 * A stage status page path, as the overview's record cell must link it first. Such a page is a stage
 * status page when the stage plan of the same name, plans/<project>-<x.y>.md, exists (the owner's
 * answer of 2026-11-28 to DD-141, OD-D90; the stage checks judge the overview, sources/stage-pages.ts
 * checkOverview).
 */
const STATUS_PAGE_PATH = /^progress\/projects\/[a-z]+-\d+\.\d+\.md$/;

/** Whether `key` is a project of the spec's project key table (lib/vocab.ts, lib/projects.ts). */
export function isProjectKey(key: string | undefined): key is ProjectId {
  return key !== undefined && (vocab().projects as readonly string[]).includes(key);
}

export function projectKey(displayName: string): ProjectId | undefined {
  const m = /·\s*(\S+)\s*$/.exec(displayName) ?? /^(\S+)$/.exec(displayName.trim());
  const key = m?.[1].toLowerCase();
  return isProjectKey(key) ? key : undefined;
}

/**
 * Parse progress/README.md (any version): project overview rows, frozen/archived paragraphs, R stages.
 * `legacy`: a version in history, read with the old headers of lib/legacy.ts too. `switched`: the projects
 * switched to the ledger (the effectivity table), whose 工作状态 `见台账` is not a vocabulary error; it changes
 * the diagnostics only, not the projects read, so the readers that take only the rows' status pages (the gate's
 * rules, the ledger's plan and its importer) pass none. `old`: what the old reading may read (old-reading/permit.ts),
 * by default as before the switch. `judged`: the stage checks judge this version (sources/stage-pages.ts checkOverview, the
 * overview of the commit read), so what they report of it is not said again: a missing project table
 * (`readme-project-table`), a row without the header's cells (`readme-project-row`) and a work state out of the vocabulary
 * (`readme-state-value`; 0.3's DD-226).
 */
export function parseProgressReadme(
  text: string, src: SourceRef, legacy = false, switched: ReadonlySet<string> = new Set(), old = new OldReading(), judged = false,
): ProgressReadme {
  const doc = parsePage(text);
  const at = (line?: number, endLine?: number, anchor?: string) => sourceRef(src.repo, src.sha, src.path, line, endLine, anchor);
  const diagnostics: Diagnostic[] = [];
  const pctx: PageCtx = { doc, src, base: src.path, at, diagnostics, project: 'build', legacy };
  const projects = new Map<ProjectId, ProjectOverview>();
  const v = vocab();

  // T16: Project, 状态, 工作状态, 日期, 继任, 仓库, 当前权威记录 (or its variant before the migration, without 状态).
  const projectTyped = typed(pctx, 'T16')[0];
  const projectTable = projectTyped?.t;
  if (projectTyped && projectTable) {
    const pb = projectTyped.b;
    const anchor = projectTable.section?.anchor;
    const recordCol = pb.col(6);
    for (const row of projectTable.rows) {
      if (judged ? row.cells.length < projectTable.headers.length : !rowWidth(pctx, projectTable, row, 'project')) continue;
      const displayName = row.plain[0].trim();
      const key = projectKey(displayName);
      const rsrc = at(row.line, undefined, anchor);
      if (!key) {
        diagnostics.push(diag('warning', 'readme-unknown-project', `project "${displayName}" is not a known project key`, rsrc));
        continue;
      }
      // After the migration a row's 状态 is the project state; only a row in 进行 has a 工作状态, which gives its
      // state, and the others' ("—") is not read (T16; 0.3's DD-225).
      const written = pb.col(1) === -1 ? undefined : (plainOfCol(pb, row, 1) ?? '').trim();
      const fixed = written === undefined ? undefined : v.projectStates.get(written);
      const inProgress = written === undefined || (v.projectStates.has(written) && fixed === undefined);
      if (written !== undefined && !v.projectStates.has(written)) diagnostics.push(diag('error', 'status-vocabulary', `${displayName}: project state "${written}" is not in the vocabulary`, rsrc));
      const wt = inProgress ? leadingToken<Work>(plainOfCol(pb, row, 2) ?? '', v.workToken) : undefined;
      // A switched project's work state is the ledger's: its cell is `见台账` (T16; metadata.md#指向页, koine/0.3/A05/T02 D3).
      // Another project's `见台账` is not in the vocabulary.
      const fromLedger = switched.has(key) && (plainOfCol(pb, row, 2) ?? '').trim() === STATE_FROM_LEDGER;
      if (inProgress && !wt && !fromLedger && !judged) diagnostics.push(diag('error', 'status-vocabulary', `${displayName}: work state "${plainOfCol(pb, row, 2)}" is not in the vocabulary`, rsrc));
      const recordLinks = row.links.filter(l => recordCol === -1 || l.cell === recordCol);
      const links = linkTargets(pctx, recordLinks);
      // docs/governance/tracking.md#工作状态与验证结果: the row's status page is the first link of the cell.
      const first = recordLinks[0] ? resolveLink(src.path, recordLinks[0].url) : undefined;
      const statusPage = first && STATUS_PAGE_PATH.test(first.path) ? targetId(first.path) : undefined;
      projects.set(key, {
        project: key, displayName, ...(wt ? { work: wt.value } : {}),
        state: fixed ?? (wt?.value === 'PLANNED' ? 'planned' : 'active'),
        ...(recordCol !== -1 ? { record: row.cells[recordCol] } : {}),
        ...(statusPage ? { statusPage } : {}),
        links, src: rsrc,
      });
    }
  } else if (!judged) {
    diagnostics.push(diag('info', 'readme-no-project-table', 'progress/README.md has no project table', at()));
  }

  // Before the migration's columns (状态 and 继任), the sentences after the table give what the rows do not.
  const permit = projectTyped && projectTyped.b.col(1) !== -1 ? undefined : old.permit({ kind: 'page', file: src.path, project: 'koine' });
  if (permit) projectSentences(permit, pctx, projects);

  const stages: StageStatus[] = [];
  // T17: 阶段, 工作状态, 验证结果, 范围与证据入口.
  const stageTyped = typed(pctx, 'T17')[0];
  const stageTable = stageTyped?.t;
  if (stageTyped && stageTable) {
    const sb = stageTyped.b;
    const anchor = stageTable.section?.anchor;
    const resultCol = sb.col(2);
    const evidenceCol = sb.col(3);
    for (const row of stageTable.rows) {
      if (!rowWidth(pctx, stageTable, row, 'stage')) continue;
      const rsrc = at(row.line, undefined, anchor);
      const m = /^([RM])(\d{2})\s*(.*)$/.exec(row.plain[0].trim());
      if (!m) {
        diagnostics.push(diag('warning', 'readme-bad-stage', `stage "${row.plain[0]}" is not R\\d{2}`, rsrc));
        continue;
      }
      const wt = leadingToken<Work>(plainOfCol(sb, row, 1) ?? '', v.workToken);
      const rt = leadingToken<Result>(row.plain[resultCol] ?? '', v.resultToken);
      if (!wt) {
        diagnostics.push(diag('error', 'status-vocabulary', `R${m[2]}: work state "${plainOfCol(sb, row, 1)}" is not in the vocabulary`, rsrc));
        continue;
      }
      if (!rt) diagnostics.push(diag('warning', 'status-result-unparsed', `R${m[2]}: verification cell has no leading vocabulary token; read as NOT RUN`, rsrc));
      const s: StageStatus = {
        key: `R${m[2]}`, name: m[3].trim(), work: wt.value, result: rt?.value ?? 'NOT RUN',
        evidence: evidenceCol !== -1 ? row.cells[evidenceCol] : '',
        links: linkTargets(pctx, row.links.filter(l => l.cell === evidenceCol)),
        src: rsrc,
      };
      if (m[1] === 'M') s.legacyKey = `M${m[2]}`;
      if (!rt || !rt.exact) s.resultText = row.cells[resultCol];
      stages.push(s);
    }
  } else {
    diagnostics.push(diag('warning', 'readme-no-stage-table', 'progress/README.md has no R-stage table', at()));
  }

  let updated: Day | undefined;
  for (let n = 1; n <= Math.min(doc.lines.length, 30) && !updated; n++) {
    updated = /^(?:[-*]\s+)?更新时间：\s*(\d{4}-\d{2}-\d{2})/.exec(doc.textOfLine(n))?.[1];
  }
  return { projects: [...projects.values()], stages, ...(updated ? { updated } : {}), diagnostics };
}

// ---------------------------------------------------------------------------------------------
// Extraction at casxi-build's head

/** One status page as a remembered reader (lib/memory.ts): `from` its source, for a page that is not koine's at the commit read. */
const STATUS_PAGE: Leaf<{ path: string; text: string; from?: SourceRef; opts: Omit<StatusPageOptions, 'old'> }, Facts, StatusPage> = {
  name: 'status-page',
  read: ({ path, text, from, opts }, _facts, { ctx, old }) => parseStatusPage(text, from ?? ctx.src(path), { ...opts, old }),
};

/**
 * Read every status page, archived status page and progress/README.md at `ctx.buildHead`. `old`: what the old reading may
 * read at that commit (old-reading/permit.ts); by default as its effectivity table says.
 */
export async function extractStatus(ctx: ExtractCtx, given?: OldReading): Promise<StatusPart> {
  const part = emptyPart();
  const out: StatusPart = {
    ...part, status: {}, archived: {}, next: {}, nextItems: [], active: [], checkpoints: {}, pages: [], projects: [], stages: [],
  };
  const entityIds = new Set<string>();
  const addEntity = (e: OwnerDecisionX | FindingX | Sample, which: string) => {
    if (entityIds.has(e.id)) {
      if (mergeDecision(out.entities, e)) return;
      out.diagnostics.push(diag('warning', `${which}-duplicate`, `${e.id} appears on more than one status page; the first is kept`, e.src));
      return;
    }
    entityIds.add(e.id);
    out.entities.push(e);
  };

  // The current stage status page of each project: the first link of its overview row. The other
  // pages of a project the overview names one for are closed stages', read with the old headers too.
  const readmePath = 'progress/README.md';
  const readme = await ctx.snap.readText(readmePath);
  const ledger = await ledgerViewOf(ctx);
  const old = given ?? new OldReading(ledger.rows);
  const switched = new Set(ledger.switched.keys());
  const overview = readme === undefined ? undefined : parseProgressReadme(readme, ctx.src(readmePath), false, switched, old, !historyRun());
  const current = new Map((overview?.projects ?? []).flatMap(p => (p.statusPage ? [[p.project, p.statusPage] as const] : [])));
  const isCurrent = (path: string, project: ProjectId) => {
    const page = current.get(project);
    if (page === undefined) return true;
    const stem = page.slice(0, -'.md'.length);
    return path === page || (path.startsWith(`${stem}-`) && /^[a-z]\d{2}\.md$/.test(path.slice(stem.length + 1)));
  };

  // A switched project's current stage (the ledger effectivity table, koine/0.3/A05/T02 D3): its status pages are
  // pointer pages, read only for the exception sections that stay on them; the milestones and tasks come from the
  // rendered page of the export, read after the pages, the decisions and findings from the events it was rendered from
  // (sources/ledger-registers.ts), 活动位数 from T60. The stage read beside a new one the export has not written is read
  // so too (stageReads; koine/0.3/A04/T03 D3), for its tasks' states and the definitions of its decisions and findings:
  // what the reading says of its page is not reported (koine/0.3/A04/T07 D2).
  const registers = switched.size > 0 ? ledgerRegisters(ledger, ctx.build.key) : undefined;
  // The stages with a plan: the stage checks judge their pages (sources/stages.ts), on a commit read as current.
  const planned = new Set((await ctx.snap.listMarkdown('plans/')).map(originalPath));
  const pages: { text: string; src: SourceRef; opts: Omit<StatusPageOptions, 'old'>; stage?: LedgerStage }[] = [];
  for (const path of await ctx.snap.listMarkdown('progress/projects/')) {
    const meta = pageMeta(path);
    if (!meta) {
      out.diagnostics.push(diag('info', 'status-page-skipped', `${path} is not a <project>-<x.y>.md status page`, ctx.src(path)));
      continue;
    }
    const text = await ctx.snap.readText(path);
    if (text === undefined) continue;
    const pointer = pointerOf(ledger, meta.project, meta.stage) !== undefined;
    const judged = !historyRun() && planned.has(`plans/${meta.project}-${meta.stage}.md`);
    const since = ledger.switched.get(meta.project)?.since ?? ledger.backSince.get(meta.project);
    // A milestone page of a split stage status page (ADR-0066) holds task rows; the registers are on the index page.
    pages.push({ text, src: ctx.src(path), opts: { ...meta, registers: meta.milestone === undefined, legacy: !isCurrent(path, meta.project), judged, ...(since !== undefined ? { since } : {}), ...(pointer ? { pointer } : {}) } });
  }
  for (const s of stageReads(ledger)) {
    if (s.page === undefined) continue;
    pages.push({ text: s.page, src: ledgerSrc(ledger, ctx.build.key, renderedPage(s.project, s.stage)), opts: { project: s.project, stage: s.stage, rendered: true, base: statusPagePath(s.project, s.stage), judged: !historyRun() && planned.has(`plans/${s.project}-${s.stage}.md`), since: s.since }, stage: s });
  }
  /** The rendered pages read beside a new stage, whose diagnostics are left out. */
  const beside = new Set<string>();
  for (const { text, src, opts, stage } of pages) {
    const said = out.diagnostics.length;
    const res = readLeaf(STATUS_PAGE, { path: src.path, text, ...(stage ? { from: src } : {}), opts }, {}, { ctx, old });
    if (stage) {
      const read = registers?.(stage.project, stage.stage, stage, res.rows);
      if (read) {
        res.ownerDecisions = read.decisions;
        res.findings = read.findings;
      } else {
        out.diagnostics.push(diag('error', 'ledger-export-unreadable', `${stage.project} ${stage.stage}: docs/governance/metadata.md gives no ledger spec, so the events are not read; its decisions and findings are not entities`, src));
      }
      const n = stage.slots;
      if (n) {
        res.page.slots = n.count;
        res.page.slotsSet = { ...(n.decision ? { decision: n.decision } : {}), ...(n.day ? { day: n.day } : {}), ...(n.seq !== undefined ? { seq: n.seq } : {}) };
      }
    }
    out.pages.push(res.page);
    out.diagnostics.push(...res.diagnostics);
    for (const [id, s] of res.status) {
      if (out.status[id]) {
        out.diagnostics.push(diag('warning', 'status-duplicate', `${id} has status rows on two pages; the first is kept`, s.src));
        continue;
      }
      out.status[id] = s;
    }
    for (const c of res.checkpoints) {
      if (out.checkpoints[c.id]) out.diagnostics.push(diag('warning', 'checkpoint-duplicate', `${c.id} is listed on two pages`, c.src));
      else out.checkpoints[c.id] = c;
    }
    for (const n of res.next) {
      out.nextItems.push(n);
      out.next[n.task] = n.raw;
      if (n.active) out.active.push(n.task);
    }
    for (const od of res.ownerDecisions) addEntity(od, 'od');
    for (const f of res.findings) addEntity(f, 'finding');
    // A project's samples are its current stage page's register (T15; koine/0.3/A04/T06, OD-D633): a new stage's
    // instantiation copies the rows still in use to its page in their order and the closed stage's page is not changed
    // after, so the rows of a page that is not current are not samples (they would repeat the copied rows' numbers);
    // parseSamples still checks them row by row and its diagnostics are merged above (DD-450).
    if (!opts.legacy) for (const s of res.samples) addEntity(s, 'sample');
    else if (res.samples.length > 0) {
      out.diagnostics.push(diag('info', 'sample-closed-stage', `${res.samples.length} rows of the sample register are not samples: the page is not the project's current stage page (the first link of its overview row; T15)`, res.samples[0].src));
    }
    if (stage && readBeside(ledger, stage)) {
      beside.add(src.path);
      out.diagnostics.length = said;
    }
  }

  // The decisions and findings of the other stages the switched projects left (closedStages; koine/0.3/A04/T07 D2, 0.3's
  // DD-378 and DD-461), so that the documents and records that name one name an entity. One that a page defines keeps that
  // page's entity (a decision the ledger asked is on the current stage's too), but for a decision named in prose alone.
  for (const { project, stage } of closedStages(ledger)) {
    const read = registers?.(project, stage);
    for (const e of read ? [...read.decisions, ...read.findings] : []) {
      if (entityIds.has(e.id)) mergeDecision(out.entities, e);
      else addEntity(e, 'register');
    }
  }
  // A finding a page of a stage closed before the switch defines, and T61 has: its state and who handles it are the ledger's.
  for (const e of out.entities) if (e.kind === 'finding') fromExport(ledger, e as FindingX);

  // After every page: a task's status row may be on a milestone page of the page that names it (ADR-0066).
  for (const n of out.nextItems) {
    if (!out.status[n.task] && !(n.src && beside.has(n.src.path))) out.diagnostics.push(diag('warning', 'next-unknown-task', `下一步 names ${n.task}, which has no status row`, n.src));
  }

  for (const path of await ctx.snap.listMarkdownByOriginalPath('progress/archive/')) {
    const meta = pageMeta(path);
    if (!meta) continue;
    const text = await ctx.snap.readText(path);
    if (text === undefined) continue;
    const res = readLeaf(STATUS_PAGE, { path, text, opts: { ...meta, registers: false, legacy: true } }, {}, { ctx, old });
    out.pages.push(res.page);
    // Archived pages are frozen: header variants and free-text cells there are expected.
    out.diagnostics.push(...res.diagnostics.map(d => (d.level === 'error' ? d : { ...d, level: 'info' as const })));
    for (const [id, s] of res.status) if (!out.archived[id]) out.archived[id] = s;
  }

  if (overview === undefined) {
    out.diagnostics.push(diag('warning', 'readme-missing', `${readmePath} does not exist`, ctx.src(readmePath)));
  } else {
    const r = overview;
    out.projects = r.projects;
    out.stages = r.stages;
    out.diagnostics.push(...r.diagnostics);
    // The project rows against the stage status pages are the stage checks' (sources/stage-pages.ts checkOverview,
    // error level; koine/0.3/A01/T01 batch 3).
  }
  return out;
}
