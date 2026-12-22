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

import { posix } from 'node:path';
import type { Nodes } from 'mdast';
import { parseWorkId, scanRefs } from '../../shared/ids.ts';
import type {
  Budget, Day, Diagnostic, EntityId, Finding, FindingState, Md, OwnerDecision, Project, ProjectId, Result, Sample,
  SourceRef, Work,
} from '../../shared/model.ts';
import { originalPath } from '../lib/archive.ts';
import { diag, emptyPart, sourceRef, type ExtractCtx, type Part } from '../lib/context.ts';
import { ledgerSrc, ledgerViewOf, pointerOf, readBeside, renderedPage, stageReads, STATE_FROM_LEDGER, statusPagePath, type LedgerStage } from '../lib/ledger-view.ts';
import { alternation, projectNames, projectPattern } from '../lib/projects.ts';
import { bindTable, headerText, tableSpec, type BoundTable } from '../lib/spec.ts';
import { vocab } from '../lib/vocab.ts';
import { parseMd, plainOf, type MdDoc, type MdLink, type MdRow, type MdSection, type MdTable } from '../../parse/md.ts';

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
  /** `队列第 N 位` in the note (single positions only). */
  queue?: number;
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
  tagObject?: string;
  /** Earlier tags of the same name that were withdrawn (`首次打的 → … 已按负责人决定撤回`). */
  retracted: { sha?: string; tagObject?: string; text: Md }[];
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
  sourceBatch?: number;
  /** 来源 cell as written (6-column format). */
  sourceText?: Md;
  /** Row is in the `### 已处置` sub-table. */
  resolvedTable?: boolean;
}

export interface OwnerDecisionX extends OwnerDecision {
  /** Where the state comes from: an open row, a `### 已决定` row, or the section intro prose. */
  stateSource: 'table' | 'decided-table' | 'prose';
  decidedDay?: Day;
  /** The prose clause or the 结论 cell that records the decision. */
  decidedText?: Md;
  /**
   * ADRs of `decidedBy` that the page names for this OD only in a list of several ADRs for several
   * ODs without "分别", so the page does not say which decided which. The join keeps such an ADR
   * only when other evidence names the pair, and removes this field (not in the bundle).
   */
  listedAdrs?: EntityId[];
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
export function mergeDecision(entities: (OwnerDecisionX | FindingX | Sample)[], e: OwnerDecisionX | FindingX | Sample): boolean {
  const at = entities.findIndex(x => x.id === e.id);
  const prev = entities[at] as OwnerDecisionX | FindingX | Sample | undefined;
  if (prev?.kind !== 'owner-decision' || e.kind !== 'owner-decision') return false;
  if (prev.stateSource === 'prose' && e.stateSource !== 'prose') entities[at] = e;
  else if (e.stateSource === 'prose') mergeProseDecision(prev, e);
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
  /** Banner `> **已冻结（YYYY-MM-DD）。**` / `> **已归档（YYYY-MM-DD）**`. */
  frozen?: Day;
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
  /** The other two cells of that row (T54): the decision that set N (none for "—") and the day it took effect, when written so. */
  slotsSet?: { decision?: EntityId; day?: Day };
}

export interface StatusPage {
  page: StatusPageInfo;
  status: Map<EntityId, StatusInfo>;
  checkpoints: CheckpointStatus[];
  next: NextItem[];
  ownerDecisions: OwnerDecisionX[];
  findings: FindingX[];
  samples: Sample[];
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

const FINDING_ID = /^[A-Z]{2}-\d{2,3}$/;
const OD_ID = /^OD-[A-Z]?\d{2,3}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const NB = '(?<![0-9A-Za-z_])';
const NA = '(?![0-9A-Za-z_])';
/** Finding ids and en-dash ranges (`KD-142–KD-144`, `UD-08–UD-11`), of the prefixes of the spec's project key table. */
const findingRefsMemo = new WeakMap<object, RegExp>();
function findingRefsRe(): RegExp {
  const v = vocab();
  let re = findingRefsMemo.get(v);
  if (!re) {
    const p = v.ids.findings.length > 0 ? v.ids.findings.join('|') : '(?!)';
    re = new RegExp(`${NB}(${p})-(\\d{2,3})(?:–(?:(${p})-)?(\\d{2,3}))?${NA}`, 'g');
    findingRefsMemo.set(v, re);
  }
  return re;
}
/** Owner decision ids and ranges (`OD-K17–OD-K20`, `OD-D99–OD-D101`); 2–3 digits (docs/governance/metadata.md#引用的写法). */
const OD_REFS = new RegExp(`${NB}OD-([A-Z]?)(\\d{2,3})(?:–OD-([A-Z]?)(\\d{2,3}))?${NA}`, 'g');

const pad2 = (n: number) => String(n).padStart(2, '0');
const findingId = (prefix: string, n: number) => `${prefix}-${pad2(n)}`;

interface Occurrence { ids: string[]; start: number; end: number }

/** Members of `from`–`to` (inclusive), or just `from` when the range is reversed or implausibly long. */
function members(from: number, to: number | undefined, make: (n: number) => string): string[] {
  if (to === undefined || to < from || to - from > 200) return [make(from)];
  const out: string[] = [];
  for (let n = from; n <= to; n++) out.push(make(n));
  return out;
}

function findingRefs(text: string): Occurrence[] {
  const out: Occurrence[] = [];
  for (const m of text.matchAll(findingRefsRe())) {
    const prefix = m[1];
    const to = m[4] !== undefined && (m[3] === undefined || m[3] === prefix) ? Number(m[4]) : undefined;
    out.push({ ids: members(Number(m[2]), to, n => findingId(prefix, n)), start: m.index!, end: m.index! + m[0].length });
  }
  return out;
}

function odRefs(text: string): Occurrence[] {
  const out: Occurrence[] = [];
  for (const m of text.matchAll(OD_REFS)) {
    const letter = m[1];
    const to = m[4] !== undefined && m[3] === letter ? Number(m[4]) : undefined;
    out.push({ ids: members(Number(m[2]), to, n => `OD-${letter}${pad2(n)}`), start: m.index!, end: m.index! + m[0].length });
  }
  return out;
}

/** Leading vocabulary token of a cell (plain text, backticks dropped). */
function leadingToken<T extends string>(plain: string, re: RegExp): { value: T; exact: boolean } | undefined {
  const s = plain.replace(/`/g, '').trim();
  const m = re.exec(s);
  if (!m) return undefined;
  return { value: m[1] as T, exact: s === m[1] };
}

const uniq = <T>(xs: T[]): T[] => [...new Set(xs)];

function truncate(s: string, n: number): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length <= n ? one : `${one.slice(0, n - 1)}…`;
}

/** Shorthand task number chained after a full task id: `、`T01``、`T03``. */
const CHAINED_TASK = /^`?(?:、|，|和|与| 与 |、 )`(T\d{2})`(?![0-9A-Za-z_–])/;

/** One mention of work ids in a text: a full id (or a range) and the shorthand numbers chained after it. */
interface WorkMention { ids: string[]; start: number; end: number }

function workMentions(text: string): WorkMention[] {
  const out: WorkMention[] = [];
  for (const r of scanRefs(text, { bareNumbers: false }).filter(x => x.kind === 'work')) {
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

/** A rejection right after a task id: `开工时拒绝`, `开工时（同样）不纳入`, `不承接` (not `纳入或拒绝`, `拒绝时`, `拒绝方式`). */
const DECLINED = /(?<!或)(?:拒绝|不纳入|不承接)(?![时方的])/;
/** `不改` as the task's own predicate: `` `X` 不改 CodeQL 的配置 ``, `` `X` 的任务行不改架构页 ``. */
const DECLINED_LEAD = /^\s*(?:D\d+(?:[、，]\s*D\d+)*\s*)?(?:的任务行)?\s*不改/;
/** Pure separators between two mentions that share one predicate (`` `A`、`B` 开工时拒绝 ``). */
const MENTION_SEPARATOR = /^[\s`]*(?:、|，|,|和|与)[\s`]*$/;

/**
 * What the text says about the mention that ends at `from`: the text up to the next `；` or `。`,
 * the end of the parenthetical the mention sits in, or `to` (the next mention), with the
 * parentheticals that open after the mention left out (their asides are about something else:
 * "开工记录（D2 … 写定单个目标的拒绝方式）"). A mention in a code span ends before its closing
 * backtick, which is skipped: read as an opening one, it would hide the `；` that ends the predicate
 * ("纳入 `kyto/0.1/M00/T00` 的开工记录……；外协本身……不纳入").
 */
function predicateAfter(text: string, from: number, to: number): string {
  let out = '', depth = 0, tick = false;
  if (text[from] === '`' && (text.slice(0, from).match(/`/g)?.length ?? 0) % 2 === 1) from++;
  for (let i = from; i < to; i++) {
    const c = text[i];
    if (c === '`') tick = !tick;
    else if (!tick) {
      if (c === '（' || c === '(') { depth++; continue; }
      if (c === '）' || c === ')') {
        if (depth === 0) break;
        depth--;
        continue;
      }
      if (depth === 0 && (c === '；' || c === '。' || c === ';')) break;
    }
    if (depth === 0) out += c;
  }
  return out;
}

/**
 * The tasks a 建议归属 cell assigns the finding to (`owners`, the work ids it names) and those it
 * names only to say they did not take it (`rejected`): a task "开工时拒绝" (KD-61, KD-43, KD-114),
 * "开工时不纳入" (KD-72, KD-84), "不承接" (KD-61), "不改 …" / "的任务行不改架构页" (KD-48, KD-109),
 * and a superseded "原建议 X" (KD-04). "纳入或拒绝" is an open choice, not a rejection. A task
 * named several times is rejected only when every mention rejects. A task named only inside an
 * example ("例如已由 `X` 条目承接的…", KD-189) is in neither list: the cell does not assign the
 * finding to it.
 */
export function ownerTaskSplit(owner: string): { owners: EntityId[]; rejected: EntityId[] } {
  const text = withoutUrls(owner);
  const mentions = workMentions(text);
  const declined: boolean[] = new Array(mentions.length).fill(false);
  for (let i = mentions.length - 1; i >= 0; i--) {
    const m = mentions[i], next = mentions[i + 1];
    const to = next?.start ?? text.length;
    if (next && MENTION_SEPARATOR.test(text.slice(m.end, to))) { declined[i] = declined[i + 1]; continue; }
    const pred = predicateAfter(text, m.end, to).replace(/`/g, '');
    declined[i] = /原建议\s*`?$/.test(text.slice(Math.max(0, m.start - 8), m.start)) || DECLINED_LEAD.test(pred) || DECLINED.test(pred);
  }
  const example = mentions.map(m => inExample(text, m.start));
  const all = workIds(owner);
  const named = (id: EntityId) => mentions.some(m => m.ids.includes(id));
  const only = (id: EntityId, flag: boolean[]) => mentions.every((m, i) => !m.ids.includes(id) || flag[i]);
  const rejected = all.filter(id => named(id) && only(id, declined) && !only(id, example));
  const examples = all.filter(id => named(id) && only(id, example));
  return { owners: all.filter(id => !rejected.includes(id) && !examples.includes(id)), rejected };
}

/** `例如` or `比如` before the mention at `start`, in the same clause and with no `，` or `：` between. */
const EXAMPLE_LEAD = /(?:例如|比如)[^，,：:；;。]*$/;

/** Whether the mention at `start` sits in an example: the clause it is in (from the last `；`, `。` or
 *  opening parenthesis at its depth) reads "例如 … `X`" with no `，` or `：` in between. */
function inExample(text: string, start: number): boolean {
  const opens: number[] = [];
  let clause = 0, tick = false;
  for (let i = 0; i < start; i++) {
    const c = text[i];
    if (c === '`') { tick = !tick; continue; }
    if (tick) continue;
    if (c === '（' || c === '(') { opens.push(clause); clause = i + 1; }
    else if ((c === '）' || c === ')') && opens.length > 0) clause = opens.pop()!;
    else if (c === '；' || c === '。' || c === ';') clause = i + 1;
  }
  return EXAMPLE_LEAD.test(text.slice(clause, start).replace(/`/g, ''));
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

// ---------------------------------------------------------------------------------------------
// Prose helpers: paragraphs of a section, clauses, links inside them

interface Para {
  raw: string;
  line: number;
  endLine: number;
  /** Links with their offsets in `raw`. */
  links: (MdLink & { start: number; end: number })[];
}

/** Paragraphs directly in `section` (not in its sub-sections). */
function paragraphs(doc: MdDoc, section: MdSection): Para[] {
  const stop = section.children[0]?.line ?? section.endLine + 1;
  const out: Para[] = [];
  for (const n of doc.root.children) {
    if (n.type !== 'paragraph' || !n.position) continue;
    const line = n.position.start.line, endLine = n.position.end.line;
    if (line <= section.line || line >= stop || line > section.endLine) continue;
    const raw = doc.rawOf(n);
    const links: Para['links'] = [];
    let cursor = 0;
    for (const l of doc.links({ line, endLine })) {
      const at = raw.indexOf(l.raw, cursor);
      if (at === -1) continue;
      links.push({ ...l, start: at, end: at + l.raw.length });
      cursor = at + l.raw.length;
    }
    out.push({ raw, line, endLine, links });
  }
  return out;
}

/** Split at `；` and `。` outside parentheses. Returns [start, end) spans. */
function clauseSpans(text: string): [number, number][] {
  const out: [number, number][] = [];
  let depth = 0, start = 0, tick = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '`') tick = !tick;
    if (tick) continue;
    if (c === '（' || c === '(') depth++;
    else if ((c === '）' || c === ')') && depth > 0) depth--;
    else if ((c === '；' || c === '。') && depth === 0) {
      out.push([start, i]);
      start = i + 1;
    }
  }
  if (start < text.length) out.push([start, text.length]);
  return out.filter(([a, b]) => text.slice(a, b).trim() !== '');
}

/** End (exclusive) of the full-width parenthetical opening at `open`, or -1. */
function closingParen(text: string, open: number): number {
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

/** Text with link destinations removed (`[t](u)` → `[t]`), for keyword tests. */
const withoutUrls = (s: string) => s.replace(/\]\([^)]*\)/g, ']');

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
   * The page is the export's rendered page of a switched stage (koine/0.3/A05/T02 D3): its 下一步 is the ledger's (the
   * renderer writes none) and is not read, nor are the exception sections, which stay on the pointer page.
   */
  rendered?: boolean;
  /**
   * The path the page's relative links resolve from; default its source's. A rendered page's is its status page's
   * (lib/ledger-view.ts pageForm: the links as the page writes them; inventory no 75).
   */
  base?: string;
}

/**
 * Parse one status page. `src` names the file at its commit (repo, path, sha); its path resolves
 * relative links and, when `opts` omits them, gives the project and stage.
 */
export function parseStatusPage(text: string, src: SourceRef, opts: StatusPageOptions = {}): StatusPage {
  const doc = parseMd(text);
  const at = (line?: number, endLine?: number, anchor?: string) => sourceRef(src.repo, src.sha, src.path, line, endLine, anchor);
  const diagnostics: Diagnostic[] = [];
  const meta = pageMeta(src.path);
  const project = opts.project ?? meta?.project;
  const stage = opts.stage ?? meta?.stage;
  if (!project) diagnostics.push(diag('warning', 'status-page-unknown', `cannot tell the project of ${src.path}`, at()));
  const proj = (project ?? 'build') as ProjectId;
  const version = stage ? `${proj}@${stage}` : undefined;

  // 更新时间 (bullet on project pages; a plain paragraph on WORKSPACE.md) and the frozen banner.
  let updated: Day | undefined, updatedLine: number | undefined, frozen: Day | undefined;
  for (let n = 1; n <= Math.min(doc.lines.length, 30); n++) {
    const l = doc.textOfLine(n);
    const u = /^(?:[-*]\s+)?更新时间：\s*(\d{4}-\d{2}-\d{2})/.exec(l);
    if (u && !updated) {
      updated = u[1];
      updatedLine = n;
    }
    const f = /^>\s*\*\*已(?:冻结|归档)（(\d{4}-\d{2}-\d{2})）/.exec(l);
    if (f && !frozen) frozen = f[1];
  }

  const page: StatusPageInfo = {
    path: src.path,
    project: proj,
    ...(stage ? { stage } : {}),
    ...(version ? { version } : {}),
    ...(doc.title ? { title: doc.title } : {}),
    ...(updated ? { updated, updatedLine } : {}),
    archived: meta?.archived ?? false,
    ...(frozen ? { frozen } : {}),
    sections: doc.headings.filter(h => h.depth === 2).map(h => ({ title: h.text, anchor: h.anchor, line: h.line })),
  };

  const ctx: PageCtx = { doc, src, base: opts.base ?? src.path, at, diagnostics, project: proj, stage, version, legacy: opts.legacy ?? false };
  const status = opts.pointer ? new Map<EntityId, StatusInfo>() : parseStatusTables(ctx);
  const result: StatusPage = {
    page, status, checkpoints: [], next: [], ownerDecisions: [], findings: [], samples: [],
    ...(updated ? { updated } : {}), diagnostics,
  };
  if (opts.registers === false) return result;
  if (!opts.rendered) result.checkpoints = parseCheckpoints(ctx);
  if (opts.pointer) {
    result.samples = parseSamples(ctx);
    return result;
  }
  const slots = parseSlotCount(ctx);
  if (slots !== undefined) {
    page.slots = slots.count;
    if (slots.decision || slots.day) page.slotsSet = { ...(slots.decision ? { decision: slots.decision } : {}), ...(slots.day ? { day: slots.day } : {}) };
  }
  if (!opts.rendered) result.next = parseNext(ctx);
  result.ownerDecisions = parseOwnerDecisions(ctx);
  const register = parseFindings(ctx);
  result.findings = register.findings;
  if (register.assigneeColumn !== undefined) page.assigneeColumn = register.assigneeColumn;
  if (!opts.rendered) result.samples = parseSamples(ctx);
  return result;
}

interface PageCtx {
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
}

/** The tables of `doc` (or of `within`) that are of one of `types`, bound (lib/spec.ts). */
function typed(ctx: PageCtx, types: string | readonly string[], within?: MdSection): { t: MdTable; b: BoundTable }[] {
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
function reportDrift(ctx: PageCtx, types: readonly string[]): void {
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
const cellOf = (b: BoundTable, row: MdRow, i: number) => (b.col(i) === -1 ? undefined : row.cells[b.col(i)]);
const plainOfCol = (b: BoundTable, row: MdRow, i: number) => (b.col(i) === -1 ? undefined : row.plain[b.col(i)]);

function rowWidth(ctx: PageCtx, t: MdTable, row: MdRow, what: string): boolean {
  if (row.cells.length === t.headers.length) return true;
  ctx.diagnostics.push(diag('warning', 'table-row-width',
    `${what} row has ${row.cells.length} cells, header has ${t.headers.length}`, ctx.at(row.line)));
  return row.cells.length >= t.headers.length;
}

function linkTargets(ctx: PageCtx, links: { url: string }[]): EntityId[] {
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
        diagnostics.push(diag('error', 'status-vocabulary', `${ident}: work state "${truncate(row.plain[work], 40)}" is not in the vocabulary`, at(row.line, undefined, anchor)));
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
        const q = /队列第 ?(\d+) ?位/.exec(noteRaw);
        if (q) info.queue = Number(q[1]);
        const events = findingEventsOf(noteRaw);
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

/** Finding events in a status note. */
function findingEventsOf(note: string): FindingEvent[] {
  const out: FindingEvent[] = [];
  for (const [a, b] of clauseSpans(note)) {
    const clause = note.slice(a, b);
    const suggested = /建议归本任务的发现：/.exec(clause);
    if (suggested) {
      for (const o of findingRefs(clause.slice(suggested.index))) for (const finding of o.ids) out.push({ finding, event: 'suggested' });
      continue;
    }
    for (const part of clause.split('，')) {
      const ev = /(新登记|已删去|改写)\s*$/.exec(part.trim());
      if (!ev) continue;
      const event = ev[1] === '新登记' ? 'registered' : ev[1] === '已删去' ? 'deleted' : 'rewritten';
      for (const o of findingRefs(part)) for (const finding of o.ids) out.push({ finding, event });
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
        tagged: false, tagCell, retracted: [], records: [], src: at(row.line, undefined, anchor),
      };
      if (tagPlain !== '未打' && tagPlain !== '' && tagPlain !== '—') {
        const segments = tagCell.split('；');
        segments.forEach((seg, i) => {
          const sha = /→\s*`?([0-9a-f]{7,40})`?/.exec(seg)?.[1];
          const tagObject = /标签对象\s*`?([0-9a-f]{7,40})`?/.exec(seg)?.[1];
          if (i === 0 || !/撤回|撤销|作废/.test(seg)) {
            if (cp.sha === undefined && sha) {
              cp.sha = sha;
              if (tagObject) cp.tagObject = tagObject;
            }
          } else {
            cp.retracted.push({ ...(sha ? { sha } : {}), ...(tagObject ? { tagObject } : {}), text: seg.trim() });
          }
        });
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
 * The budget of a 下一步 item ("预算 M，≤3 PR，用 0 个", "预算 S，krepi 1 个 PR"): the size, the first
 * "≤N PR" figure, else a plain "N 个 PR" outside parentheses, and "用 n". A batch budget
 * ("≤3 批（casxi-build，每批 1 个 PR，不计 PR 预算）", "1 批（只改 casxi-build）") sets no PR cap, as in
 * the plans (plans-util PR_CAP): its "每批 1 个 PR" is the size of a batch.
 */
export function parseNextBudget(body: string): { budget?: Budget; used?: number } {
  const m = /预算\s*(XL|[SML])(?![A-Za-z])([^\n]*)$/.exec(body);
  if (!m) return {};
  const raw = `${m[1]}${m[2]}`.replace(/[。.]\s*$/, '').trim();
  const budget: Budget = { raw, size: m[1] as Budget['size'] };
  const batches = /^[，；\s]*(?:krepi |casxi-build )?≤?\s*\d+\s*批/.test(m[2]);
  const le = batches ? null : /≤\s*(\d+)\s*(?:个\s*)?PR(?:（[^）]*）)?/.exec(raw);
  const outside = raw.replace(/（[^（）]*）/g, x => ' '.repeat(x.length));
  const plain = le || batches ? undefined : /(?:^|[，\s])(?<!每批\s*)(\d+)\s*(?:个\s*)?PR/.exec(outside);
  if (le) {
    budget.prLimit = Number(le[1]);
    budget.prLimitText = le[0];
  } else if (plain) {
    budget.prLimit = Number(plain[1]);
    budget.prLimitText = plain[0].replace(/^[，\s]+/, '');
  }
  const used = /用\s*(\d+)/.exec(raw);
  return { budget, ...(used ? { used: Number(used[1]) } : {}) };
}

function classifyActive(tags: string): boolean | undefined {
  const t = tags.replace(/`[^`]*`/g, 'X');
  if (/不在活动位|不占活动位|离开活动位|未满足|后进入活动位|后可执行|BLOCKED/.test(t)) return false;
  if (/(?:^|[，；])\s*活动\s*(?:[，；]|$)|在活动位|进入活动位/.test(t)) return true;
  return undefined;
}

function splitTags(tags: string): string[] {
  return clauseSpans(tags.replace(/，/g, '；')).map(([a, b]) => tags.slice(a, b).trim()).filter(s => s !== '');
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

function parseNext(ctx: PageCtx): NextItem[] {
  const { doc, at, diagnostics } = ctx;
  const section = doc.allSections().find(s => s.depth === 2 && /^(?:当前)?下一步$/.test(s.title));
  if (!section) return [];
  const out: NextItem[] = [];
  for (const item of doc.listItems(section)) {
    if (!item.ordered || item.depth !== 0) continue;
    const raw = item.raw;
    const m = /^`([^`]+)`/.exec(raw);
    const w = m ? parseWorkId(m[1]) : undefined;
    if (!m || !w || !w.isTask) {
      diagnostics.push(diag('info', 'next-item-unparsed', `下一步 item ${item.number ?? ''} does not start with a task id`, at(item.line, item.endLine, section.anchor)));
      continue;
    }
    let rest = raw.slice(m[0].length);
    let tagsRaw = '';
    if (rest.startsWith('（')) {
      const close = closingParen(rest, 0);
      if (close !== -1) {
        tagsRaw = rest.slice(1, close - 1);
        rest = rest.slice(close);
      }
    }
    const body = rest.replace(/^\s*[：:]\s*/, '');
    const tags = splitTags(tagsRaw);
    const q = /第 ?(\d+) ?位/.exec(tagsRaw);
    const active = classifyActive(tagsRaw);
    const started = tags.includes('已开工') ? true : tags.includes('未开工') ? false : undefined;
    const { budget, used } = parseNextBudget(body);
    out.push({
      task: w.id, ordinal: item.number ?? out.length + 1, raw, tags, tagsRaw, body,
      ...(active !== undefined ? { active } : {}),
      ...(started !== undefined ? { started } : {}),
      ...(q ? { queue: Number(q[1]) } : {}),
      ...(budget ? { budget } : {}),
      ...(used !== undefined ? { used } : {}),
      src: at(item.line, item.endLine, section.anchor),
    });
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

function parseOwnerDecisions(ctx: PageCtx): OwnerDecisionX[] {
  const { doc, at, diagnostics } = ctx;
  const out = new Map<string, OwnerDecisionX>();
  const add = (od: OwnerDecisionX) => {
    const prev = out.get(od.id);
    if (!prev) {
      out.set(od.id, od);
      return;
    }
    if (prev.stateSource === 'prose' && od.stateSource !== 'prose') {
      out.set(od.id, od);
    } else if (od.stateSource === 'prose' && prev.stateSource === 'prose') {
      mergeProseDecision(prev, od);
    } else if (od.stateSource !== 'prose') {
      diagnostics.push(diag('warning', 'od-duplicate', `${od.id} has more than one row; the first is kept`, od.src));
    }
  };
  const base = (number: string, src: SourceRef): Pick<OwnerDecisionX, 'id' | 'kind' | 'project' | 'number' | 'src'> =>
    ({ id: number, kind: 'owner-decision', project: ctx.project, number, src });

  // A table of ## 待负责人决定 (its ### 已决定 too) that is neither T12 nor T13 is not read.
  reportDrift(ctx, ['T12', 'T13']);
  // DD-159 (T12 and T13 of docs/governance/metadata.md, ADR-0078 decision 20): the two tables are read only in the
  // `## 待负责人决定` section, the open one (T12) outside its `### 已决定` and the decided one (T13) in it; a table of
  // either type elsewhere is not read and is an error on a current page (info on a page read as not current, which the
  // rule does not cover). A row's 编号 is a decision number of the spec's project key table (vocab decisionId) on a
  // current page, else the error od-bad-id; a page read as not current takes the older forms too (OD_ID, a warning).
  const odSection = doc.allSections().find(s => s.depth === 2 && s.title === '待负责人决定');
  const decidedSection = odSection && doc.allSections().find(s => s.depth === 3 && s.title === '已决定' && odSection.contains(s.line));
  const place = (t: MdTable): string | undefined => (!odSection?.contains(t.line) ? undefined : decidedSection?.contains(t.line) ? 'T13' : 'T12');
  const level = ctx.legacy ? 'info' : 'error';
  const inPlace = (type: 'T12' | 'T13') => typed(ctx, type).filter(({ t }) => {
    if (place(t) === type) return true;
    const where = type === 'T12' ? '## 待负责人决定, outside its ### 已决定' : '### 已决定 of ## 待负责人决定';
    const anchor = type === 'T12' ? 't12-状态页待负责人决定未决' : 't13-状态页已决定';
    diagnostics.push(diag(level, 'od-table-place', `a table of ${type} (${headerText(type)}) stands outside ${where}, where owner decisions are read; it is not read (DD-159, docs/governance/metadata.md#${anchor})`, at(t.line, undefined, t.section?.anchor)));
    return false;
  });
  const isNumber = (number: string) => (ctx.legacy ? OD_ID : vocab().decisionId).test(number);
  const badId = ctx.legacy ? 'warning' : 'error';
  // Open rows (T12: 编号, 待决定事项, 涉及的任务与判据, 推荐默认值与决定前的处理).
  for (const { t, b } of inPlace('T12')) {
    const anchor = t.section?.anchor;
    const concernsCol = b.col(2);
    const recCol = b.col(3);
    for (const row of t.rows) {
      if (!rowWidth(ctx, t, row, 'owner decision')) continue;
      const number = (plainOfCol(b, row, 0) ?? '').replace(/`/g, '').trim();
      if (!isNumber(number)) {
        diagnostics.push(diag(badId, 'od-bad-id', `owner decision id "${number}"`, at(row.line, undefined, anchor)));
        continue;
      }
      const question = cellOf(b, row, 1) ?? '';
      const concerns = concernsCol !== -1 ? row.cells[concernsCol] : '';
      const recommendation = recCol !== -1 ? row.cells[recCol] : undefined;
      add({
        ...base(number, at(row.line, undefined, anchor)),
        title: odTitle(plainOfCol(b, row, 1) ?? number),
        question, concerns, tasks: workIds(concerns),
        ...(recommendation !== undefined ? { recommendation } : {}),
        state: 'open', present: true, stateSource: 'table',
      });
    }
  }

  // `### 已决定` rows (T13: 编号, 决定日期, 结论, 记入).
  for (const { t, b } of inPlace('T13')) {
    const anchor = t.section?.anchor;
    for (const row of t.rows) {
      if (!rowWidth(ctx, t, row, 'decided owner decision')) continue;
      const number = (plainOfCol(b, row, 0) ?? '').replace(/`/g, '').trim();
      if (!isNumber(number)) {
        diagnostics.push(diag(badId, 'od-bad-id', `owner decision id "${number}"`, at(row.line, undefined, anchor)));
        continue;
      }
      const day = (plainOfCol(b, row, 1) ?? '').trim();
      const conclusion = cellOf(b, row, 2) ?? '';
      const recordCol = b.col(3);
      const decidedBy = uniq([
        ...scanRefs(conclusion, { bareNumbers: false }).filter(r => r.kind === 'adr').map(r => r.id),
        ...linkTargets(ctx, row.links.filter(l => recordCol === -1 || l.cell === recordCol)),
        ...(recordCol !== -1 ? scanRefs(row.cells[recordCol], { bareNumbers: false }).filter(r => r.kind === 'adr').map(r => r.id) : []),
      ]);
      if (!DAY.test(day)) diagnostics.push(diag('warning', 'od-bad-day', `${number}: 决定日期 "${day}"`, at(row.line, undefined, anchor)));
      add({
        ...base(number, at(row.line, undefined, anchor)),
        title: odTitle(plainOfCol(b, row, 2) ?? number),
        question: '', concerns: '', tasks: workIds(conclusion),
        state: 'decided', decidedBy, present: true, stateSource: 'decided-table',
        ...(DAY.test(day) ? { decidedDay: day } : {}),
        decidedText: conclusion,
      });
    }
  }

  // Decided items named only in the intro prose of 待负责人决定.
  const section = doc.allSections().find(s => s.depth === 2 && s.title === '待负责人决定');
  if (section) {
    for (const p of paragraphs(doc, section)) {
      for (const [a, b] of clauseSpans(p.raw)) {
        for (const od of decidedInClause(ctx, p, a, b, section.anchor)) add(od);
      }
    }
  }
  return [...out.values()];
}

/** Decided owner decisions in one clause [a, b) of a paragraph. */
function decidedInClause(ctx: PageCtx, p: Para, a: number, b: number, anchor: string): OwnerDecisionX[] {
  const clause = p.raw.slice(a, b);
  const occ = odRefs(clause);
  if (occ.length === 0) return [];
  // "待负责人决定", "尚未决定", "决定前" are not decisions.
  const keywordText = withoutUrls(clause).replace(/待(?:负责人)?决定|(?:尚)?未(?:作出)?(?:决定|定)|决定前/g, '');
  if (!/作出结论|决定|办完|已用|不进本表|删除|结案/.test(keywordText)) return [];

  // Titles: the parenthetical right after an id ("OD-K01（CI runner 与分支保护）").
  const titleSpans: [number, number][] = [];
  const decided: { id: string; title?: string }[] = [];
  for (const o of occ) {
    const before = clause.slice(0, o.start), after = clause.slice(o.end);
    if (/从\s*$/.test(before) && /^\s*起/.test(after)) continue;          // "编号从 OD-C02 起"
    let title: string | undefined;
    if (after.startsWith('（')) {
      const close = closingParen(clause, o.end);
      if (close !== -1) {
        titleSpans.push([o.end, close]);
        if (o.ids.length === 1) title = clause.slice(o.end + 1, close - 1);
      }
    }
    for (const id of o.ids) decided.push(title !== undefined ? { id, title } : { id });
  }
  if (decided.length === 0) return [];
  const inTitle = (s: number) => titleSpans.some(([x, y]) => s >= x && s < y);

  // ADRs (text and decision-file links) and other link targets outside the titles, in order.
  const adrs: { id: string; at: number }[] = [];
  for (const r of scanRefs(clause, { bareNumbers: false })) if (r.kind === 'adr' && !inTitle(r.start)) adrs.push({ id: r.id, at: r.start });
  const others: string[] = [];
  for (const l of p.links) {
    if (l.start < a || l.end > b || inTitle(l.start - a)) continue;
    const r = resolveLink(ctx.base, l.url);
    if (!r) continue;
    const id = targetId(r.path);
    if (id.startsWith('ADR-')) adrs.push({ id, at: l.start - a });
    else if (!id.startsWith('progress/projects/')) others.push(id);
  }
  const adrIds = uniq(adrs.sort((x, y) => x.at - y.at).map(x => x.id));
  const ids = uniq(decided.map(d => d.id));
  const paired = /分别/.test(clause) && adrIds.length === ids.length && ids.length > 1;
  // Several ADRs for several ODs, not paired: the page does not say which decided which.
  const listed = !paired && adrIds.length > 1 && ids.length > 1;
  const day = /(\d{4}-\d{2}-\d{2})/.exec(withoutUrls(clause).replace(/（[^）]*）/g, ''))?.[1];
  const seen = new Set<string>();
  const out: OwnerDecisionX[] = [];
  for (const d of decided) {
    if (seen.has(d.id)) continue;
    seen.add(d.id);
    const i = ids.indexOf(d.id);
    const decidedBy = uniq([...(paired ? [adrIds[i]] : adrIds), ...others]);
    out.push({
      id: d.id, kind: 'owner-decision', project: ctx.project, number: d.id,
      title: d.title ? truncate(d.title.replace(/`/g, ''), 60) : d.id,
      question: d.title ?? '', concerns: '', tasks: d.title ? workIds(d.title) : [],
      state: 'decided', decidedBy, present: false, stateSource: 'prose',
      ...(listed ? { listedAdrs: [...adrIds] } : {}),
      ...(day ? { decidedDay: day } : {}),
      decidedText: clause.trim(),
      src: ctx.at(p.line, p.endLine, anchor),
    });
  }
  return out;
}

// ---- findings

/**
 * Finding state written in prose at the start of 建议归属 (status.md §6; timeline.ts
 * proseFindingState applies the same rules to every page version). A cell that hands the finding
 * to the owner is awaiting-owner until it says the owner decided: "负责人（随 ADR-0024 审阅），…；
 * 已决定，取 (b)" (KD-33) is open, decided and waiting for its task.
 */
export function proseState(owner: string): FindingState | undefined {
  const s = owner.trim();
  if (/^已处置/.test(s)) return 'resolved';
  if (/^已纳入/.test(s)) return 'absorbed';
  if (/^已在.{0,120}?登记为\s*[A-Z]{2}-\d{2,3}/.test(s) || /^(?:已)?改归/.test(s)) return 'transferred';
  if (/^(?:本版|\d+\.\d+\s*)?不处理/.test(s)) return 'deferred';
  if (/^负责人(?:决定|（|；|在)/.test(s)) return /已决定|已由负责人决定/.test(s) ? 'open' : 'awaiting-owner';
  return undefined;
}

/** `同 KD-34` in 建议归属: the findings whose owner cell this one repeats. */
export function sameAsOf(ownerPlain: string): EntityId[] {
  return uniq([...ownerPlain.matchAll(/(?:^|[；，\s])同 ([A-Z]{2}-\d{2,3})/g)].map(m => m[1]));
}

/**
 * A finding whose 建议归属 is only "同 KD-34" (no state of its own: no 状态 column, no prose
 * state) has the state of the finding it repeats, when that one is on the same register and has
 * a state of its own (KD-35, KD-36 → KD-34's awaiting-owner). Mutates `findings`.
 */
export function inheritSameAs<F extends { id: string; state: FindingState; stateSource: string; sameAs?: string[]; stateFrom?: string }>(findings: F[]): void {
  const byId = new Map(findings.map(f => [f.id, f]));
  for (const f of findings) {
    if (f.stateSource !== 'none' || !f.sameAs?.length) continue;
    const seen = new Set([f.id]);
    let ref = byId.get(f.sameAs[0]);
    while (ref && ref.stateSource === 'none' && ref.sameAs?.length && !seen.has(ref.id)) {
      seen.add(ref.id);
      ref = byId.get(ref.sameAs[0]);
    }
    if (!ref || ref.stateSource === 'none' || ref.state === 'unknown' || seen.has(ref.id)) continue;
    f.state = ref.state;
    f.stateSource = 'prose';
    f.stateFrom = ref.id;
  }
}

export interface SourceHint { task?: string; record?: string }

/** Intro clauses that map finding ranges to their source ("UD-36–UD-41 是 `kosmo/0.1/F04/T02` 批 1 发现的（[记录](…)）"). */
function introSources(ctx: PageCtx, section: MdSection): Map<string, SourceHint> {
  const out = new Map<string, SourceHint>();
  for (const p of paragraphs(ctx.doc, section)) {
    for (const [a, b] of clauseSpans(p.raw)) {
      const clause = p.raw.slice(a, b);
      if (!/发现/.test(withoutUrls(clause))) continue;
      const occ = findingRefs(withoutUrls(clause));
      if (occ.length === 0) continue;
      const task = scanRefs(withoutUrls(clause), { bareNumbers: false }).find(r => r.kind === 'work' && parseWorkId(r.id)?.isTask)?.id;
      const record = p.links
        .filter(l => l.start >= a && l.end <= b)
        .map(l => resolveLink(ctx.base, l.url)?.path)
        .map(x => x && originalPath(x))
        .find(x => x?.startsWith('progress/history/'));
      if (!task && !record) continue;
      for (const o of occ) for (const id of o.ids) out.set(id, { ...(task ? { task } : {}), ...(record ? { record } : {}) });
    }
  }
  return out;
}

/**
 * The sources the `## 发现登记` intro of a status page gives for findings (introSources, the extractor's
 * one reading of it), for the importer's candidate table (koine/0.3/A05/T02 D1, inventory no 9:
 * 节导言写的来源照现有读法读出、标为取值来源). Empty without the section.
 */
export function findingIntroSources(text: string, src: SourceRef): Map<string, SourceHint> {
  const doc = parseMd(text);
  const at = (line?: number, endLine?: number, anchor?: string) => sourceRef(src.repo, src.sha, src.path, line, endLine, anchor);
  const meta = pageMeta(src.path);
  const ctx: PageCtx = { doc, src, base: src.path, at, diagnostics: [], project: (meta?.project ?? 'build') as ProjectId, legacy: false };
  const section = doc.allSections().find(s => s.depth === 2 && s.title === '发现登记');
  return section ? introSources(ctx, section) : new Map();
}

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

function parseFindings(ctx: PageCtx): { findings: FindingX[]; assigneeColumn?: boolean } {
  const { doc, at, diagnostics } = ctx;
  const out: FindingX[] = [];
  const seen = new Set<string>();
  const section = doc.allSections().find(s => s.depth === 2 && s.title === '发现登记');
  const hints = section ? introSources(ctx, section) : new Map<string, SourceHint>();
  let assigneeColumn: boolean | undefined;
  const v = vocab();
  // A table of the section whose header is not T14's is not read (the early registers are, on a page
  // that is not current: lib/legacy.ts).
  reportDrift(ctx, ['T14']);
  // T14: 编号, 日期, 状态, 来源, 发现, 建议归属, 承接任务 (the early registers of lib/legacy.ts lack some), only in the
  // `## 发现登记` section and its `### 已处置` (the spec's T14; 0.2's DD-169).
  for (const { t, b } of section ? typed(ctx, 'T14', section) : []) {
    const anchor = (section && section.contains(t.line) ? section.anchor : t.section?.anchor) ?? '';
    const resolvedTable = t.sectionPath.some(s => s === '已处置');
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
        const p = proseState(ownerPlain) ?? (resolvedTable ? 'resolved' : undefined);
        if (p) {
          state = p;
          stateSource = 'prose';
        }
      }

      const split = ownerTaskSplit(owner);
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
      const same = sameAsOf(ownerPlain);
      if (same.length > 0) f.sameAs = same;
      const moved = /登记为\s*([A-Z]{2}-\d{2,3})/.exec(ownerPlain);
      if (moved && state === 'transferred') f.transferredTo = moved[1];

      // Source: the 来源 column, else prose in 发现, else the section intro.
      const sourceRaw = sourceCol !== -1 ? row.cells[sourceCol] : undefined;
      if (sourceRaw !== undefined) {
        f.sourceText = sourceRaw;
        const task = scanRefs(sourceRaw, { bareNumbers: false }).find(r => r.kind === 'work')?.id;
        if (task) f.sourceTask = task;
        const pr = scanRefs(sourceRaw).find(r => r.kind === 'pr')?.id;
        if (pr) f.sourcePr = pr;
        const batch = /批\s*(\d+)/.exec(sourceRaw);
        if (batch) f.sourceBatch = Number(batch[1]);
      } else {
        const proseSrc = proseSource(text);
        if (proseSrc.task) f.sourceTask = proseSrc.task;
        if (proseSrc.batch !== undefined) f.sourceBatch = proseSrc.batch;
        if (proseSrc.pr) f.sourcePr = proseSrc.pr;
      }
      // Record: a link in the row whose slug names the source task, else the intro's record, else the
      // first link to an active project's history that is not dated after the finding (later links
      // are follow-ups added when the row was rewritten).
      const hint = hints.get(number);
      // The intro's task only fills in a source the row does not state: a 来源 cell naming a PR (the
      // register writes the PR when no task produced the row, casxi-build #362 item 7) stays the PR.
      if (!f.sourceTask && !f.sourcePr && hint?.task) f.sourceTask = hint.task;
      const linkCells = new Set([textCol, sourceCol].filter(i => i !== -1));
      const records = uniq(row.links.filter(l => linkCells.has(l.cell))
        .map(l => resolveLink(ctx.base, l.url)?.path)
        .filter((x): x is string => x !== undefined && activeDirs().test(x)));
      const slug = f.sourceTask ? taskSlug(f.sourceTask) : undefined;
      const bySlug = slug ? records.find(r => r.includes(`-${slug}-`) || r.endsWith(`-${slug}.md`)) : undefined;
      const dated = records.find(r => !f.day || (dayOfRecord(r) ?? '') <= f.day);
      const record = bySlug ?? hint?.record ?? dated;
      if (record) f.sourceRecord = record;
      out.push(f);
    }
  }
  inheritSameAs(out);
  return { findings: out, ...(assigneeColumn !== undefined ? { assigneeColumn } : {}) };
}

/** `f03-t00` for `kalyx/0.2/F03/T00` (history record slugs omit the stage). */
function taskSlug(id: string): string | undefined {
  const w = parseWorkId(id);
  return w?.isTask ? `${w.stream.toLowerCase()}${w.ms}-t${w.task}` : undefined;
}

/** Source task, batch and PR from the 发现 prose ("`kalyx/0.2/F03/T00` 开工时的发现", "PR #314 评审"). */
function proseSource(text: string): { task?: string; batch?: number; pr?: string } {
  const out: { task?: string; batch?: number; pr?: string } = {};
  const re = /`((?:krepi|kalyx|kosmo|kyto|koine|kyma)\/\d+\.\d+\/[A-Z]\d{2}\/T\d{2})`\s*([^`。；（）]{0,16}?)的?发现/g;
  let last: RegExpMatchArray | undefined;
  for (const m of text.matchAll(re)) last = m;
  if (last) {
    out.task = last[1];
    const b = /批\s*(\d+)/.exec(last[2]);
    if (b) out.batch = Number(b[1]);
  }
  const pr = /(?:(krepi|kalyx|kosmo|kyto|casxi-build)\s*)?PR\s*#(\d+)\s*(?:的)?评审/.exec(text);
  if (pr) out.pr = `${pr[1] ?? 'casxi-build'}#${pr[2]}`;
  return out;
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
function isProjectKey(key: string | undefined): key is ProjectId {
  return key !== undefined && (vocab().projects as readonly string[]).includes(key);
}

function projectKey(displayName: string): ProjectId | undefined {
  const m = /·\s*(\S+)\s*$/.exec(displayName) ?? /^(\S+)$/.exec(displayName.trim());
  const key = m?.[1].toLowerCase();
  return isProjectKey(key) ? key : undefined;
}

/**
 * Parse progress/README.md (any version): project overview rows, frozen/archived paragraphs, R stages.
 * `legacy`: a version in history, read with the old headers of lib/legacy.ts too. `switched`: the projects
 * switched to the ledger (the effectivity table), whose 工作状态 `见台账` is not a vocabulary error; it changes
 * the diagnostics only, not the projects read, so the readers that take only the rows' status pages (the gate's
 * rules, the ledger's plan and its importer) pass none.
 */
export function parseProgressReadme(text: string, src: SourceRef, legacy = false, switched: ReadonlySet<string> = new Set()): ProgressReadme {
  const doc = parseMd(text);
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
      if (!rowWidth(pctx, projectTable, row, 'project')) continue;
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
      // Another project's `见台账` is not in the vocabulary, and the stage checks give it as readme-state-value too
      // (sources/stage-pages.ts checkOverview): two diagnostics of one problem, of the kind 0.3's DD-226 lists.
      const fromLedger = switched.has(key) && (plainOfCol(pb, row, 2) ?? '').trim() === STATE_FROM_LEDGER;
      if (inProgress && !wt && !fromLedger) diagnostics.push(diag('error', 'status-vocabulary', `${displayName}: work state "${plainOfCol(pb, row, 2)}" is not in the vocabulary`, rsrc));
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
  } else {
    diagnostics.push(diag('info', 'readme-no-project-table', 'progress/README.md has no project table', at()));
  }

  // Paragraphs: "casxi · System 于 2026-11-03 冻结，重新立项为 krepi（[ADR-0017](…)）…",
  // "casξ · kyma 于 2026-11-10 并入 kyto 并归档（[ADR-0036](…)）…", "kamp、krino 与 kyklo 按 [ADR-0029](…) 建仓，三者没有计划与进度页".
  for (const n of doc.root.children) {
    if (n.type !== 'paragraph' || !n.position) continue;
    const plain = plainOf(n as Nodes).replace(/\s+/g, ' ').trim();
    const line = n.position.start.line, endLine = n.position.end.line;
    const psrc = at(line, endLine, doc.sectionAt(line)?.anchor);
    const links = linkTargets(pctx, doc.links({ line, endLine }));
    const fm = /^(?:casξ|casxi) · (\S+) 于 (\d{4}-\d{2}-\d{2}) (冻结|并入 ([a-z]+) 并归档)/.exec(plain);
    if (fm) {
      const key = projectKey(fm[1]);
      if (!key) {
        diagnostics.push(diag('warning', 'readme-unknown-project', `project "${fm[1]}" is not a known project key`, psrc));
        continue;
      }
      const archived = fm[3] !== '冻结';
      const successorText = archived ? fm[4] : (/重新立项为 ([a-z]+)/.exec(plain)?.[1] ?? /在 ([a-z]+) 从地基重建/.exec(plain)?.[1]);
      const successor = isProjectKey(successorText) ? successorText : undefined;
      const adr = /ADR-(\d{4})/.exec(plain)?.[1];
      const frozen = { day: fm[2], ...(adr ? { adr: `ADR-${adr}` } : {}), ...(successor ? { successor } : {}) };
      const prev = projects.get(key);
      const displayName = `${plain.startsWith('casξ') ? 'casξ' : 'casxi'} · ${fm[1]}`;
      projects.set(key, {
        ...(prev ?? { project: key, displayName, links: [], src: psrc }),
        state: archived ? 'archived' : 'frozen',
        frozen,
        links: uniq([...(prev?.links ?? []), ...links]),
      });
      continue;
    }
    const ro = /((?:[a-z]+、)*[a-z]+(?: 与 [a-z]+)?) 按 ADR-(\d{4}) 建仓[^。]*没有计划与进度页/.exec(plain);
    if (ro) {
      for (const name of ro[1].split(/、| 与 /)) {
        const key = projectKey(name);
        if (!key || projects.has(key)) continue;
        projects.set(key, { project: key, displayName: name, state: 'repo-only', links: [`ADR-${ro[2]}`], src: psrc });
      }
    }
  }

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

/** Read every status page, archived status page and progress/README.md at `ctx.buildHead`. */
/** The export's seq (T57, T61) and pending disposition (T61) on the decisions and findings of a rendered page. */
function markLedger(res: StatusPage, stage: LedgerStage): void {
  for (const f of res.findings) {
    const row = stage.findings?.get(f.id);
    f.ledger = { ...(row?.seq !== undefined ? { seq: row.seq } : {}), ...(row?.pending ? { pending: row.pending } : {}) };
  }
  for (const od of res.ownerDecisions) {
    const seq = stage.decisions?.get(od.id);
    od.ledger = seq !== undefined ? { seq } : {};
  }
}

export async function extractStatus(ctx: ExtractCtx): Promise<StatusPart> {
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
  const switched = new Set(ledger.switched.keys());
  const overview = readme === undefined ? undefined : parseProgressReadme(readme, ctx.src(readmePath), false, switched);
  const current = new Map((overview?.projects ?? []).flatMap(p => (p.statusPage ? [[p.project, p.statusPage] as const] : [])));
  const isCurrent = (path: string, project: ProjectId) => {
    const page = current.get(project);
    if (page === undefined) return true;
    const stem = page.slice(0, -'.md'.length);
    return path === page || (path.startsWith(`${stem}-`) && /^[a-z]\d{2}\.md$/.test(path.slice(stem.length + 1)));
  };

  // A switched project's current stage (the ledger effectivity table, koine/0.3/A05/T02 D3): its status pages are
  // pointer pages, read only for the exception sections that stay on them; the seven sections come from the rendered
  // page of the export, read after the pages (its rows, decisions and findings carry the export's commit and seq). The
  // stage read beside a new one the export has not written is read so too (stageReads; koine/0.3/A04/T03 D3), for its
  // tasks' states and the definitions of its decisions and findings: what the reading says of its page is not reported
  // (koine/0.3/A04/T07 D2). The other stages the project left are sources/closed-stages.ts's.
  const pages: { text: string; src: SourceRef; opts: StatusPageOptions; stage?: LedgerStage }[] = [];
  for (const path of await ctx.snap.listMarkdown('progress/projects/')) {
    const meta = pageMeta(path);
    if (!meta) {
      out.diagnostics.push(diag('info', 'status-page-skipped', `${path} is not a <project>-<x.y>.md status page`, ctx.src(path)));
      continue;
    }
    const text = await ctx.snap.readText(path);
    if (text === undefined) continue;
    const pointer = pointerOf(ledger, meta.project, meta.stage) !== undefined;
    // A milestone page of a split stage status page (ADR-0066) holds task rows; the registers are on the index page.
    pages.push({ text, src: ctx.src(path), opts: { ...meta, registers: meta.milestone === undefined, legacy: !isCurrent(path, meta.project), ...(pointer ? { pointer } : {}) } });
  }
  for (const s of stageReads(ledger)) {
    if (s.page === undefined) continue;
    pages.push({ text: s.page, src: ledgerSrc(ledger, ctx.build.key, renderedPage(s.project, s.stage)), opts: { project: s.project, stage: s.stage, rendered: true, base: statusPagePath(s.project, s.stage) }, stage: s });
  }
  /** The rendered pages read beside a new stage, whose diagnostics are left out. */
  const beside = new Set<string>();
  for (const { text, src, opts, stage } of pages) {
    const said = out.diagnostics.length;
    const res = parseStatusPage(text, src, opts);
    if (stage) markLedger(res, stage);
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

  // After every page: a task's status row may be on a milestone page of the page that names it (ADR-0066).
  for (const n of out.nextItems) {
    if (!out.status[n.task] && !(n.src && beside.has(n.src.path))) out.diagnostics.push(diag('warning', 'next-unknown-task', `下一步 names ${n.task}, which has no status row`, n.src));
  }

  for (const path of await ctx.snap.listMarkdownByOriginalPath('progress/archive/')) {
    const meta = pageMeta(path);
    if (!meta) continue;
    const text = await ctx.snap.readText(path);
    if (text === undefined) continue;
    const res = parseStatusPage(text, ctx.src(path), { ...meta, registers: false, legacy: true });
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
