// History records (progress/history/**) and proposals (docs/proposals/*.md), archived ones included
// (lib/archive.ts).
//
// `parseRecord(path, text, ctx)` reads one record as committed at any casxi-build commit and returns
// a HistoryRecord with a confidence per field (formats: casxi-atlas-survey history.md §1–§2, koine's
// docs/governance/metadata.md#历史记录). `extractRecords(ctx)` reads every record at the head, fills the
// fields that need neighbouring records (`inferRecordSeries`: batch numbers of the early krepi
// closes, unchecked streaks), joins git (`attachRecordGit`: the casxi-build PR that added each
// record and later amendments; `reconcileMerges`: the merge commits of each record's own PRs),
// checks the artifacts against the component repositories (extractor/artifacts.ts) and adds the
// proposals as Doc entities with derived metadata.
//
// Front matter is preferred when present (`fromFrontMatter`, confidence 'front-matter'); every
// other field is derived from the H1, the header bullets, the criteria line and fixed phrases. The
// kinds and keys the front matter may have are those of the page's tables at the commit read
// (lib/metadata.ts); without the page they are not checked. Drift is reported as diagnostics,
// never thrown.

import { posix } from 'node:path';
import { normRepo, scanRefs } from '../../shared/ids.ts';
import type {
  Artifact, ContextEntry, Day, Diagnostic, Doc, EntityId, HistoryRecord, Md, ProjectId, ProposalInfo, RecordKind, RecordReview, Result,
} from '../../shared/model.ts';
import { ARCHIVE_DIR, isArchiveMove, isPureArchiveMove, originalPath } from '../lib/archive.ts';
import { BUILD, diag, emptyPart, firstParentHistory, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import type { GitCommit } from '../lib/git.ts';
import { DELETED_REPOS } from '../lib/repos.ts';
import { parseMd, plainText, type MdDoc, type MdHeading } from '../../parse/md.ts';
import { batchKinds, enumerated, readMetadataRules, type MetadataRules } from '../lib/metadata.ts';
import { alternation, projectNames, projectPattern } from '../lib/projects.ts';
import { tableSpec } from '../lib/spec.ts';
import { vocab } from '../lib/vocab.ts';
import { githubRefs, maskUrls, parseDoc, resolveDocLink } from './docs.ts';
import { CHECKED_LINE, UNCHECKED_LINE } from './front-matter.ts';
import { checkRecordArtifacts, confirmCandidates, gitArtifacts } from '../artifacts.ts';
import { SPEC_GATE_FROM } from '../spec-gate.ts';

// ---- types ----

export type Confidence = HistoryRecord['confidence'];

export type RecordField =
  | 'kind' | 'date' | 'task' | 'tasks' | 'batch' | 'criteria' | 'progress' | 'closes' | 'prs' | 'merges'
  | 'artifacts' | 'adrs' | 'findings' | 'resolves' | 'baseline' | 'denominators'
  | 'projects' | 'tag' | 'commit' | 'sample' | 'event';

/** Facts about a record that HistoryRecord has no field for (see model_requests). */
export interface RecordExtra {
  /** Date in the file name (absent for the undated ledgers). */
  fileDay?: Day;
  /** File name without the date and `.md`. */
  slug?: string;
  /** First clause of the `性质` / `类型` header bullet (plain text). */
  nature?: string;
  /** Line of the TS-09 criteria line and what it says. */
  criteriaLine?: number;
  criteriaState?: 'checked' | 'unchecked' | 'unchecked-uncounted';
  /** founding / instantiation: projects founded or instantiated. */
  projects?: ProjectId[];
  /** checkpoint: `<repo>@<tag>` and the tagged commit. */
  tag?: string;
  commit?: EntityId;
  /** sample: the model as written and the event. */
  sample?: string;
  event?: 'ordered' | 'arrived' | 'unboxed';
  /** casxi-build commit that added the file (full SHA; also set for direct commits without a PR). */
  addedCommit?: string;
  /** Criteria ticks the record states outside its TS-09 criteria line (see `StatedTick`). */
  ticks?: StatedTick[];
  /** Records about several tasks: the task of the section that registers each finding. */
  findingTasks?: Record<EntityId, EntityId>;
  /** The casxi-build PR that adds the record carries its work ("本 PR 中的 ADR-0038"); see `attachRecordGit`. */
  selfPr?: true;
  /** The entries of the front matter `context` key (start records). */
  context?: ContextEntry[];
}

/**
 * A criteria tick stated outside the TS-09 criteria line:
 * - 'section-line': a tick line under a task's heading of a record about several tasks
 *   ("## krepi/0.1/F01/T00" … "ADR PR 勾选：D3、D4、D5。"), or another tick line of the record (high);
 * - 'start-results': a start record's "开工时已取得的结果" items ("- **D2**：…") (medium);
 * - 'line-note': "（D2–D5 已在开工记录中取得）", "D2–D5 在开工时已取得": ticked in the task's start
 *   record, as this record says (`in: 'start'`) (medium);
 * - 'close-summary': a closing record's "（D1–D6 均已勾选）", "D1–D4 至此全部勾选" (low; the join uses
 *   it only for criteria no other record ticks).
 */
export interface StatedTick {
  task: EntityId;
  keys: string[];
  line: number;
  /** Where the tick was made: in this record, or in the task's start record (as this record says). */
  in: 'this' | 'start';
  from: 'section-line' | 'start-results' | 'line-note' | 'close-summary';
  confidence: Confidence;
}

export interface ParsedRecord extends HistoryRecord {
  extra: RecordExtra;
  fieldConfidence: Partial<Record<RecordField, Confidence>>;
}

export interface RecordOptions {
  /** casxi-build paths at the commit (artifact repository detection). */
  paths?: ReadonlySet<string>;
  /** Git-derived hints for the repository of PR numbers (see `prHints`). */
  prs?: PrHints;
  /** Component repositories at their heads (relative artifact paths; see `RecordReader.resolvePaths`). */
  trees?: Readonly<Record<string, RepoTree>>;
  /** The front matter kinds and keys (lib/metadata.ts); without them the keys are not checked. */
  rules?: MetadataRules;
  /**
   * Read the text only: the front matter is not applied, every field is the text's reading (the
   * inferred side of the diff list, extractor/diff-list.ts; koine/0.3/A02/T00 D3). Off by default.
   */
  prose?: boolean;
}

/** The files and directories of a repository at one commit. */
export interface RepoTree {
  /** A file path, or a directory with or without the trailing `/`. */
  has(path: string): boolean;
  /** Names at the top level. */
  roots: ReadonlySet<string>;
}

/** A RepoTree of file paths (directories are their prefixes). */
export function repoTree(files: Iterable<string>): RepoTree {
  const set = new Set<string>();
  const dirs = new Set<string>();
  const roots = new Set<string>();
  for (const f of files) {
    set.add(f);
    const parts = f.split('/');
    roots.add(parts[0]);
    for (let i = 1; i < parts.length; i++) dirs.add(`${parts.slice(0, i).join('/')}/`);
  }
  return { has: p => (p.endsWith('/') ? dirs.has(p) : set.has(p) || dirs.has(`${p}/`)), roots };
}

/**
 * A path a record's criterion text names without saying the work made it ("三仓共用同一份
 * `xtask/src/workflows.rs`", "内核工作区 `kernel/`"), or a top-level directory: an artifact once git
 * shows that one of the record's own merges changed it (`confirmCandidates`).
 */
export interface ArtifactCandidate {
  path: string;
  /** The repository the clause names, else the record's component. */
  repos: string[];
  /** "三仓", "各仓": the same path in every repository the record merged into. */
  everyRepo?: true;
  line: number;
}

/**
 * Hints for PR numbers whose repository the text does not settle. `buildFloor`: the lowest
 * casxi-build PR that added a record to the record's directory; a bare `#N` below it in a component
 * record is the component's PR (casxi-build numbers had passed it before the project started).
 * `maxMerged`: the highest merged PR per repository; a component PR far beyond it (more than
 * twice + 10) that is at or above the floor is a casxi-build PR written with the session's name
 * ("kalyx #321" for the kalyx session's casxi-build PR).
 */
export interface PrHints {
  buildFloor?: number;
  maxMerged?: Readonly<Record<string, number>>;
}

export interface RecordResult {
  /** Undefined when `path` is not a history record. */
  record?: ParsedRecord;
  diagnostics: Diagnostic[];
  /** Paths only git can confirm as artifacts (see ArtifactCandidate). */
  candidates?: ArtifactCandidate[];
}

/**
 * The members of the model's RecordKind (the compiler keeps them equal to the type): the kinds a
 * record can be read as. Which kinds front matter may name is the page's (MetadataRules.recordKinds,
 * docs/governance/metadata.md T22); a kind the model has no member for is read as derived. `single`
 * (an S task's single record, ADR-0083) is read from the front matter's `kind` only: no title rule
 * derives it (detectKind; 共用判据 AT, koine/0.3/A03/T00 inventory no 28).
 */
const RECORD_KIND_MEMBERS = {
  start: true, batch: true, close: true, stop: true, decision: true, 'plan-change': true, single: true, 'owner-pause': true, founding: true,
  instantiation: true, checkpoint: true, sample: true, maintenance: true, review: true, reply: true, directive: true, ledger: true,
  evidence: true,
} satisfies Record<RecordKind, true>;
const KIND_SET = new Set<string>(Object.keys(RECORD_KIND_MEMBERS));
/** Kinds read from the front matter's `kind` only, which no title rule derives (`single`, ADR-0083; 共用判据 AT). */
const HEAD_ONLY_KINDS = new Set<string>(['single']);
/** Kinds the extractor derives itself (a ledger page, an evidence file); never front matter values. */
const DERIVED_KINDS = new Set<RecordKind>(['ledger', 'evidence']);
/** Kinds about one task's execution (the task comes from the H1 or the header). */
const TASK_KINDS = new Set<RecordKind>(['start', 'batch', 'close', 'stop', 'decision', 'single', 'directive', 'review']);

// ---- paths ----

const HISTORY_PATH = /^progress\/history\/(?:([^/]+)\/)?([^/]+)\.md$/;
const DATED = /^(\d{4}-\d{2}-\d{2})-([a-z0-9][a-z0-9.-]*)$/;
const TASK_SLUG = /^([a-z])(\d{2})-t(\d{2})(?:-(.+))?$/;
const MILESTONE_SLUG = /^([a-z])(\d{2})-(?!t\d{2}(?:-|$))/;
/** The directories of the records of the new writing: the staged projects' (the founded ones and kyma, lib/projects.ts). */
const isNewDir = (dir: string) => projectNames().staged.includes(dir);
const LEGACY_DIRS = new Set(['system', 'cas']);
/** Whether `name` is a repository key PR and commit ids may name (the spec's repository key table). */
const isRepoKey = (name: string) => vocab().ids.repos.includes(name);
/** The projects whose repository key is not their project key (koine is casxi-build transferred, ADR-0054). */
const PROJECT_REPO_ALIAS: Readonly<Record<string, string>> = { koine: BUILD, system: 'casxi-system', cas: 'casxi-cas', build: BUILD };
/** The repository of a project of the key table (lib/projects.ts): the repository key of its name but PROJECT_REPO_ALIAS. */
export const projectRepo = (project: string): string | undefined =>
  (projectNames().all.includes(project) ? PROJECT_REPO_ALIAS[project] ?? project : undefined);

export interface RecordPath {
  dir: string;              // '' for progress/history/linear.md
  name: string;             // file name without .md
  fileDay?: Day;
  slug?: string;
  project: ProjectId;
}

/** Directory, name and project of a history record's path (by its original path, lib/archive.ts). */
export function recordPathInfo(path: string): RecordPath | undefined {
  const m = HISTORY_PATH.exec(originalPath(path));
  if (!m) return undefined;
  const dir = m[1] ?? '';
  const name = m[2];
  const d = DATED.exec(name);
  const project: ProjectId = isNewDir(dir) || LEGACY_DIRS.has(dir) ? dir : 'build';
  return { dir, name, project, ...(d ? { fileDay: d[1], slug: d[2] } : {}) };
}

// ---- small text helpers ----

const NB = '(?<![0-9A-Za-z_])';
const NA = '(?![0-9A-Za-z_])';
const uniq = <T>(xs: T[]): T[] => [...new Set(xs)];

/** Work ids (tasks and milestones, ranges expanded) in text, in order of appearance. */
function workIdsIn(text: string): EntityId[] {
  return uniq(scanRefs(text, { bareNumbers: false }).filter(r => r.kind === 'work').map(r => r.id));
}

/**
 * A clause saying the record leaves a named task alone: "不开工任何任务（`kyto/0.1/H00/T00` …也不开工",
 * "`krepi/0.1/F00/T00` 的 COMPLETE 不重开", "不改任何任务行". A planning record names such tasks
 * only to exclude them; they are not the record's tasks.
 */
const LEAVES_ALONE = /不开工|不重开|不重新开|不关闭|不改动?|不涉及|不属于?|不影响|无关/;

/** 性质 "规划记录" / "决策与规划记录": a record about the plan, not about one task's execution. */
export const isPlanning = (nature: string | undefined): boolean => /规划记录/.test(nature ?? '');

/** Work ids in `text` (in order) outside the clauses (`。；，`) that say the record leaves them alone. */
export function affirmedWorkIds(text: string): EntityId[] {
  const out: EntityId[] = [];
  for (const clause of text.split(/[。；;，,]/)) {
    if (LEAVES_ALONE.test(clause)) continue;
    out.push(...workIdsIn(clause));
  }
  return uniq(out);
}

/** "D1–D4、D6" → ["D1", "D2", "D3", "D4", "D6"]. */
export function expandCriteria(list: string): string[] {
  const out: string[] = [];
  for (const part of list.split(/\s*[、,，]\s*/)) {
    const m = /^D(\d+)(?:\s*[–-]\s*D?(\d+))?$/.exec(part.trim());
    if (!m) continue;
    const a = Number(m[1]), b = m[2] !== undefined ? Number(m[2]) : a;
    for (let i = a; i <= b && i - a < 50; i++) out.push(`D${i}`);
  }
  return uniq(out);
}

const CJK_DIGIT: Record<string, number> = { 〇: 0, 零: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

/** Chinese numeral below 1000 ("二十二" → 22, "十" → 10, "一百零五" → 105); undefined if malformed. */
export function cjkNumber(s: string): number | undefined {
  if (s === '') return undefined;
  let total = 0, digit = -1;
  for (const ch of s) {
    if (ch in CJK_DIGIT) {
      digit = CJK_DIGIT[ch];
    } else if (ch === '十' || ch === '百') {
      const unit = ch === '十' ? 10 : 100;
      total += (digit < 0 ? 1 : digit) * unit;
      digit = -1;
    } else {
      return undefined;
    }
  }
  return total + (digit < 0 ? 0 : digit);
}

/** Remove full-width and ASCII parentheticals (nested ones too). */
function stripParens(s: string): string {
  let prev = '';
  let out = s;
  while (out !== prev) {
    prev = out;
    out = out.replace(/（[^（）]*）/g, '').replace(/\([^()]*\)/g, '');
  }
  return out;
}

const REPO_WORD = /(?<![0-9A-Za-z_/@.-])(casxi-build|casxi-cas|casxi-system|krepi|kalyx|kosmo|kyto|kyma|kamp|krino|kyklo|ktema)(?![0-9A-Za-z_/@-])|本仓库/g;

/**
 * Last repository named in the clause of `text` that ends at `at` (clauses end at `。`/`；`).
 * "本仓库" (this repository) in a record is casxi-build, where the records live.
 */
function clauseRepo(text: string, at: number): string | undefined {
  const start = Math.max(text.lastIndexOf('。', at - 1), text.lastIndexOf('；', at - 1)) + 1;
  let found: string | undefined;
  for (const m of text.slice(start, at).matchAll(REPO_WORD)) found = m[1] ?? BUILD;
  return found;
}

/** Text right before a bare `#N` that makes it a queue position: "位次为 #50", "队列 #8", "`…/F03/T07`（#16）". */
const QUEUE_BEFORE = /(?:位次|队列)(?:为|是|中)?(?:第)?\s*$|[A-Z]\d{2}\/T\d{2}`?\s*（\s*$/;

const LIST_ITEM = /^(\s*)(?:[-*+]|\d{1,3}[.)])\s+(.*)$/;

/** Whether a kind is a numbered batch of its task (Batch.kind): the kinds with a `batch` key (lib/metadata.ts batchKinds). */
const isBatchKind = (kind: string) => batchKinds().has(kind);

/**
 * Labels of the items that state what a batch delivered: "交付", "交付（批 1）", "合并", "仓库/提交",
 * "批 2", "D6（批 2）", "D5 的后半", "实现 PR", "krepi PR".
 */
const DELIVERY_LABEL = /^(?:交付(?:物|位置)?|合并|仓库\s*\/\s*提交|提交|(?:实现|[a-z-]+)\s*PR|批\s*\d+|D\d+(?:\s*[–、]\s*D\d+)*(?:\s*的[前后]半)?)(?:\s*（[^）]*）)?$/;

/**
 * End of the sentence that starts at `from`: the first `。` (or `；`) outside parentheses and
 * backticks, else the end of the line.
 */
function sentenceEnd(text: string, from: number): number {
  let depth = 0;
  let code = false;
  for (let i = from; i < text.length; i++) {
    const ch = text[i];
    if (ch === '`') code = !code;
    if (code) continue;
    if (ch === '（' || ch === '(') depth++;
    else if ((ch === '）' || ch === ')') && depth > 0) depth--;
    else if (depth === 0 && (ch === '。' || ch === '；')) return i;
  }
  return text.length;
}

/**
 * Words that make a PR in a delivery sentence a mention rather than the batch's PR: "#320 的合并"
 * (a baseline), "基于 …", "变基到 …", "在 … 合并后", "期间合入", "见 …", "依据 …", "同 …".
 */
const MENTION_BEFORE = /(?:基于|变基|期间|依据|参照|对照|沿用|同期|同(?=\s*(?:[a-z-]+\s*)?(?:PR\s*)?#)|见|在)[^，,；。]*$/;
const MENTION_AFTER = /^[^，,；。（(]*?(?:的合并|合并后|合入后|之后|以后|之前|中的|所在|的批|的开工)/;

/**
 * The words of the innermost full-width or ASCII parenthetical still open at `col`: its text up to
 * `col` without the parentheticals nested in it (either width closes either), else undefined. A
 * link's destination ("[#537](…)") is not a parenthetical, and parentheses in inline code
 * ("`[0, 0x4000)`") do not count.
 */
function openParenText(text: string, col: number): string | undefined {
  const plain = text.slice(0, col).replace(/`[^`]*`/g, m => ' '.repeat(m.length));
  let depth = 0;
  let own = '';
  for (let i = col - 1; i >= 0; i--) {
    const ch = plain[i];
    if (ch === '）' || ch === ')') depth++;
    else if (ch === '（' || ch === '(') {
      if (depth > 0) depth--;
      else if (!(ch === '(' && plain[i - 1] === ']')) return own;
    } else if (depth === 0) own = text[i] + own;
  }
  return undefined;
}

/**
 * Whether the PR at [col, end) of `text` sits in a clause that only mentions it (see the words
 * above), explains a commit ("合入 main `08f863e`（krepi #27）") or is another task's ("krepi #21
 * （`krepi/0.1/F00/T06` 批 1）"). `own` is the record's task.
 */
function mentionClause(text: string, col: number, end: number, own?: EntityId): boolean {
  const after = text.slice(end);
  const paren = /^\s*（([^（）]*)）/.exec(after);
  if (paren && workIdsIn(paren[1]).some(id => id !== own)) return true;
  if (/`[0-9a-f]{7,40}`\s*[（(]\s*$/.test(text.slice(0, col).replace(/(?:[a-z-]+\s*)?(?:PR\s*)?$/, ''))) return true;
  const start = Math.max(text.lastIndexOf('，', col - 1), text.lastIndexOf(',', col - 1), text.lastIndexOf('；', col - 1), text.lastIndexOf('。', col - 1), text.lastIndexOf('：', col - 1)) + 1;
  // "（期间合入了 #325、#326）", "（开工记录随 #315 合入）": a parenthetical that names a PR after some
  // words of its own explains the text before it, also after a parenthetical nested in it ("（分支 …，自
  // main@`8e98234`（koine#537）开出；之后合并的 koine#538 …）"); "（#36、#37）" and
  // "（#36（实现）、#37（测试））" list the PRs themselves.
  if (/[一-鿿]/.test(openParenText(text, col) ?? '')) return true;
  return MENTION_BEFORE.test(text.slice(start, col)) || MENTION_AFTER.test(paren ? after.slice(paren[0].length) : after);
}

/**
 * The record says the PR that adds it carries its work: "本 PR 中的 ADR-0038", "随本 PR 办理",
 * "随本记录在同一个 PR 中合入", "也在这个 PR 中提交", "本记录所在的 casxi-build PR", "PR 1 个（本记录…）".
 */
const SELF_PR = /本\s*PR\s*(?:中|内|的|提交|合入|交付|办理)|随本\s*(?:PR|记录)|与本记录在同一个\s*PR|(?:在|也在)这个\s*PR\s*中(?:提交|合入)|本记录所在的\s*(?:casxi-build\s*)?PR/;

/** Label of a list item's first line (`- 基线：…`, `- **性质**：…`), plain, or undefined. */
function itemLabel(content: string): { label: string; rest: string } | undefined {
  const m = /^(?:\*\*)?([^：*`[\]]{1,24}?)(?:\*\*)?：(?:\*\*)?\s*(.*)$/.exec(content);
  return m ? { label: m[1].trim(), rest: m[2] } : undefined;
}

// ---- the criteria line (TS-09) ----

// The grammar of docs/governance/metadata.md#批次记录, as the front matter checks read it (koine/0.3/A01/T00
// D4; 0.2's DD-169): a line that does not follow it is the error record-criteria-line there.
const UNCHECKED_ANY = /^本批未勾选/;

export interface CriteriaLine {
  line: number;
  text: string;
  /** Before the H1 (krepi closes and some batches) rather than after it. */
  atTop: boolean;
  checked: string[];
  unchecked?: number;
  uncounted?: boolean;
  closes: boolean;
  /** Free prose after the grammar (counter progress), plus the paragraph after the H1 when atTop. */
  prose: string;
}

/**
 * The criteria line: the first non-blank body line, or the first non-blank line after a leading H1
 * (line 1 or line 3 of a record without front matter).
 */
export function findCriteriaLine(lines: readonly string[], bodyLine = 1): CriteriaLine | undefined {
  let h1Line = 0;
  for (let n = bodyLine; n <= lines.length; n++) {
    const t = lines[n - 1].trim();
    if (t === '') continue;
    if (!h1Line && /^# /.test(t)) {
      h1Line = n;
      continue;
    }
    if (!/^本批(?:未)?勾选/.test(t)) return undefined;
    const atTop = h1Line === 0;
    let prose = '';
    let checked: string[] = [];
    let unchecked: number | undefined;
    let uncounted = false;
    const c = CHECKED_LINE.exec(t);
    const u = UNCHECKED_LINE.exec(t);
    if (c) {
      checked = expandCriteria(c[1]);
      prose = t.slice(c[0].length);
    } else if (u) {
      unchecked = Number(u[1]);
      prose = t.slice(u[0].length);
    } else if (UNCHECKED_ANY.test(t)) {
      uncounted = true;
      prose = t.replace(/^本批未勾选(?:判据)?/, '');
    }
    if (atTop) {
      // The paragraph right after the H1 continues the line (krepi: "D4 推进 18/36 …").
      let k = n + 1;
      while (k <= lines.length && !/^# /.test(lines[k - 1].trim())) k++;
      for (k++; k <= lines.length && lines[k - 1].trim() === ''; k++);
      const next = lines[k - 1]?.trim() ?? '';
      if (next && !/^[-*+|#>]/.test(next) && /D\d/.test(next)) prose += `\n${next}`;
    }
    return { line: n, text: t, atTop, checked, unchecked, uncounted, closes: /任务\s*COMPLETE/.test(t), prose };
  }
  return undefined;
}

// ---- criteria ticks outside the criteria line ----

const D_LIST = '(?<![0-9A-Za-z_])(D\\d+(?:\\s*[–-]\\s*D?\\d+)?(?:\\s*[、,，]\\s*D\\d+(?:\\s*[–-]\\s*D?\\d+)?)*)';
/** "D2–D5 已在开工记录中取得", "D2–D5 在开工时已取得". */
const START_TICKS = new RegExp(`${D_LIST}\\s*(?:已|均已|都已)?\\s*(?:在|于)\\s*开工(?:记录中?|时)\\s*(?:已)?(?:取得|勾选)`, 'g');
/** "ADR PR 勾选：D3、D4、D5。" at the start of a paragraph line (not a list item; no 未 before 勾选). */
const TICK_LINE = new RegExp(`^(?:\\*\\*)?((?:[^：:|>#*\\s-][^：:]{0,15}?)?)(?:\\*\\*)?勾选(?:\\*\\*)?[：:]\\s*${D_LIST}`);
/** "（D1–D6 均已勾选）", "D1–D4 至此全部勾选". */
const ALL_TICKED = /(?<![0-9A-Za-z_])(D\d+\s*[–-]\s*D\d+)\s*(?:至此)?(?:均|全部|都)(?:已)?勾选/;
const START_RESULTS = /^开工时(?:已)?取得/;
const TASK_ID = /\/T\d{2}$/;

/** Ticks of the same task, place and kind merged (keys in order, first line kept). */
export function mergeTicks(ticks: StatedTick[]): StatedTick[] {
  const out = new Map<string, StatedTick>();
  for (const t of ticks) {
    const k = `${t.task}\u0000${t.in}\u0000${t.from}`;
    const prev = out.get(k);
    if (prev) prev.keys = uniq([...prev.keys, ...t.keys]);
    else out.set(k, { ...t, keys: [...t.keys] });
  }
  return [...out.values()].filter(t => t.keys.length > 0);
}

const PROGRESS_TOKEN = new RegExp(`${NB}D(\\d+)(?:\\s*–\\s*D\\d+)?${NA}|(?<![0-9A-Za-z_./:-])(\\d+)\\/(\\d+)(?![0-9A-Za-z_/]|[.,]\\d)|增至`, 'g');

/** Split at `，`/`,` outside parentheses. */
function topClauses(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '（' || ch === '(') depth++;
    else if ((ch === '）' || ch === ')') && depth > 0) depth--;
    else if (depth === 0 && (ch === '，' || ch === ',')) {
      out.push(text.slice(from, i));
      from = i + 1;
    }
  }
  out.push(text.slice(from));
  return out;
}

/**
 * Counter progress of counted criteria in the criteria-line prose. A `Dk` governs the counters of
 * its `，`-clause (commas inside parentheses do not split), and the next clause when it ends the
 * clause bare ("推进 D2，冻结句清单由 9/93 增至 21/93"). Keys named together ("D2 与 D4（…48/93 增至
 * 88/93，D4 的 guard 情形 9/9）") take the counters in turn, an explicit "Dk 的 …" its own; after
 * `增至` the new counter replaces the previous one. Counters no key governs ("…（配方…），冻结句清单
 * 完成 9/93") are pushed to `loose` (the join ties them by the denominators). Low confidence: the
 * prose is not structured.
 */
export function parseProgress(prose: string, loose?: string[]): Record<string, string> {
  const out: Record<string, string[]> = {};
  for (const seg of prose.split(/[；。\n]/)) {
    let carry: string[] = [];
    for (const clause of topClauses(seg)) {
      let group = carry;
      let filled = 0;
      let replace = false;
      let keyEnd = -1;
      let lastWasKey = false;
      let looseLast = -1;
      let lastTarget: string | undefined;
      for (const m of clause.matchAll(PROGRESS_TOKEN)) {
        if (m[0] === '增至') {
          replace = true;
          continue;
        }
        if (m[1] !== undefined) {
          const key = m[0].includes('–') ? undefined : `D${m[1]}`;
          const joined = lastWasKey && /^\s*(?:与|和|、|及)\s*$/.test(clause.slice(keyEnd, m.index));
          if (!key) group = [];
          else if (joined) group = [...group, key];
          else {
            group = [key];
            filled = 0;
          }
          keyEnd = m.index! + m[0].length;
          lastWasKey = true;
          replace = false;
          lastTarget = undefined;
          looseLast = -1;
          continue;
        }
        lastWasKey = false;
        const counter = `${m[2]}/${m[3]}`;
        if (replace && lastTarget) {
          // "由 48/93 增至 88/93": the new value replaces the counter just read.
          const list = out[lastTarget]!;
          list[list.length - 1] = counter;
        } else if (replace && looseLast >= 0 && loose) {
          loose[looseLast] = counter;
        } else {
          const target = group.length > 0 ? group[Math.min(filled, group.length - 1)] : undefined;
          lastTarget = target;
          looseLast = -1;
          if (target) {
            (out[target] ??= []).push(counter);
            if (group.length > 1) filled++;
          } else if (loose) {
            looseLast = loose.push(counter) - 1;
          }
        }
        replace = false;
      }
      // "推进 D2，…": a key that ends its clause governs the next one.
      carry = keyEnd >= 0 && /^[\s*`]*$/.test(clause.slice(keyEnd)) ? group : [];
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, uniq(v).join('、')]));
}

// ---- record kinds ----

export interface KindResult {
  kind: RecordKind;
  confidence: Confidence;
  rule: string;
}

/** Record kind by the detection order of survey history.md §2 (H1 first, then 性质/类型). */
export function detectKind(info: Pick<RecordPath, 'dir' | 'fileDay' | 'slug'>, h1: string, nature: string): KindResult {
  const k = (kind: RecordKind, rule: string, confidence: Confidence = 'high'): KindResult => ({ kind, confidence, rule });
  if (!info.fileDay) return k('ledger', 'undated file name', 'medium');
  if (info.dir === 'maintenance') return k('maintenance', 'directory');
  if (/^开工记录：/.test(h1)) return k('start', 'H1 开工记录');
  if (LEGACY_DIRS.has(info.dir)) {
    // English slug words are false friends here; only the explicit kind bullet counts.
    if (/计划变更/.test(nature)) return k('plan-change', '性质/类型 计划变更', 'medium');
    return k('evidence', 'legacy directory', 'medium');
  }
  if (/^停止记录：/.test(h1)) return k('stop', 'H1 停止记录');
  if (/^决策记录：/.test(h1) || /决策记录（\d{4}-\d{2}-\d{2}）$/.test(h1)) return k('decision', 'H1 决策记录');
  if (/^关闭记录：/.test(h1) || /（结案/.test(h1) || /-close$/.test(info.slug ?? '')) return k('close', 'H1 关闭记录/结案 or -close');
  if (/^批次记录：/.test(h1)) return k('batch', 'H1 批次记录');
  if (/^检查点记录：/.test(h1)) return k('checkpoint', 'H1 检查点记录');
  if (/负责人临时指令/.test(h1)) return k('directive', 'H1 负责人临时指令');
  if (/负责人暂停/.test(nature) || /的负责人暂停（/.test(h1)) return k('owner-pause', '性质 负责人暂停');
  if (/样件登记/.test(nature)) return k('sample', '性质 样件登记');
  if (/计划变更/.test(nature) || /计划变更/.test(h1) || /^拆分/.test(h1)) return k('plan-change', '性质/H1 计划变更');
  if (/实例化/.test(h1)) return k('instantiation', 'H1 实例化');
  if (/立项/.test(h1)) return k('founding', 'H1 立项');
  if (/答复/.test(h1)) return k('reply', 'H1 答复');
  if (/^规格审查记录/.test(h1)) return k('review', 'H1 规格审查记录');
  if (/决策|规划/.test(nature)) return k('decision', '性质 决策/规划记录', 'medium');
  return k('decision', 'fallback', 'low');
}

// ---- dates ----

const DATE_LABEL = /^(?:[-*]\s+)?(?:\*\*)?(?:日期\/时区|日期与时区|日期|Task ID \/ 日期与时区|Task ID \/ 日期)(?:\*\*)?：(.*)$/;
const DAY_RANGE = /(\d{4})-(\d{2})-(\d{2})(?:\s*(?:至|—|–)\s*(?:(\d{4})-)?(?:(\d{2})-)?(\d{2})(?![\d:]))?/;

/** First day (and range end) in a date value: "2026-11-07 至 2026-11-08", "2026-11-02—03". */
export function parseDayValue(value: string): { day: Day; end?: Day } | undefined {
  const m = DAY_RANGE.exec(value);
  if (!m) return undefined;
  const day = `${m[1]}-${m[2]}-${m[3]}`;
  if (m[6] === undefined) return { day };
  const end = `${m[4] ?? m[1]}-${m[5] ?? m[2]}-${m[6]}`;
  return end > day ? { day, end } : { day };
}

// ---- findings and owner decisions ----

/**
 * A finding or owner decision number: the finding prefixes and decision letters of the spec's
 * project key table (a decision number may have no letter: lib/legacy.ts). Built once per spec.
 */
const idMemo = new WeakMap<object, { id: string; token: RegExp; def: RegExp; finding: RegExp }>();
function findingIds(): { id: string; token: RegExp; def: RegExp; finding: RegExp } {
  const v = vocab();
  let m = idMemo.get(v);
  if (!m) {
    const or = (xs: readonly string[]) => (xs.length > 0 ? xs.join('|') : '(?!)');
    const id = `(?:(?:${or(v.ids.findings)})-\\d{2,3}|OD-(?:${or(v.ids.decisions)})?\\d{2,3})`;
    m = {
      id,
      token: new RegExp(`${NB}(${id})(?:\\s*–\\s*(${id}|\\d{2,3}))?${NA}`, 'g'),
      def: new RegExp(`^(?:\\*\\*)?(${id})(?:\\*\\*)?\\s*(（[^）]*）)?\\s*[：:]`),
      finding: new RegExp(`^(?:${or(v.ids.findings)})-`),
    };
    idMemo.set(v, m);
  }
  return m;
}

/** "KD-142"–"KD-144" (or "144") → KD-142, KD-143, KD-144. */
export function expandFindingRange(a: string, b?: string): string[] {
  if (!b) return [a];
  const ma = /^(.*?)(\d+)$/.exec(a)!;
  const mb = /^(.*?)(\d+)$/.exec(b)!;
  const prefix = mb[1] === '' ? ma[1] : mb[1];
  const from = Number(ma[2]), to = Number(mb[2]);
  if (prefix !== ma[1] || to < from || to - from > 200) return [a, b];
  const out: string[] = [];
  for (let i = from; i <= to; i++) out.push(`${prefix}${String(i).padStart(ma[2].length, '0')}`);
  return out;
}

interface IdTok { ids: string[]; start: number; end: number }

function idTokens(s: string): IdTok[] {
  return [...s.matchAll(findingIds().token)].map(m => ({ ids: expandFindingRange(m[1], m[2]), start: m.index!, end: m.index! + m[0].length }));
}

const RUN_GAP = /^[\s、，,与和及以`*]*$/;

/** Maximal runs of finding ids separated only by list separators. */
function idRuns(s: string): IdTok[] {
  const runs: IdTok[] = [];
  for (const t of idTokens(s)) {
    const last = runs[runs.length - 1];
    if (last && RUN_GAP.test(s.slice(last.end, t.start))) {
      last.ids.push(...t.ids);
      last.end = t.end;
    } else {
      runs.push({ ids: [...t.ids], start: t.start, end: t.end });
    }
  }
  return runs;
}

/** Verbs about findings and owner decisions, longest alternatives first. */
const VERB = /注明|补记|补入|不变|保留|仍在|仍留|留在|仍未|仍由|不纳入|未代为决定|待负责人|删去|删除|已处置|处置|结案|作出结论|移出|办完|没有新增|无新增|不登记|没有新登记|未登记|不新增|没有登记|新登记|新发现(?:为)?|新增|编为|追加|发现登记(?:列出)?(?=\s*(?:KD|CD|UD|MD|DD)-)|(?<!发现)登记(?!的对照)/g;
const RESOLVE_VERBS = new Set(['删去', '删除', '已处置', '处置', '结案', '作出结论', '移出', '办完']);
const REGISTER_VERBS = new Set(['新登记', '新发现', '新发现为', '新增', '编为', '追加', '登记']);
/** "发现登记 UD-01–UD-03": what the register holds; a registration only where the register is founded. */
const SUMMARY_VERBS = new Set(['发现登记', '发现登记列出']);
/** "在批 3 登记"、"在批 1 时已登记"、"在批 3 处置并删去": acts of another record. */
const ELSEWHERE = /在批\s*\d+\s*(?:时)?(?:已)?(?:登记|处置)(?:并删去)?|已由[^，。；]*?(?:计划变更|开工记录|关闭记录|批次记录|批\s*\d+)[^，。；]{0,6}?(?:处置|删去|作出结论)/g;
/**
 * Parentheticals that register: "登记为发现（KD-135、KD-136）" (right after a registering verb) and
 * "（登记 CD-14）"、"（发现 KD-67、KD-68）" (a registering word inside).
 */
const REGISTER_PAREN = /(?:登记为发现|登记为|新登记|新增|编为)\s*（([^（）]*)）|（\s*(?:新登记|登记为?|新增|发现)\s*[：:]?\s*([^（）]*)）/g;

interface FindingActs { registered: string[]; resolved: string[]; sawRegister: boolean }

/**
 * Clause text before a resolving verb that puts the act in the future or in another record: "合入后
 * 删去", "到第 4 步…合入后删去", "批 1 合并后从发现登记删去", "由关闭记录删去" ("由本记录删去" is this
 * record's act).
 */
const FUTURE_BEFORE = /(?:合并|合入|关闭|完成|开工|结案|批准|之|以)后|(?<!随)后\s*$|届时|由(?!本)[^，,；。]{0,12}?(?:记录|批\s*\d+|任务)\s*$/;

/**
 * The project or task a clause opens with, its subject: "kosmo 照告知的读法登记 UD-68",
 * "krepi/0.1/V00/T05 关闭时登记 KD-188" (backticks removed). Another project or a task that is not
 * the record's registers there, not the record. A possessive opening names where the record acts,
 * not who: "krepi 的页：…、新登记 KD-72".
 */
const openingActor = () => projectPattern('opening-actor', p => new RegExp(`^[\\s*]*((?:${alternation(p.staged)})(?:/\\d+\\.\\d+/[A-Z]\\d{2}(?:/T\\d{2})?)?)(?![0-9A-Za-z_/.#@-]|[\\s*]*的)`));

/** The record a finding text belongs to: its project and its task (classifyFindingText). */
interface FindingOwner { project: string; task?: EntityId }

function otherActor(clause: string, owner: FindingOwner | undefined): boolean {
  const m = owner ? openingActor().exec(clause) : null;
  if (!m) return false;
  return m[1] !== (m[1].includes('/') ? owner!.task : owner!.project);
}

/**
 * Classify the clauses of one unit of text (a list item's own text, a paragraph line or a table
 * cell). In each `，`-clause every verb acts on the id run right after it; the run that opens the
 * clause binds to the first verb after it; a clause without a verb hands its opening run to the
 * first verb of the next clause. Skip verbs ("不变", "仍在") and negations consume their ids. A
 * clause that is only a list of ids registers them when `pureRegisters` (inside a 发现 bullet or
 * section). Parentheticals are dropped first (they explain, they do not act). A registering verb in
 * a clause that opens with another project or task (`owner`, otherActor) consumes its ids.
 */
function classifyFindingText(text: string, pure?: 'register' | 'resolve', summaryRegisters = false, owner?: FindingOwner): FindingActs {
  const acts: FindingActs = { registered: [], resolved: [], sawRegister: false };
  const unticked = text.replace(/`/g, '');
  for (const m of unticked.matchAll(REGISTER_PAREN)) {
    const inner = m[1] ?? m[2];
    const runs = idRuns(inner);
    if (runs.length === 1 && runs[0].start === inner.length - inner.trimStart().length && runs[0].end === inner.trimEnd().length) acts.registered.push(...runs[0].ids);
  }
  const cleaned = stripParens(unticked).replace(ELSEWHERE, '');
  for (const sentence of cleaned.split(/[。；;]/)) {
    let carried: string[] | undefined;
    for (const clause of sentence.split(/[，,]/)) {
      const runs = idRuns(clause);
      const prefix = runs[0] ? clause.slice(0, runs[0].start) : '';
      const lead = runs[0] && /^[\s*]*(?:发现(?:登记)?\s*[：:]?\s*)?$/.test(prefix) ? runs[0] : undefined;
      const verbs = [...clause.matchAll(VERB)].map(m => ({ word: m[0], start: m.index!, end: m.index! + m[0].length }));
      if (verbs.length === 0) {
        // "发现：KD-67、KD-68" registers anywhere; a bare list only inside a 发现 bullet or section.
        const as = /发现/.test(prefix) ? 'register' : pure;
        if (lead && as && lead.end === clause.trimEnd().length) (as === 'register' ? acts.registered : acts.resolved).push(...lead.ids);
        carried = lead?.ids;
        continue;
      }
      const used = new Set<IdTok>();
      // The opening run binds to the first verb after it: a registering verb only when adjacent
      // ("KD-27 已登记"), a resolving one within a short phrase ("OD-K12 已由 ADR-0020 作出结论").
      const leadVerb = lead ? verbs.findIndex(v => v.start >= lead.end) : -1;
      const leadGap = lead && leadVerb >= 0 ? clause.slice(lead.end, verbs[leadVerb].start) : '';
      const leadOk = leadVerb >= 0 && (REGISTER_VERBS.has(verbs[leadVerb].word) ? /^[\s*]*(?:已|已经|均已|都已|亦)?\s*$/.test(leadGap) : leadGap.length <= 16);
      verbs.forEach((v, i) => {
        const after = runs.find(r => !used.has(r) && r.start >= v.end && /^[\s：:*[为]*$/.test(clause.slice(v.end, r.start)) && clause[r.end] !== '的');
        let ids = after?.ids;
        if (after) used.add(after);
        // "KD-104 删去表池一句": the verb has an object of its own, the finding is rewritten.
        const ownObject = !after && RESOLVE_VERBS.has(v.word) && /^[\s*]*[^\s，,、：:*\x00-\x2f]/.test(clause.slice(v.end)) && !/^[\s*]*(?:并|且|了|掉|完)/.test(clause.slice(v.end));
        if (!ids && i === leadVerb && leadOk && lead && !used.has(lead) && !ownObject) {
          ids = lead.ids;
          used.add(lead);
        }
        if (!ids && i === 0 && carried && !ownObject) ids = carried;
        // Another party registers: its ids are consumed, the record registers nothing.
        if (REGISTER_VERBS.has(v.word) && otherActor(clause, owner)) return;
        if (REGISTER_VERBS.has(v.word) || (summaryRegisters && SUMMARY_VERBS.has(v.word))) {
          acts.sawRegister = true;
          if (ids) acts.registered.push(...ids);
        } else if (RESOLVE_VERBS.has(v.word) && ids && !FUTURE_BEFORE.test(clause.slice(0, v.start))) {
          acts.resolved.push(...ids);
        }
      });
      carried = undefined;
    }
  }
  return acts;
}


/** Findings first (KD, CD, UD, MD), then owner decisions; numbers in numeric order. */
function byFindingId(a: string, b: string): number {
  const rank = (id: string) => (/^OD-/.test(id) ? 1 : 0);
  const [, pa, na] = /^(.*?)(\d+)$/.exec(a)!;
  const [, pb, nb] = /^(.*?)(\d+)$/.exec(b)!;
  return rank(a) - rank(b) || (pa < pb ? -1 : pa > pb ? 1 : Number(na) - Number(nb));
}

// ---- the reader ----

interface PrHit { id: EntityId; repo: string; n: number; line: number; col: number; end: number; inferred: boolean }

/** A merge commit named in a record (RecordReader.mergeHits). */
interface MergeHit { repo?: string; sha: string; line: number; col: number; pr?: PrHit; delivery: boolean }

class RecordReader {
  readonly lines: string[];
  readonly masked: string[];
  readonly code: boolean[];
  readonly bodyLine: number;
  readonly h1?: MdHeading;
  readonly h1Text: string;
  readonly legacy: boolean;
  readonly repo?: string;
  readonly fc: Partial<Record<RecordField, Confidence>> = {};
  private prHits?: PrHit[];
  /** PR-like numbers that are not PRs (queue positions, instruction operands, other projects' PRs). */
  private readonly implausible: { text: string; line: number; why: string }[] = [];
  private headerCache?: ReturnType<MdDoc['headerBullets']>;
  private itemCache?: { line: number; endLine: number; depth: number; raw: string; label?: string; rest: string }[];
  /** The record's batch and own PR ids, set by prSplit (merges() keeps the merges of these PRs). */
  private batchNo?: number;
  private ownPrIds?: Set<EntityId>;
  private mergeCache?: EntityId[];

  constructor(
    readonly path: string,
    readonly info: RecordPath,
    readonly md: MdDoc,
    readonly ctx: ParseCtx,
    readonly opts: RecordOptions,
    readonly diagnostics: Diagnostic[],
  ) {
    this.lines = md.lines;
    this.masked = md.lines.map(maskUrls);
    // A terminated block is not body text even when its YAML does not parse.
    this.bodyLine = md.frontMatter.endLine !== undefined ? md.frontMatter.bodyLine : 1;
    // Lines of fenced code blocks, the fence lines included, as the parse layer finds them (parse/md.ts).
    const code = new Set<number>();
    for (const c of md.fencedCode()) for (let n = c.line; n <= c.endLine; n++) code.add(n);
    this.code = this.lines.map((_, i) => code.has(i + 1));
    this.h1 = md.headings.find(h => h.depth === 1);
    this.h1Text = this.h1?.text ?? '';
    this.legacy = !isNewDir(info.dir) && info.dir !== 'maintenance';
    this.repo = info.project !== 'build' ? projectRepo(info.project) : undefined;
  }

  src(line?: number, endLine?: number) {
    return this.ctx.src(this.path, line, endLine);
  }

  warn(level: Diagnostic['level'], code: string, message: string, line?: number) {
    this.diagnostics.push(diag(level, code, `${this.path}: ${message}`, this.src(line)));
  }

  /** Body line numbers (1-based), front matter and code blocks excluded. */
  *body(): Generator<number> {
    for (let n = this.bodyLine; n <= this.lines.length; n++) if (!this.code[n - 1]) yield n;
  }

  // -- header --

  bullets() {
    return (this.headerCache ??= this.md.headerBullets());
  }

  bullet(label: RegExp) {
    return this.bullets().find(b => label.test(b.label));
  }

  nature(): string {
    const b = this.bullet(/^(?:性质|类型)$/);
    if (!b) return '';
    return plainText(b.value.split(/[。，；]/)[0] ?? '').trim();
  }

  /** List items anywhere in the document (any depth) with their own text and label. */
  items(): { line: number; endLine: number; depth: number; raw: string; label?: string; rest: string }[] {
    return (this.itemCache ??= this.md.listItems(undefined, { nested: true }).map(it => {
      const first = it.raw.split('\n')[0];
      const l = itemLabel(first);
      return { line: it.line, endLine: it.endLine, depth: it.depth, raw: it.raw, ...(l ? { label: l.label } : {}), rest: l ? it.raw.slice(it.raw.indexOf('：') + 1) : it.raw };
    }));
  }

  // -- dates --

  dates(): { day?: Day; dayEnd?: Day } {
    const end = Math.min(this.lines.length, this.bodyLine + 24);
    let found: { day: Day; end?: Day; line: number } | undefined;
    for (let n = this.bodyLine; n <= end && !found; n++) {
      if (this.code[n - 1]) continue;
      const t = this.lines[n - 1].trim();
      const label = DATE_LABEL.exec(t);
      const v = label ? parseDayValue(label[1]) : /^\d{4}-\d{2}-\d{2}[^（]{0,12}（America\/Los_Angeles/.test(t) ? parseDayValue(t) : undefined;
      if (v) found = { ...v, line: n };
    }
    const h1Day = /^(\d{4}-\d{2}-\d{2})：/.exec(this.h1Text)?.[1] ?? /（(\d{4}-\d{2}-\d{2})(?:\s*告知)?）$/.exec(this.h1Text)?.[1];
    const fileDay = this.info.fileDay;
    if (found) {
      this.fc.date = 'high';
      if (fileDay && (fileDay < found.day || fileDay > (found.end ?? found.day))) {
        this.warn('info', 'record-date-mismatch', `file name says ${fileDay}, the date line says ${found.day}${found.end ? `–${found.end}` : ''}`, found.line);
      }
      return { day: found.day, ...(found.end ? { dayEnd: found.end } : {}) };
    }
    if (h1Day) {
      this.fc.date = 'high';
      return { day: h1Day };
    }
    if (fileDay) {
      this.fc.date = 'medium';
      return { day: fileDay };
    }
    return {};
  }

  // -- tasks --

  /** Most frequent stage of `project` among the full ids of the record. */
  stageOf(project: string): string | undefined {
    const counts = new Map<string, number>();
    for (const n of this.body()) {
      for (const m of this.masked[n - 1].matchAll(new RegExp(`${NB}${project}\\/(\\d+\\.\\d+)\\/[A-Z]\\d{2}`, 'g'))) {
        counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
      }
    }
    let best: string | undefined, max = 0;
    for (const [s, c] of counts) if (c > max) [best, max] = [s, c];
    return best;
  }

  /** Short ids ("F01/T00", "0.1/F00/T02", "F01", "M08/T01") prefixed to full ids of the record's project. */
  prefixShort(text: string, milestones: boolean): string {
    const p = this.info.dir;
    if (p === 'system') return text.replace(/(?<![0-9A-Za-z_/.])([MV]\d{2}\/T\d{2})(?![0-9A-Za-z_/])/g, 'system/$1');
    if (p === 'cas') return text.replace(/(?<![0-9A-Za-z_/.])((?:\d+\.\d+\/)?[MFPV]\d{2}\/T\d{2})(?![0-9A-Za-z_/])/g, 'cas/$1');
    const streams = projectNames().streams[p];
    if (!streams) return text;
    const re = new RegExp(`(?<![0-9A-Za-z_/.])(?:(\\d+\\.\\d+)\\/)?([${streams}]\\d{2})(\\/T\\d{2})${milestones ? '?' : ''}(?![0-9A-Za-z_/])`, 'g');
    let stage: string | undefined | null = null;
    return text.replace(re, (all, s: string | undefined, ms: string, t: string | undefined) => {
      if (stage === null) stage = this.stageOf(p);
      const st = s ?? stage;
      return st ? `${p}/${st}/${ms}${t ?? ''}` : all;
    });
  }

  tasks(kind: RecordKind): { task?: EntityId; tasks: EntityId[] } {
    if (kind === 'ledger') return { tasks: [] };
    if (this.legacy) return this.legacyTasks();
    let h1Ids = workIdsIn(this.h1Text);
    let h1Short = false;
    if (h1Ids.length === 0) {
      h1Ids = workIdsIn(this.prefixShort(this.h1Text, true));
      h1Short = h1Ids.length > 0;
    }
    // Header ids in a clause that leaves the task alone ("`…/F00/T00` 的 COMPLETE 不重开") are mentions.
    const nature = this.bullet(/^(?:性质|类型)$/);
    const natureIds = nature ? affirmedWorkIds(this.prefixShort(maskUrls(nature.value), false)) : [];
    const extra: EntityId[] = [];
    if (kind === 'owner-pause') {
      const basis = this.bullet(/^依据$/);
      if (basis) extra.push(...affirmedWorkIds(maskUrls(basis.value)));
    }
    let task: EntityId | undefined = h1Ids[0];
    // A planning record ("决策与规划记录", "规划记录") is about the plan: its task is the one its H1
    // names, never one found in the header (those are baselines, examples or tasks left alone).
    const planning = isPlanning(this.nature());
    if (task) {
      this.fc.task = h1Short ? 'medium' : 'high';
    } else if (TASK_KINDS.has(kind) && !planning) {
      const own = (id: string) => id.startsWith(`${this.info.dir}/`);
      task = natureIds.find(own) ?? this.bullets().flatMap(b => affirmedWorkIds(this.prefixShort(maskUrls(b.value), false))).find(own);
      if (task) this.fc.task = 'medium';
      else this.warn('info', 'record-no-task', `no task id in the H1 or header of a ${kind} record`, this.h1?.line);
    }
    const tasks = uniq([...(task ? [task] : []), ...h1Ids, ...natureIds, ...extra]);
    if (tasks.length > 0) this.fc.tasks = task && tasks.length === 1 ? (this.fc.task ?? 'high') : 'medium';
    this.checkSlug(task);
    return { ...(task ? { task } : {}), tasks };
  }

  checkSlug(task: EntityId | undefined) {
    const slug = this.info.slug ?? '';
    const t = TASK_SLUG.exec(slug);
    const ms = t ? undefined : MILESTONE_SLUG.exec(slug);
    const want = t ? `${t[1].toUpperCase()}${t[2]}/T${t[3]}` : ms ? `${ms[1].toUpperCase()}${ms[2]}` : undefined;
    if (!want) return;
    if (!task) {
      this.warn('info', 'record-task-slug-unmatched', `file name names ${want} but no task was read`, this.h1?.line);
    } else if (!task.endsWith(`/${want}`)) {
      this.warn('info', 'record-task-slug-mismatch', `file name names ${want}, the record is about ${task}`, this.h1?.line);
    }
  }

  legacyTasks(): { task?: EntityId; tasks: EntityId[] } {
    const end = Math.min(this.lines.length, this.bodyLine + 11);
    const region: string[] = [];
    for (let n = this.bodyLine; n <= end; n++) if (!this.code[n - 1]) region.push(this.masked[n - 1]);
    const full = workIdsIn(region.join('\n'));
    const withShort = workIdsIn(this.prefixShort(region.join('\n'), false));
    const tm = this.bullet(/^Task \/ Milestone$/);
    const tmIds = tm ? workIdsIn(this.prefixShort(maskUrls(tm.value), false)) : [];
    const h1Ids = workIdsIn(this.prefixShort(this.h1Text, false));
    const task = tmIds[0] ?? h1Ids[0] ?? full[0] ?? withShort[0];
    const tasks = uniq([...(task ? [task] : []), ...withShort]);
    if (task) {
      const short = !full.includes(task) && !workIdsIn(this.h1Text).includes(task) && !(tm && workIdsIn(maskUrls(tm.value)).includes(task));
      this.fc.task = short ? 'low' : 'medium';
      this.fc.tasks = 'medium';
    }
    return { ...(task ? { task } : {}), tasks };
  }

  // -- batch --

  batch(kind: RecordKind): number | undefined {
    const h = /批\s*(\d+)/.exec(this.h1Text);
    if (h && !this.legacy) {
      this.fc.batch = 'high';
      return Number(h[1]);
    }
    if (!this.legacy) {
      const end = Math.min(this.lines.length, this.bodyLine + 15);
      for (let n = this.bodyLine; n <= end; n++) {
        const m = /(?:同时是|兼作)批\s*(\d+)\s*的/.exec(this.lines[n - 1]);
        if (m) {
          this.fc.batch = 'high';
          return Number(m[1]);
        }
      }
      if (kind === 'batch' || kind === 'close') {
        this.warn('info', 'record-batch-missing', `no batch number in the H1 or header of a ${kind} record`, this.h1?.line);
        this.batchMissing = this.diagnostics[this.diagnostics.length - 1];
      }
      return undefined;
    }
    const arabic = /第\s*(\d+)\s*批/.exec(this.h1Text);
    const cjk = /第([〇零一二两三四五六七八九十百]+)批/.exec(this.h1Text);
    const n = arabic ? Number(arabic[1]) : cjk ? cjkNumber(cjk[1]) : undefined;
    if (n !== undefined) this.fc.batch = 'medium';
    return n;
  }

  // -- PRs and merge commits --

  prs(): PrHit[] {
    if (this.prHits) return this.prHits;
    const explicit: PrHit[] = [];
    const bare: Omit<PrHit, 'repo' | 'id'>[] = [];
    for (const n of this.body()) {
      const masked = this.masked[n - 1];
      for (const g of githubRefs(this.lines[n - 1])) {
        const m = /^(.+)#(\d+)$/.exec(g.id);
        // The text after a link's URL is the PR's context: end after the closing parenthesis.
        const close = this.lines[n - 1].indexOf(')', g.index);
        // A link to a koine PR names a casxi-build PR, as `koine#N` does (normRepo).
        if (m && isRepoKey(m[1])) explicit.push({ id: `${normRepo(m[1])}#${m[2]}`, repo: normRepo(m[1]), n: Number(m[2]), line: n, col: g.index, end: close >= 0 ? close + 1 : g.index, inferred: false });
      }
      const lineBare: { n: number; start: number; end: number; pr: boolean; queue: boolean }[] = [];
      for (const r of scanRefs(masked, { bareNumbers: true })) {
        if (r.kind !== 'pr') continue;
        const num = Number(r.id.slice(r.id.indexOf('#') + 1));
        const before = masked.slice(Math.max(0, r.start - 40), r.start);
        if (!r.inferredRepo) explicit.push({ id: r.id, repo: r.id.slice(0, r.id.indexOf('#')), n: num, line: n, col: r.start, end: r.end, inferred: false });
        else if (!this.legacy || /^PR /.test(r.raw)) lineBare.push({ n: num, start: r.start, end: r.end, pr: /^PR /.test(r.raw), queue: !/^PR /.test(r.raw) && QUEUE_BEFORE.test(before) });
      }
      // Runs of bare numbers ("#41、#42", "#1–#16、#21–#24"): a run with an en-dash range is a list
      // of queue positions unless it is introduced by "PR" ("PR #248、#251–#253"); so is a run after
      // "位次为" / "队列" or in parentheses right after a task id ("`krepi/0.1/F03/T07`（#16）").
      for (let i = 0; i < lineBare.length;) {
        let j = i + 1;
        let ranged = false;
        while (j < lineBare.length) {
          const gap = masked.slice(lineBare[j - 1].end, lineBare[j].start);
          if (/^\s*–\s*$/.test(gap)) ranged = true;
          else if (!/^[\s、，,与和及]*$/.test(gap)) break;
          j++;
        }
        const run = lineBare.slice(i, j);
        if (run[0].queue) {
          for (const b of run) this.implausible.push({ text: `#${b.n}`, line: n, why: 'a queue position' });
        } else if (!ranged) {
          for (const b of run) bare.push({ n: b.n, line: n, col: b.start, end: b.end, inferred: true });
        } else if (run[0].pr) {
          for (let k = 0; k < run.length; k++) {
            const b = run[k];
            const next = run[k + 1];
            if (next && /^\s*–\s*$/.test(masked.slice(b.end, next.start)) && next.n > b.n && next.n - b.n <= 20) {
              for (let x = b.n; x < next.n; x++) bare.push({ n: x, line: n, col: b.start, end: next.end, inferred: true });
            } else {
              bare.push({ n: b.n, line: n, col: b.start, end: b.end, inferred: true });
            }
          }
        }
        i = j;
      }
    }
    const byNumber = new Map<number, Set<string>>();
    for (const h of explicit) (byNumber.get(h.n) ?? byNumber.set(h.n, new Set()).get(h.n)!).add(h.repo);
    const hints = this.opts.prs ?? {};
    const floor = hints.buildFloor;
    const maxBuild = hints.maxMerged?.[BUILD];
    const beyond = (repo: string, n: number) => {
      const max = hints.maxMerged?.[repo];
      return max !== undefined && n > 2 * max + 10 && (maxBuild === undefined || n <= maxBuild);
    };
    const component = this.repo && this.repo !== BUILD ? this.repo : undefined;
    /** Repository of a bare number the text does not settle (undefined: not a PR). */
    const fallback = (n: number): string | undefined => {
      if (this.legacy) {
        const max = component ? hints.maxMerged?.[component] : undefined;
        return component && max !== undefined && n <= max ? component : BUILD;
      }
      if (floor !== undefined && n < floor) return component && !beyond(component, n) ? component : undefined;
      return BUILD;
    };
    const hits: PrHit[] = [];
    const corrected = new Set<string>();
    const push = (h: PrHit) => {
      // No PR is numbered 0 ("svc #0" is an instruction); a number far beyond the repository's
      // merged PRs (more than twice + 10) is another project's ("Update charon (#1538)").
      const max = hints.maxMerged?.[h.repo];
      if (h.n === 0 || (h.repo === BUILD && max !== undefined && h.n > 2 * max + 10) || (h.repo !== BUILD && beyond(h.repo, h.n) && maxBuild !== undefined && h.n > 2 * maxBuild + 10)) {
        this.implausible.push({ text: `${h.repo} #${h.n}`, line: h.line, why: h.n === 0 ? 'no PR is numbered 0' : `${h.repo} has merged PRs only up to #${max}` });
        return;
      }
      if (h.repo !== BUILD && beyond(h.repo, h.n)) {
        if (!h.inferred && !corrected.has(h.id) && corrected.add(h.id)) {
          this.warn('info', 'record-pr-repo-corrected', `"${h.repo} #${h.n}" read as casxi-build#${h.n} (${h.repo} has merged PRs only up to #${hints.maxMerged![h.repo]})`, h.line);
        }
        hits.push({ ...h, repo: BUILD, id: `${BUILD}#${h.n}`, inferred: true });
      } else {
        hits.push(h);
      }
    };
    for (const h of explicit) push(h);
    for (const b of bare) {
      const known = byNumber.get(b.n);
      const repo = clauseRepo(this.masked[b.line - 1], b.col) ?? (known?.size === 1 ? [...known][0] : fallback(b.n));
      if (repo) push({ ...b, repo, id: `${repo}#${b.n}` });
    }
    hits.sort((a, b) => a.line - b.line || a.col - b.col);
    this.prHits = hits;
    if (this.implausible.length > 0) {
      const shown = uniq(this.implausible.map(x => `${x.text} (${x.why}, line ${x.line})`));
      this.warn('info', 'record-pr-implausible', `${shown.length} PR-like number(s) not read as PRs: ${shown.slice(0, 4).join('; ')}${shown.length > 4 ? '; …' : ''}`, this.implausible[0].line);
    }
    if (hits.length > 0) this.fc.prs = hits.some(h => h.inferred && !clauseRepo(this.masked[h.line - 1], h.col) && !byNumber.has(h.n)) ? 'medium' : 'high';
    return hits;
  }

  // -- the record's own PRs and the PRs it only mentions --

  /** List items holding `line`, innermost first. */
  itemChain(line: number) {
    return this.items().filter(it => it.line <= line && line <= it.endLine).sort((a, b) => b.depth - a.depth);
  }

  /** Batch number of the innermost section (depth ≥ 2) titled "批 n" around `line`. */
  sectionBatch(line: number): number | undefined {
    for (let s = this.md.sectionAt(line); s && s.depth >= 2; s = s.parent) {
      const m = /^批\s*(\d+)(?![\d–-])/.exec(s.title);
      if (m) return Number(m[1]);
    }
    return undefined;
  }

  /**
   * Whether a PR hit is the record's own (what its batch delivered) or a mention (baseline,
   * rebase, citation, another batch). Own: the first sentence of a delivery item ("交付：kalyx PR
   * #5，…合并为 main …", "合并：…", "仓库/提交：", "D6（批 2）：", "批 2：", and their sub-items), a
   * "## 批 n — 交付：…" heading of the record's batch, or the PR column of a table in a batch-kind
   * record (only the row of the record's batch when the table has a 批 column). Everything else is
   * a mention, and so is a delivery hit in a mention clause ("#320 的合并", "基于 …", "（见批 1）").
   */
  prRole(h: PrHit, kind: RecordKind, batch: number | undefined, task?: EntityId): 'own' | 'mention' {
    const n = h.line;
    const raw = this.masked[n - 1];
    const t = raw.trim();
    const otherBatch = (k: string | undefined) => k !== undefined && batch !== undefined && Number(k) !== batch;
    if (/^#{1,6}\s/.test(t)) {
      const k = /批\s*(\d+)/.exec(t);
      return k && /交付/.test(t) && !otherBatch(k[1]) ? 'own' : 'mention';
    }
    const sb = this.sectionBatch(n);
    if (sb !== undefined && otherBatch(String(sb))) return 'mention';
    if (t.startsWith('|')) return isBatchKind(kind) ? this.tablePrRole(h, batch) : 'mention';
    const chain = this.itemChain(n);
    const at = chain.findIndex(it => !!it.label && DELIVERY_LABEL.test(it.label));
    if (at < 0) return 'mention';
    if (chain.slice(0, at + 1).some(it => otherBatch(it.label ? /批\s*(\d+)/.exec(it.label)?.[1] : undefined))) return 'mention';
    const unit = chain[0];
    if (unit.line !== n) return 'mention';
    const m = LIST_ITEM.exec(raw);
    if (!m) return 'mention';
    let from = m[0].length - m[2].length;
    if (unit.label) from = raw.indexOf('：', from) + 1;
    const end = sentenceEnd(raw, from);
    if (h.col < from) return 'mention';
    if (h.col >= end) {
      // A later sentence of the item that merges another PR of the batch ("结案核对后另有 kalyx PR #34
      // （…），基于 main `8b44dd5`，同样合并为 main `28738af`，是第 3 个 PR。").
      const start = Math.max(raw.lastIndexOf('。', h.col - 1), raw.lastIndexOf('；', h.col - 1)) + 1;
      const sentence = raw.slice(start, sentenceEnd(raw, h.col));
      if (!/合并为\s*(?:main\s*)?`[0-9a-f]{7,40}`/.test(sentence) || /合并为[^。；]*$/.test(raw.slice(start, h.col))) return 'mention';
    } else if (otherBatch(/见批\s*(\d+)/.exec(raw.slice(from, end))?.[1])) return 'mention';
    return mentionClause(raw, h.col, h.end, task) ? 'mention' : 'own';
  }

  tablePrRole(h: PrHit, batch: number | undefined): 'own' | 'mention' {
    const table = this.md.tables().find(tb => tb.line <= h.line && h.line <= tb.endLine);
    const row = table?.rows.find(r => r.line === h.line);
    if (!table || !row) return 'mention';
    const prCol = table.headers.findIndex(x => /^(?:[a-z-]+\s*)?PR$/.test(x.trim()));
    if (prCol < 0) return 'mention';
    const cell = (this.masked[h.line - 1].slice(0, h.col).match(/(?<!\\)\|/g)?.length ?? 0) - 1;
    if (cell !== prCol) return 'mention';
    const batchCol = table.headers.findIndex(x => /^批(?:次)?$/.test(x.trim()));
    if (batchCol >= 0 && batch !== undefined && Number(row.plain[batchCol]?.trim()) !== batch) return 'mention';
    return 'own';
  }

  /** PR ids by role (a PR with any own hit is own), and whether the record's adding PR carries its work. */
  prSplit(kind: RecordKind, batch: number | undefined, crit: CriteriaLine | undefined, task?: EntityId): { own: EntityId[]; mentioned: EntityId[]; self: boolean } {
    const hits = this.prs();
    if (this.legacy) return { own: uniq(hits.map(h => h.id)), mentioned: [], self: false };
    const own = uniq(hits.filter(h => this.prRole(h, kind, batch, task) === 'own').map(h => h.id));
    const mentioned = uniq(hits.map(h => h.id)).filter(id => !own.includes(id));
    this.batchNo = batch;
    this.ownPrIds = new Set(own);
    // The adding PR carries the work when no implementation PR does and the record says so ("本 PR
    // 中的 ADR-0038", "随本 PR 办理", "随本记录在同一个 PR 中合入", "本记录所在的 casxi-build PR"), or
    // when a delivery item names no PR at all ("交付：[显示栈提案] 原位修订。").
    const impl = own.some(id => !id.startsWith(`${BUILD}#`));
    let self = false;
    if (!impl) {
      for (const n of this.body()) {
        if (SELF_PR.test(this.masked[n - 1])) { self = true; break; }
      }
      if (!self && crit && SELF_PR.test(crit.prose)) self = true;
      if (!self) {
        for (const it of this.items()) {
          if (it.depth > 0 || !it.label || !/^交付$/.test(it.label)) continue;
          const raw = this.masked[it.line - 1];
          const from = raw.indexOf('：') + 1;
          const sentence = raw.slice(from, sentenceEnd(raw, from));
          if (sentence.trim() !== '' && !/#\d/.test(sentence)) { self = true; break; }
        }
      }
      // A batch, close or decision record that names no PR of its own was delivered by the PR that
      // adds it (TS-03: casxi-build work goes with its record; an ADR with its decision record).
      if (!self && own.length === 0 && kind !== 'stop' && isBatchKind(kind)) self = true;
    }
    return { own, mentioned, self };
  }

  /** Repository of a merge commit at (line, col): the PR named just before it, else the record's component. */
  mergeRepo(line: number, col: number): string | undefined {
    const before = this.prs().filter(h => h.line < line || (h.line === line && h.col < col));
    const sameLine = before.filter(h => h.line === line);
    const near = sameLine[sameLine.length - 1] ?? [...before].reverse().find(h => h.repo !== BUILD);
    return near?.repo ?? this.repo;
  }

  /**
   * Whether `line` is in a delivery item of the record's batch ("交付：", "合并：", "仓库/提交：" and
   * their sub-items), outside a "## 批 n" section or "批 n：" item of another batch.
   */
  deliveryAt(line: number): boolean {
    const batch = this.batchNo;
    const otherBatch = (k: string | undefined) => k !== undefined && batch !== undefined && Number(k) !== batch;
    const sb = this.sectionBatch(line);
    if (sb !== undefined && otherBatch(String(sb))) return false;
    const chain = this.itemChain(line);
    const at = chain.findIndex(it => !!it.label && DELIVERY_LABEL.test(it.label));
    if (at < 0) return false;
    return !chain.slice(0, at + 1).some(it => otherBatch(it.label ? /批\s*(\d+)/.exec(it.label)?.[1] : undefined));
  }

  /**
   * Merge commits the record names, each with the PR the text makes it the merge of:
   * - "#21 → `e88909c`": the PR before the arrow;
   * - "合并为 main `0f2fc85`": the last own PR named earlier in the same sentence, else the last PR
   *   there ("同期的 krepi #21（…）在本 PR 之后合并为 main `e88909c`"); a PR in parentheses right after
   *   another commit ("把 main `dc973a0`（#34）机械合入") explains that commit and is skipped;
   * - a "合并：" item without either: its first "main `e823ddc`" or "合并提交 `2c8928a…`" that is not
   *   merged into the branch ("main `d6eedb7`（krepi #37）机械合入为 …");
   * - "以合并提交合入：krepi `786f3f4…`、kosmo `d69db12…`" in a delivery item, by the repository named;
   * - the 合并提交 column of a table (`| 批 | PR | … | 合并提交 |`, `| 仓库 | PR | … | 合并提交 |`).
   * `delivery`: the hit is in a delivery item or table row of the record's batch (see merges()).
   */
  mergeHits(): MergeHit[] {
    const out: MergeHit[] = [];
    const hits = this.prs();
    const explains = (text: string, col: number) => /`[0-9a-f]{7,40}`\s*[（(]\s*$/.test(text.slice(0, col).replace(/(?:[a-z-]+\s*)?(?:PR\s*)?$/, ''));
    for (const n of this.body()) {
      const t = this.masked[n - 1];
      if (t.trimStart().startsWith('|')) continue;
      const delivery = this.deliveryAt(n);
      const lineHits = hits.filter(h => h.line === n);
      let found = false;
      for (const m of t.matchAll(/#(\d+)\s*→\s*`([0-9a-f]{7,40})`/g)) {
        const pr = [...lineHits].reverse().find(h => h.n === Number(m[1]) && h.col <= m.index!);
        out.push({ repo: pr?.repo ?? this.repo, sha: m[2], line: n, col: m.index!, ...(pr ? { pr } : {}), delivery });
        found = true;
      }
      for (const m of t.matchAll(/合并为\s*(?:main\s*)?`([0-9a-f]{7,40})`/g)) {
        const at = m.index!;
        const start = Math.max(t.lastIndexOf('。', at - 1), t.lastIndexOf('；', at - 1)) + 1;
        const inSentence = lineHits.filter(h => h.col >= start && h.col < at && !explains(t, h.col));
        const own = inSentence.filter(h => this.ownPrIds?.has(h.id));
        const pr = own.at(-1) ?? inSentence.at(-1);
        out.push({ repo: pr?.repo ?? this.mergeRepo(n, at), sha: m[1], line: n, col: at, ...(pr ? { pr } : {}), delivery });
        found = true;
      }
      if (!found && /^\s*[-*]\s+(?:\*\*)?合并(?:\*\*)?：/.test(t)) {
        for (const m of t.matchAll(/(?:main|合并提交)\s*`([0-9a-f]{7,40})`/g)) {
          const end = m.index! + m[0].length;
          // "main `d6eedb7`（krepi #37）机械合入为 `046dbd6`": main merged into the branch.
          if (/^\s*(?:[（(][^（）()]*[）)])?\s*(?:机械)?合入/.test(t.slice(end))) continue;
          const paren = /^\s*[（(]\s*(?:[a-z-]+\s*)?(?:PR\s*)?#(\d+)/.exec(t.slice(end));
          const pr = paren ? lineHits.find(h => h.col >= end && h.n === Number(paren[1])) : undefined;
          out.push({ repo: pr?.repo ?? this.mergeRepo(n, m.index!), sha: m[1], line: n, col: m.index!, ...(pr ? { pr } : {}), delivery });
          break;
        }
      }
      if (delivery) {
        for (const m of t.matchAll(/合并提交合入[：:]/g)) {
          const from = m.index! + m[0].length;
          const sentence = t.slice(from, sentenceEnd(t, from));
          for (const p of sentence.matchAll(/(?<![0-9A-Za-z_/@.-])(krepi|kalyx|kosmo|kyto|kyma|kamp|krino|kyklo|ktema|casxi-cas|casxi-system)\s+`([0-9a-f]{7,40})`/g)) {
            out.push({ repo: p[1], sha: p[2], line: n, col: from + p.index!, delivery });
          }
        }
      }
    }
    // Tables with a merge-commit column: the row of the record's batch (批 column), else every row,
    // with the repository of the 仓库 column or of the row's PR.
    if (!this.legacy) {
      for (const tb of this.md.tables()) {
        const mergeCol = tb.headers.findIndex(x => /^合并(?:提交)?$/.test(x.trim()));
        if (mergeCol < 0) continue;
        const prCol = tb.headers.findIndex(x => /^(?:[a-z-]+\s*)?PR$/.test(x.trim()));
        const batchCol = tb.headers.findIndex(x => /^批(?:次)?$/.test(x.trim()));
        const repoCol = tb.headers.findIndex(x => /^仓库$/.test(x.trim()));
        for (const row of tb.rows) {
          if (batchCol >= 0 && this.batchNo !== undefined && Number(row.plain[batchCol]?.trim()) !== this.batchNo) continue;
          const sha = /`?([0-9a-f]{7,40})`?/.exec(row.plain[mergeCol] ?? '')?.[1];
          if (!sha) continue;
          const raw = this.masked[row.line - 1];
          const cellOf = (col: number) => (raw.slice(0, col).match(/(?<!\\)\|/g)?.length ?? 0) - 1;
          const pr = prCol >= 0 ? hits.find(h => h.line === row.line && cellOf(h.col) === prCol) : undefined;
          const name = repoCol >= 0 ? plainText(row.cells[repoCol] ?? '').trim().replace(/^(?:casxi-lab|erthoaers)\//, '') : '';
          const repo = isRepoKey(name) ? normRepo(name) : projectRepo(name) ?? pr?.repo ?? this.repo;
          out.push({ repo, sha, line: row.line, col: raw.indexOf(sha), ...(pr ? { pr } : {}), delivery: true });
        }
      }
    }
    return out.sort((a, b) => a.line - b.line || a.col - b.col);
  }

  /**
   * The merge commits of the record's own PRs (`<repo>@<sha7>`). A merge the text makes another PR's
   * (a summary "#21 → `e88909c`" of earlier batches, "同期的 krepi #21 … 合并为 main `e88909c`") is
   * not the record's; one with no PR in its sentence counts in a delivery item or merge table, and
   * elsewhere when the nearest component PR before it is own (or there is none). Legacy records
   * keep every merge they name.
   */
  merges(): EntityId[] {
    if (this.mergeCache) return this.mergeCache;
    const own = this.ownPrIds;
    const hits = this.prs();
    const out: EntityId[] = [];
    for (const h of this.mergeHits()) {
      if (!h.repo || h.repo === BUILD) continue;
      if (!this.legacy && own) {
        if (h.pr) {
          if (!own.has(h.pr.id)) continue;
        } else if (!h.delivery) {
          const near = hits.filter(p => p.repo !== BUILD && (p.line < h.line || (p.line === h.line && p.col < h.col))).at(-1);
          if (near && !own.has(near.id)) continue;
        }
      }
      out.push(`${h.repo}@${h.sha.slice(0, 7)}`);
    }
    const merges = uniq(out);
    if (merges.length > 0) this.fc.merges = 'medium';
    if (own || this.legacy) this.mergeCache = merges;
    return merges;
  }

  // -- baseline --

  baseline(): EntityId[] {
    const out: EntityId[] = [];
    const REPO = '(casxi-build|casxi-cas|casxi-system|koine|krepi|kalyx|kosmo|kyto|kyma|build|system)';
    const norm = normRepo;
    for (const it of this.items()) {
      if (it.label !== '基线' || it.depth > 0) continue;
      // Line by line: a nested bullet's subject ("  - casxi-build main@`f478324`（…）。…变基到
      // main@`7ed97f3`") names the repository of every `main@` on that line.
      for (const line of maskUrls(it.rest).split('\n')) {
        const subject = new RegExp(`^\\s*(?:[-*]\\s+)?(?:照抄基线\\s*|冻结树\\s*)?${REPO}(?=[\\s@])`).exec(line)?.[1];
        // The subject of the `；`-clause holding the commit ("；`casxi-lab/kyma` 已归档，main@`3dd6dd9`").
        const clauseSubject = (at: number) => {
          const start = Math.max(line.lastIndexOf('；', at - 1), line.lastIndexOf('。', at - 1)) + 1;
          if (start === 0) return undefined;
          return new RegExp(`^\\s*\`?(?:(?:casxi-lab|erthoaers)\\/)?${REPO}(?=[\\s@\`])`).exec(line.slice(start, at))?.[1];
        };
        for (const r of scanRefs(line, { bareNumbers: false })) {
          if (r.kind !== 'commit') continue;
          let id = r.id;
          if (r.inferredRepo) {
            const before = new RegExp(`${REPO}\\s+(?:origin\\/)?$`).exec(line.slice(0, r.start))?.[1] ?? clauseSubject(r.start) ?? subject;
            id = `${before ? norm(before) : this.repo ?? BUILD}@${id.slice(id.indexOf('@') + 1)}`;
          }
          out.push(id);
        }
        for (const m of line.matchAll(/(?<![0-9A-Za-z_/@.-])(casxi-build|casxi-cas|casxi-system|krepi|kalyx|kosmo|kyto|kyma)\s+`([0-9a-f]{7,40})`/g)) {
          out.push(`${m[1]}@${m[2].slice(0, 7)}`);
        }
      }
    }
    const baseline = uniq(out);
    if (baseline.length > 0) this.fc.baseline = 'high';
    return baseline;
  }

  // -- artifacts --

  artifactRepo(path: string, text: string, at: number): string | undefined {
    const named = clauseRepo(text, at);
    if (named) return named;
    const component = this.repo && this.repo !== BUILD ? this.repo : undefined;
    if (BUILD_DIRS.test(originalPath(path)) && (this.opts.paths === undefined || this.opts.paths.has(path))) return BUILD;
    // A component record's top-level files (`AGENTS.md`, `README.md`) are the component's.
    if (component) return component;
    if (this.opts.paths?.has(path)) return BUILD;
    return undefined;
  }

  /**
   * Directories stated before offset `at` of `text`, nearest first: backticked directories
   * (`tools/`, `docs/domains/objects-capabilities/`) and the directories of backticked file paths
   * (`docs/domains/boot-platform/README.md` → `docs/domains/boot-platform/`).
   */
  statedDirs(text: string, at: number, onlyDirs = false): string[] {
    const out: string[] = [];
    for (const m of text.slice(0, at).matchAll(/`([^`\n]+)`/g)) {
      const tok = m[1].replace(/:\d+(?:[–-]\d+)?$/, '');
      if (!/^[A-Za-z0-9_.][A-Za-z0-9_./+-]*$/.test(tok) || !tok.includes('/') || /^(?:artifacts|worktrees|work|\.\.?)\//.test(tok)) continue;
      if (tok.endsWith('/')) out.push(tok);
      else if (!onlyDirs && /\.[A-Za-z][A-Za-z0-9]{0,7}$/.test(tok)) out.push(tok.slice(0, tok.lastIndexOf('/') + 1));
    }
    return uniq(out.reverse());
  }

  /**
   * The paths a token names in `repo`, resolved against the directory the text states for it:
   * - a top-level file name in parentheses after a directory ("顶层 `tools/` 工作区（…自带
   *   `Cargo.lock`）") or after "各有" ("`kernel/`…、`user/`…，两者各有 `Cargo.lock`": each directory
   *   the sentence names);
   * - a path whose first segment is not at the top level of the repository's head (`opts.trees`),
   *   against the nearest directory stated before it (in the text, then earlier in the record)
   *   under which it exists ("`docs/domains/boot-platform/README.md`…；`boot/requirements.md`").
   */
  resolvePaths(repo: string, path: string, text: string, at: number, line: number): string[] {
    if (repo === BUILD) return [path];
    const before = text.slice(0, at);
    if (!path.includes('/')) {
      const sStart = Math.max(before.lastIndexOf('。'), before.lastIndexOf('；')) + 1;
      if (/各有\s*$/.test(before)) {
        const dirs = this.statedDirs(before.slice(sStart), at - sStart, true);
        if (dirs.length > 0) return dirs.reverse().map(d => `${d}${path}`);
      }
      let depth = 0;
      for (let i = before.length - 1; i >= sStart; i--) {
        const ch = before[i];
        if (ch === '）' || ch === ')') depth++;
        else if (ch === '（' || ch === '(') {
          if (depth > 0) { depth--; continue; }
          const dir = /`([A-Za-z0-9_.][A-Za-z0-9_./+-]*\/)`[^`（）()]{0,8}$/.exec(before.slice(0, i))?.[1];
          if (dir && !/^(?:artifacts|worktrees|work|\.\.?)\//.test(dir)) return [`${dir}${path}`];
          break;
        }
      }
      return [path];
    }
    const tree = this.opts.trees?.[repo];
    if (!tree || tree.has(path) || tree.roots.has(path.split('/')[0])) return [path];
    const earlier: string[] = [];
    for (let n = line - 1; n >= this.bodyLine && earlier.length < 40; n--) earlier.push(...this.statedDirs(this.masked[n - 1], this.masked[n - 1].length));
    for (const d of uniq([...this.statedDirs(text, at), ...earlier])) {
      if (tree.has(`${d}${path}`)) return [`${d}${path}`];
    }
    return [path];
  }

  /**
   * Files the record says its work produced or changed, with the repository and, when the record
   * did the work and merged exactly one PR into that repository, the merge commit:
   * - casxi-build data files and proposals it links;
   * - backticked paths in labelled items (交付 / 交付位置 / 交付物 / 产出 / 位置 / 内容 / 新建 / 新增 /
   *   改动 / 文件 / 仓库/提交, nested items included);
   * - in a batch or closing record, the criterion sections ("## D1：工具链", "## D3 的判断"): a path
   *   that opens a sentence ("`rust-toolchain.toml` 固定 …") or that a change verb governs ("写入
   *   krepi `CONTRIBUTING.md`", "`AGENTS.md:5` 改写为现状", "（入库为 `xtask/src/formal/fixtures/classify/`）");
   * - tables `| 文件 @ `sha` |`, `| 文件（`docs/domains/` 下） | SHA-256 |` (or a "`dir/` 下" line
   *   right before the table) and `| 仓库 | 提交 | 文件 |` (the initial commits of a repository-creation task).
   * Paths written relative to a stated directory are resolved against it (`resolvePaths`). Clauses
   * that exclude a file ("不改 `Cargo.toml`", "`src/number/migration.rs` 的 2 例不在分母内", "…，不入库")
   * are left out. The other paths of the criterion sections, and directories at the top level
   * (`kernel/`), become `candidates`: extractRecords keeps those the record's own merges changed.
   */
  artifacts(kind: RecordKind): Artifact[] {
    const out = new Map<string, Artifact>();
    const add = (a: Artifact) => {
      const key = `${a.repo}:${a.path}`;
      const prev = out.get(key);
      if (!prev || (!prev.sha && a.sha)) out.set(key, { ...a, record: originalPath(this.path) });
    };
    // The record's merges per implementation repository (a single one gives the files their commit).
    const mergeOf = new Map<string, string[]>();
    for (const id of this.merges()) {
      const [repo, sha] = id.split('@');
      mergeOf.set(repo, [...(mergeOf.get(repo) ?? []), sha]);
    }
    const ownShas = new Set([...mergeOf.values()].flat());
    // Only a record that did the work pins its files to its merge: a start record's commits are
    // context ("生成器已在 main 上（krepi #18 → `71af8f7`）").
    const works = isBatchKind(kind) || kind === 'directive';
    const recordSha = (repo: string) => (works && repo !== BUILD && mergeOf.get(repo)?.length === 1 ? mergeOf.get(repo)![0] : undefined);
    const candidates: ArtifactCandidate[] = [];
    const candidate = (path: string, text: string, at: number, line: number) => {
      const sentence = text.slice(Math.max(text.lastIndexOf('。', at), text.lastIndexOf('；', at)) + 1, at);
      const repos = clauseRepos(text, at);
      const every = /三仓|各仓|三个仓库|每个仓库|每仓/.test(sentence);
      for (const repo of repos.length > 0 ? repos : [this.artifactRepo(path, text, at)]) {
        if (!repo || repo === BUILD) continue;
        for (const p of this.resolvePaths(repo, path, text, at, line)) {
          if (!candidates.some(c => c.path === p && c.repos[0] === repo)) candidates.push({ path: p, repos: [repo], ...(every && repos.length === 0 ? { everyRepo: true as const } : {}), line });
        }
      }
    };
    const addPaths = (raw: string, text: string, at: number, line: number, sha?: string, accept = true) => {
      // "`vectors/r02.tsv @ 89f0630，58 条`": a path frozen at a commit.
      const pinned = /^(\S+)\s*@\s*([0-9a-f]{7,40})(?![0-9a-f])/.exec(raw);
      const token = pinned ? pinned[1] : raw;
      if (!pinned && /\s/.test(raw)) return;
      if (pinned) sha = pinned[2].slice(0, 7);
      const t = token.replace(/:\d+(?:[–-]\d+)?$/, '');
      if (TOP_DIR.test(t)) {
        // A top-level directory only as a workspace or a directory the work made ("内核工作区
        // `kernel/`", "`xtask/` 自成工作区", "新建 `xtask/`"), never a scope ("只改 `docs/`").
        const after = text.slice(text.indexOf('`', at + 1) + 1);
        const before = text.slice(0, at);
        const made = CHANGE_BEFORE.test(before) && !/只\s*(?:改|含)\s*$/.test(before);
        if (works && (WORKSPACE_BEFORE.test(before) || WORKSPACE_AFTER.test(after) || made)) candidate(t, text, at, line);
        return;
      }
      for (const p0 of fileTokenPaths(token)) {
        if (!accept) {
          if (works) candidate(p0, text, at, line);
          continue;
        }
        const repo = this.artifactRepo(p0, text, at);
        if (!repo) continue;
        for (const path of this.resolvePaths(repo, p0, text, at, line)) {
          const commit = repo !== BUILD ? (sha ?? recordSha(repo)) : undefined;
          add({ repo, path, ...(commit ? { sha: commit } : {}), ...roleOf(path) });
        }
      }
    };
    // casxi-build data files and proposals linked from the record.
    for (const link of this.md.links()) {
      if (link.line < this.bodyLine) continue;
      const target = resolveDocLink(this.path, link.url);
      if (!target) continue;
      if (target.startsWith('progress/data/')) add({ repo: BUILD, path: target, role: 'data' });
    }
    // Labelled items.
    for (const it of this.items()) {
      if (!it.label || !ARTIFACT_LABEL.test(it.label)) continue;
      for (const link of this.md.links({ line: it.line, endLine: it.endLine })) {
        const target = resolveDocLink(this.path, link.url);
        if (!target) continue;
        const original = originalPath(target);
        if (original.startsWith('docs/proposals/') || original.startsWith('progress/data/')) {
          add({ repo: BUILD, path: target, role: original.startsWith('docs/proposals/') ? 'proposal' : 'data' });
        }
      }
      const text = maskUrls(it.raw);
      // The item's own merge ("…合并为 main `0869cb7`"), not another PR's it mentions.
      const merges = [...text.matchAll(/合并为\s*(?:main\s*)?`([0-9a-f]{7,40})`/g)].map(m => m[1]).filter(x => ownShas.has(x.slice(0, 7)));
      const sha = uniq(merges.map(x => x.slice(0, 7))).length === 1 ? merges[0] : undefined;
      for (const m of text.matchAll(/`([^`\n]+)`/g)) {
        if (/(?:分支|基于|基点)\s*$/.test(text.slice(0, m.index))) continue;
        if (excluded(text, m.index!)) continue;
        const line = it.line + (text.slice(0, m.index).match(/\n/g)?.length ?? 0);
        addPaths(m[1], text, m.index!, line, sha);
      }
    }
    // Criterion sections and the 判据 item of a record that did the work.
    if (!this.legacy && works) {
      const critItems = this.items().filter(it => it.depth === 0 && it.label && /^(?:判据|D\d+(?:\s*[–、]\s*D\d+)*(?:（[^）]*）)?$)/.test(it.label));
      for (const n of this.body()) {
        const sec = this.md.sectionAt(n);
        const inSection = !!sec && sec.depth >= 2 && sec.path.slice(1).some(t => CRITERION_SECTION.test(t));
        if (!inSection && !critItems.some(it => it.line <= n && n <= it.endLine)) continue;
        const text = this.masked[n - 1];
        if (/^\s*(?:#|\|)/.test(text)) continue;
        for (const m of text.matchAll(/`([^`\n]+)`/g)) {
          const at = m.index!;
          const before = text.slice(0, at);
          if (excluded(text, at)) continue;
          if (/(?:分支|基于|基点)\s*$/.test(before)) continue;
          const subject = /(?:^\s*(?:[-*+]|\d+\.)?\s*(?:(?:\*\*)?D\d+(?:\*\*)?\s*：)?\s*|[。；]\s*)$/.test(before);
          const governed = CHANGE_BEFORE.test(before) || CHANGE_AFTER.test(text.slice(at + m[0].length));
          addPaths(m[1], text, at, n, undefined, subject || governed);
        }
      }
    }
    // Tables `| 文件 @ `sha` | … |` and `| 文件（`docs/domains/` 下） | SHA-256 |`.
    // The data directory's file table (T39) and a record's tables of files start with its first column.
    const fileColumn = tableSpec()?.name('T39', 0);
    for (const t of this.md.tables()) {
      if (fileColumn !== undefined && (t.headers[0] ?? '').startsWith(fileColumn)) {
        const head = t.headersRaw[0];
        const sha = /`([0-9a-f]{7,40})`/.exec(head)?.[1];
        // The directory: "（`docs/domains/` 下）" in the header, else "`docs/domains/x/` 下" in the
        // paragraph right before the table.
        let prefix = /（`([^`]+)`\s*下）/.exec(head)?.[1];
        for (let n = t.line - 1; prefix === undefined && n >= this.bodyLine && n >= t.line - 3; n--) {
          const dirs = [...this.masked[n - 1].matchAll(/`([^`\s]+\/)`\s*下/g)].map(m => m[1]);
          if (dirs.length > 0) prefix = dirs[dirs.length - 1];
          else if (this.masked[n - 1].trim() !== '') break;
        }
        for (const row of t.rows) {
          const cell = /`([^`]+)`/.exec(row.cells[0] ?? '')?.[1];
          if (!cell) continue;
          for (const p of artifactPaths(posix.join(prefix ?? '', cell))) {
            const repo = this.opts.paths?.has(p) ? BUILD : this.repo;
            const commit = repo !== BUILD ? (sha ?? recordSha(repo ?? '')) : undefined;
            if (repo) add({ repo, path: p, ...(commit ? { sha: commit } : {}), ...roleOf(p) });
          }
        }
        continue;
      }
      // `| 仓库 | 提交 | 文件 |`: the files of each repository's commit (initial commits).
      const repoCol = t.headers.findIndex(h => /^仓库$/.test(h.trim()));
      const shaCol = t.headers.findIndex(h => /^(?:提交|SHA|commit)$/i.test(h.trim()));
      const fileCol = t.headers.findIndex(h => /^文件/.test(h.trim()));
      if (repoCol < 0 || shaCol < 0 || fileCol < 0) continue;
      for (const row of t.rows) {
        const name = plainText(row.cells[repoCol] ?? '').trim().replace(/^(?:casxi-lab|erthoaers)\//, '');
        const repo = isRepoKey(name) ? normRepo(name) : projectRepo(name);
        const sha = /([0-9a-f]{7,40})/.exec(row.cells[shaCol] ?? '')?.[1];
        if (!repo || repo === BUILD) continue;
        for (const m of (row.cells[fileCol] ?? '').matchAll(/`([^`\s]+)`/g)) {
          for (const p of fileTokenPaths(m[1])) add({ repo, path: p, ...(sha ? { sha: sha.slice(0, 7) } : {}), ...roleOf(p) });
        }
      }
    }
    // "`boot/requirements.md`" written relative to a directory named before: the full path wins.
    const all = [...out.values()];
    const artifacts = all.filter(a => !all.some(b => b !== a && b.repo === a.repo && b.path.endsWith(`/${a.path}`)));
    if (artifacts.length > 0) this.fc.artifacts = 'medium';
    this.candidates = candidates.filter(c => !artifacts.some(a => a.repo === c.repos[0] && (a.path === c.path || a.path.endsWith(`/${c.path}`))));
    return artifacts;
  }

  /** Paths the criterion text names that only git can confirm (see `artifacts`). */
  candidates: ArtifactCandidate[] = [];

  // -- ADRs --

  /**
   * ADRs the record introduces or decides (`adrs`): a decision record's "（ADR-NNNN）" H1, and ADRs
   * the text says the record's decisions went into or came with it ("新增 ADR-x", "采纳 ADR-x",
   * "记入 ADR-x", "ADR-x 也在这个 PR 中提交", "本 PR 中的 ADR-x"). Every other ADR the record names
   * (header bullets, links, running text) is `cited`; the join moves a cited ADR to `adrs` when the
   * same casxi-build commit added both files. "不另写 ADR" and other negated clauses name none.
   */
  adrs(kind: RecordKind): { adrs: EntityId[]; cited: EntityId[] } {
    const out: EntityId[] = [];
    const cited: EntityId[] = [];
    if (kind === 'decision') {
      const m = /（(ADR-\d{4})）/.exec(this.h1Text);
      if (m) out.push(m[1]);
    }
    // Linked ADRs: "[ADR-0040](../../../docs/decisions/0040-….md)", "[决策 3](…/0036-….md#…)".
    for (const link of this.md.links()) {
      if (link.line < this.bodyLine) continue;
      const t = resolveDocLink(this.path, link.url);
      const m = t ? /^docs\/decisions\/(\d{4})-/.exec(t) : undefined;
      if (m) cited.push(`ADR-${m[1]}`);
    }
    for (const n of this.body()) {
      const masked = this.masked[n - 1];
      for (const r of scanRefs(masked, { bareNumbers: false })) {
        if (r.kind !== 'adr') continue;
        if (/不(?:另)?(?:写|新增|立|开)\s*(?:新的?)?\s*$/.test(masked.slice(Math.max(0, r.start - 8), r.start))) continue;
        cited.push(r.id);
      }
      for (const m of masked.matchAll(/(?<!不)(?:新增|采纳|记入)\s*[:：]?\s*\[?(ADR-\d{4})|本\s*PR\s*中的\s*\[?(ADR-\d{4})|(ADR-\d{4})\]?(?:\(\s*\))?\s*(?:也|同时)?(?:在这个|在本|随本)\s*(?:PR|记录)\s*中?(?:提交|合入)/g)) {
        out.push(m[1] ?? m[2] ?? m[3]);
      }
    }
    const adrs = uniq(out);
    if (adrs.length > 0) this.fc.adrs = 'medium';
    return { adrs, cited: uniq(cited).filter(a => !adrs.includes(a)) };
  }

  // -- findings and resolutions --

  sectionKind(line: number): 'new' | 'findings' | undefined {
    const s = this.md.sectionAt(line);
    if (!s || s.depth < 2) return undefined;
    const path = s.path.slice(1);
    if (path.some(t => /^新登记的发现/.test(t))) return 'new';
    if (path.some(t => /^(?:本批)?(?:新登记的)?发现(?:登记)?(?:的处置)?$/.test(t))) return 'findings';
    return undefined;
  }

  findings(kind: RecordKind, tasks: EntityId[] = [], task?: EntityId): { findings: EntityId[]; resolves: EntityId[]; findingTasks?: Record<EntityId, EntityId> } {
    const summary = kind === 'founding' || kind === 'instantiation';
    const registered: string[] = [];
    const resolved: string[] = [];
    // A record about several tasks registers a finding for the task whose section names it.
    const several = tasks.filter(t => TASK_ID.test(t)).length > 1;
    const sectionOf: Record<EntityId, EntityId> = {};
    const owner: FindingOwner = { project: this.info.project, task };
    let line = 0;
    const take = (acts: FindingActs) => {
      const ids = acts.registered.filter(id => findingIds().finding.test(id));
      registered.push(...ids);
      resolved.push(...acts.resolved);
      if (several && ids.length > 0) {
        const task = this.sectionTask(line);
        if (task) for (const id of ids) sectionOf[id] ??= task;
      }
    };
    const stack: { indent: number; region: boolean; registerCtx: boolean }[] = [];
    const DEF = findingIds().def;
    for (const n of this.body()) {
      const raw = this.masked[n - 1];
      const t = raw.trim();
      line = n;
      if (t === '') continue;
      if (t.startsWith('#')) {
        stack.length = 0;
        continue;
      }
      if (t.startsWith('|')) {
        // Table cells are units of their own (owner-decision tables of plan changes).
        if (/^\|[\s:|-]+\|?$/.test(t)) continue;
        for (const cell of t.split(/(?<!\\)\|/).slice(1, -1)) take(classifyFindingText(cell, undefined, summary, owner));
        continue;
      }
      const section = this.sectionKind(n);
      const m = LIST_ITEM.exec(raw);
      let content: string;
      let parent: (typeof stack)[number] | undefined;
      let indent = 0;
      if (m) {
        indent = m[1].length;
        while (stack.length > 0 && stack[stack.length - 1].indent >= indent) stack.pop();
        parent = stack[stack.length - 1];
        content = m[2];
      } else {
        indent = raw.length - raw.trimStart().length;
        if (indent === 0) stack.length = 0;
        parent = stack[stack.length - 1];
        content = t;
      }
      const label = itemLabel(content);
      const labelled = !!label && /发现/.test(label.label) && !/对照/.test(label.label);
      if (labelled) content = label!.rest;
      const region = section !== undefined || labelled || !!parent?.region;
      // A verb as the bullet's label ("- 删去：KD-03（…）；KD-76、KD-77（…）") acts on its id lists.
      const labelVerb = label && !labelled ? (RESOLVE_VERBS.has(label.label) ? 'resolve' : REGISTER_VERBS.has(label.label) ? 'register' : undefined) : undefined;
      const def = DEF.exec(content);
      let acts: FindingActs;
      if (def && (section === 'new' || parent?.registerCtx || (def[2] && /新登记|新增/.test(def[2])))) {
        acts = { registered: [def[1]], resolved: [], sawRegister: true };
      } else {
        acts = classifyFindingText(content, labelVerb ?? (region ? 'register' : undefined), summary, owner);
      }
      take(acts);
      if (m) stack.push({ indent, region, registerCtx: acts.sawRegister || (section === 'new' && indent === 0) || (labelled && /登记/.test(label!.label)) });
    }
    const findings = uniq(registered).sort(byFindingId);
    const resolves = uniq(resolved).sort(byFindingId);
    if (findings.length > 0) this.fc.findings = 'medium';
    if (resolves.length > 0) this.fc.resolves = 'medium';
    const findingTasks = Object.fromEntries(findings.filter(id => sectionOf[id]).map(id => [id, sectionOf[id]]));
    return { findings, resolves, ...(Object.keys(findingTasks).length > 0 ? { findingTasks } : {}) };
  }

  // -- sections about one task --

  /** Task named by the innermost heading (depth ≥ 2) around `line` that names exactly one task. */
  sectionTask(line: number): EntityId | undefined {
    for (let s = this.md.sectionAt(line); s && s.depth >= 2; s = s.parent) {
      const ids = workIdsIn(this.prefixShort(maskUrls(s.title), false)).filter(id => TASK_ID.test(id));
      if (ids.length === 1) return ids[0];
      if (ids.length > 1) return undefined;
    }
    return undefined;
  }

  // -- criteria ticks outside the criteria line --

  statedTicks(kind: RecordKind, task: EntityId | undefined, crit: CriteriaLine | undefined, closes: boolean): StatedTick[] {
    if (this.legacy) return [];
    const own = task && TASK_ID.test(task) ? task : undefined;
    const out: StatedTick[] = [];
    const keysOf = (list: string) => expandCriteria(list.replace(/\s+/g, ''));
    for (const n of this.body()) {
      const t = this.masked[n - 1].trim();
      if (t === '' || t.startsWith('#') || t.startsWith('|')) continue;
      if (own) {
        for (const m of t.matchAll(START_TICKS)) out.push({ task: own, keys: keysOf(m[1]), line: n, in: 'start', from: 'line-note', confidence: 'medium' });
      }
      if (crit && n === crit.line) continue;
      const tick = TICK_LINE.exec(t);
      if (tick && !/未/.test(tick[1])) {
        const target = this.sectionTask(n) ?? own;
        if (target) out.push({ task: target, keys: keysOf(tick[2]), line: n, in: 'this', from: 'section-line', confidence: 'high' });
      }
      const all = (kind === 'close' || closes) && own ? ALL_TICKED.exec(t) : null;
      if (all) out.push({ task: own!, keys: keysOf(all[1]), line: n, in: 'this', from: 'close-summary', confidence: 'low' });
    }
    const results = kind === 'start' && own ? this.md.section(START_RESULTS) : undefined;
    if (results) {
      for (const it of this.md.listItems(results)) {
        if (it.depth !== 0) continue;
        const m = /^(?:\*\*)?(D\d+)(?:\*\*)?\s*[：:]/.exec(it.raw.split('\n')[0]);
        if (m) out.push({ task: own!, keys: [m[1]], line: it.line, in: 'this', from: 'start-results', confidence: 'medium' });
      }
    }
    return mergeTicks(out);
  }

  // -- denominators (start records) --

  /**
   * The 分母清单 of a start record: per criterion key the first line of its item (several keys on one
   * line, "- D2：5 例。D3：2 例。", are split at each `Dn：`), the counts it names (`counts`, outside
   * parentheses, "其中 …" breakdowns left out) and its `total`: the "共 N 项" figure, else the only
   * count, else the count of the first `；`-clause when it is alone there and the largest.
   */
  denominators(): Record<string, { total?: number; text?: Md; counts?: number[] }> | undefined {
    const s = this.md.section(/^分母清单/, 2);
    if (!s) return undefined;
    const out: Record<string, { total?: number; text?: Md; counts?: number[] }> = {};
    // "在 93 项内" refers to another list; it is not a count of this one.
    const COUNT = /(?<!在\s*)(?<![\d,])(\d[\d,]*)\s*(?:个|项|条|处|例|行|段|份|组|次)(?!内)/g;
    const counts = (x: string) => [...x.matchAll(COUNT)].map(m => Number(m[1].replace(/,/g, '')));
    const put = (key: string, first: string, bold?: string) => {
      if (out[key]) return;
      const plain = stripParens(plainText(first)).replace(/^D\d+\s*[：，,]?\s*/, '');
      const clauses = plain.split(/[；;]/).filter(c => !/^\s*其中/.test(c));
      const all = counts(clauses.join('；'));
      const sum = /共\s*(\d[\d,]*)\s*(?:个|项|条|处|例|行|段|份|组)/.exec(plain);
      const b = bold ? counts(bold) : [];
      const head = counts(clauses[0] ?? '');
      const total = sum ? Number(sum[1].replace(/,/g, ''))
        : b.length === 1 ? b[0]
        : all.length === 1 ? all[0]
        : head.length === 1 && head[0] === Math.max(...all) ? head[0] : undefined;
      const text = plainText(first).replace(/^D\d+\s*[：，,]?\s*/, '').slice(0, 240);
      out[key] = { ...(total !== undefined ? { total } : {}), ...(text ? { text } : {}), ...(all.length > 0 ? { counts: uniq(all) } : {}) };
    };
    /** "D2：5 例。D3：2 例。" → [D2, "D2：5 例。"], [D3, "D3：2 例。"]. */
    const keyed = (line: string): [string, string][] => {
      const at = [...line.matchAll(/(?<=^|[。；;]\s*)(?:\*\*)?(D\d+)(?:\*\*)?\s*：/g)].map(m => ({ key: m[1], i: m.index! }));
      return at.map((x, k) => [x.key, line.slice(x.i, at[k + 1]?.i ?? line.length).replace(/[；;]\s*$/, '')]);
    };
    for (const it of this.md.listItems(s)) {
      if (it.depth !== 0) continue;
      const first = it.raw.split('\n')[0];
      const m = /^(\*\*)?(D\d+)(?:\*\*)?\s*(?:[：，,]|（)/.exec(first);
      if (!m) continue;
      const parts = keyed(first);
      if (parts.length > 1) {
        for (const [key, text] of parts) put(key, text);
        continue;
      }
      const bold = m[1] ? /^\*\*([^*]+)\*\*/.exec(first)?.[1] : undefined;
      put(m[2], first, bold);
    }
    for (let n = s.bodyLine; n <= s.endLine; n++) {
      const t = this.masked[n - 1].trim();
      if (t === '' || LIST_ITEM.test(this.masked[n - 1])) continue;
      for (const clause of t.split(/；/)) {
        const m = /^(D\d+)：(.*)$/.exec(clause.trim().replace(/[。]$/, ''));
        if (m) put(m[1], m[2]);
      }
    }
    if (Object.keys(out).length === 0) return undefined;
    this.fc.denominators = Object.values(out).every(v => v.total !== undefined) ? 'high' : 'medium';
    return out;
  }

  // -- budget use as stated --

  /**
   * The record's own statement of PR budget use (records of the task's work only): "这是预算 3 个 PR
   * 中的第 2 个", "PR 共用 3 个（…），预算 4 个", "预算：M（≤2 PR），用 2 个", "预算：S，1 批，用 1",
   * "合计按 1 个 PR 计，已用完", "实现仓库 0 个 PR", "PR 1 个（本记录所在的 casxi-build PR…）".
   * The last statement of the record wins.
   */
  budgetStated(kind: RecordKind): { used: number; limit?: number; text: Md } | undefined {
    if (this.legacy || !(isBatchKind(kind) || kind === 'directive')) return undefined;
    let found: { used: number; limit?: number; text: Md } | undefined;
    const sentence = (t: string, at: number) => {
      const start = Math.max(t.lastIndexOf('。', at - 1), t.lastIndexOf('；', at - 1)) + 1;
      return plainText(t.slice(start, sentenceEnd(t, at))).replace(/^\s*[-*]\s+/, '').trim().slice(0, 160);
    };
    for (const n of this.body()) {
      const t = this.masked[n - 1];
      if (!/预算|PR\s*共用/.test(t)) continue;
      const nth = /预算\s*(\d+)\s*个\s*PR\s*中的第\s*(\d+)\s*个/.exec(t);
      const shared = /PR\s*共用\s*(\d+)\s*个[^。；]*?预算\s*(\d+)\s*个/.exec(t);
      if (nth) found = { used: Number(nth[2]), limit: Number(nth[1]), text: sentence(t, nth.index) };
      else if (shared) found = { used: Number(shared[1]), limit: Number(shared[2]), text: sentence(t, shared.index) };
      const at = t.search(/预算/);
      if (at < 0) continue;
      const rest = t.slice(at, sentenceEnd(t, at));
      const limit = /≤\s*(\d+)/.exec(rest)?.[1];
      const used = /(?:，|,|\s)用\s*(\d+)\s*(?:个|批)?/.exec(rest)?.[1]
        ?? /合计按\s*(\d+)\s*个\s*PR\s*计[^。；]*已用完/.exec(rest)?.[1]
        ?? /实现仓库\s*(\d+)\s*个\s*PR/.exec(rest)?.[1]
        ?? /(?:，|,)\s*PR\s*(\d+)\s*个[（(]本记录所在/.exec(rest)?.[1];
      if (used !== undefined) found = { used: Number(used), ...(limit ? { limit: Number(limit) } : {}), text: sentence(t, at) };
    }
    return found;
  }

  // -- kind-specific extras --

  extras(kind: RecordKind): Partial<RecordExtra> {
    if (kind === 'founding' || kind === 'instantiation') {
      const ps = uniq([...this.h1Text.matchAll(/(?<![A-Za-z])(krepi|kalyx|kosmo|kyto|koine|kyma)(?![A-Za-z])/g)].map(m => m[1] as ProjectId));
      this.fc.projects = 'high';
      return { projects: ps.length > 0 ? ps : [this.info.project] };
    }
    if (kind === 'checkpoint') {
      const m = /检查点记录：(\S+)\s+(v\d[^（\s]*)/.exec(this.h1Text);
      if (!m) return {};
      const repo = projectRepo(m[1]) ?? m[1];
      const tagBullet = this.bullet(/^标签$/);
      const sha = tagBullet ? /指向[^`]*`([0-9a-f]{7,40})`/.exec(tagBullet.value)?.[1] : undefined;
      this.fc.tag = 'high';
      if (sha) this.fc.commit = 'high';
      return { tag: `${repo}@${m[2]}`, ...(sha ? { commit: `${repo}@${sha.slice(0, 7)}` } : {}) };
    }
    if (kind === 'sample') {
      const m = /^(.+?)的(到货|开箱|下单)/.exec(this.h1Text);
      if (!m) return {};
      this.fc.sample = 'medium';
      this.fc.event = 'high';
      return { sample: m[1].trim(), event: m[2] === '到货' ? 'arrived' : m[2] === '开箱' ? 'unboxed' : 'ordered' };
    }
    return {};
  }

  // -- front matter --

  applyFrontMatter(r: ParsedRecord): void {
    const d = this.md.frontMatter.data;
    if (!d) return;
    r.fromFrontMatter = true;
    const fm = (field: RecordField) => { this.fc[field] = 'front-matter'; };
    const strs = (v: unknown): string[] | undefined => (Array.isArray(v) && v.every(x => typeof x === 'string') ? v as string[] : undefined);
    const rules = this.opts.rules;
    if (rules?.recordKeys) {
      for (const key of Object.keys(d)) if (!rules.recordKeys.has(key)) this.warn('warning', 'record-front-matter-key', `unknown front matter key ${key}`, 1);
    }
    if (typeof d.kind === 'string') {
      const own = KIND_SET.has(d.kind) && !DERIVED_KINDS.has(d.kind as RecordKind);
      if (rules?.recordKinds ? !rules.recordKinds.has(d.kind) : !own) {
        this.warn('warning', 'record-front-matter-value', `unknown kind ${d.kind}`, 1);
      } else if (!own) {
        this.warn('info', 'record-front-matter-differs', `front matter kind ${d.kind} has no record kind of its own here; read as ${r.recordKind}`, 1);
      } else {
        if (d.kind !== r.recordKind && !HEAD_ONLY_KINDS.has(d.kind)) this.warn('info', 'record-front-matter-differs', `front matter kind ${d.kind}, derived ${r.recordKind}`, 1);
        r.recordKind = d.kind as RecordKind;
        fm('kind');
      }
    } else {
      this.warn('warning', 'record-front-matter-value', 'front matter without kind', 1);
    }
    if (typeof d.date === 'string') { r.day = d.date; fm('date'); }
    if (typeof d.date_end === 'string') r.dayEnd = d.date_end;
    if (typeof d.task === 'string') {
      if (r.task && r.task !== d.task) this.warn('warning', 'record-front-matter-differs', `front matter task ${d.task}, the H1 names ${r.task}`, 1);
      r.task = d.task;
      fm('task');
    } else if (r.task !== undefined && r.recordKind === 'plan-change' && d.task === undefined && strs(d.tasks) && (r.extra.fileDay ?? '') < SPEC_GATE_FROM) {
      // A plan change before the effective day that writes tasks and still no task: the backfill (koine/0.3/C00/T00–T04,
      // ADR-0081 decision 26) wrote task on each of them that is a task's, its line judging row by row, so this one is
      // the stage-level, cross-task kind, which has no task (docs/governance/metadata.md#历史记录; decision 5), not the
      // task or milestone its H1 names (DD-347). One the text gives no task is left as it is. From the effective day on,
      // the text's reading goes with the switch (koine/0.3/A02/T01).
      delete r.task;
      fm('task');
    }
    const tasks = strs(d.tasks);
    if (tasks) { r.tasks = uniq([...(r.task ? [r.task] : []), ...tasks]); fm('tasks'); }
    if (typeof d.batch === 'number') {
      if (r.batch !== undefined && r.batch !== d.batch) this.warn('warning', 'record-front-matter-differs', `front matter batch ${d.batch}, derived ${r.batch}`, 1);
      r.batch = d.batch;
      fm('batch');
    }
    const checked = strs(d.criteria_checked);
    if (checked) {
      if (this.extraCriteria && this.extraCriteria.join() !== checked.join()) {
        this.warn('warning', 'record-front-matter-differs', `criteria_checked [${checked.join(', ')}] but the criteria line ticks [${this.extraCriteria.join(', ')}]`, 1);
      }
      r.checked = checked;
      fm('criteria');
    }
    if (typeof d.criteria_unchecked === 'number') { r.unchecked = d.criteria_unchecked; fm('criteria'); }
    if (d.criteria_progress && typeof d.criteria_progress === 'object' && !Array.isArray(d.criteria_progress)) {
      r.progress = Object.fromEntries(Object.entries(d.criteria_progress as Record<string, unknown>).map(([k, v]) => [k, String(v)]));
      fm('progress');
    }
    if (typeof d.closes === 'boolean') { r.closes = d.closes; fm('closes'); }
    for (const [key, field] of [['prs', 'prs'], ['merges', 'merges'], ['adrs', 'adrs'], ['findings', 'findings'], ['resolves', 'resolves'], ['baseline', 'baseline']] as const) {
      const v = strs(d[key]);
      // `koine#N`, `koine@sha` name the casxi-build repository under its new name (normRepo).
      if (v) { r[field] = field === 'prs' || field === 'merges' || field === 'baseline' ? v.map(x => x.replace(/^([a-z][a-z-]*)(?=[#@])/, k => normRepo(k))) : v; fm(field); }
    }
    const arts = strs(d.artifacts);
    if (arts) { r.artifacts = arts.map(s => ({ ...parseArtifactRef(s), record: r.id })); fm('artifacts'); }
    if (d.denominators && typeof d.denominators === 'object' && !Array.isArray(d.denominators)) {
      r.denominators = Object.fromEntries(Object.entries(d.denominators as Record<string, unknown>).map(([k, v]) => [k, typeof v === 'number' ? { total: v } : { text: String(v) }]));
      fm('denominators');
    }
    if (strs(d.projects)) { r.extra.projects = strs(d.projects) as ProjectId[]; fm('projects'); }
    if (typeof d.tag === 'string') { r.extra.tag = d.tag; fm('tag'); }
    if (typeof d.commit === 'string') { r.extra.commit = d.commit; fm('commit'); }
    if (typeof d.sample === 'string') { r.extra.sample = d.sample; fm('sample'); }
    // The values are metadata.md's (the event row of its table of keys by kind); without them none is read.
    if (enumerated(rules?.sampleEvent, d.event)) { r.extra.event = d.event; fm('event'); }
    const context = strs(d.context);
    if (context) r.extra.context = context.map(parseContextEntry);
    this.applyNewKeys(r, d);
  }

  /**
   * The keys of ADR-0081 that no older field holds (S01; the fields of HistoryRecord after
   * `answers`'s comment): read as written when the value has the key's shape, else not read; a key
   * the record does not write stays absent (a missing key is none, not 0).
   */
  private applyNewKeys(r: ParsedRecord, d: Record<string, unknown>): void {
    const strs = (v: unknown): string[] | undefined => (Array.isArray(v) && v.every(x => typeof x === 'string') ? v as string[] : undefined);
    const nat = (v: unknown): number | undefined => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : undefined);
    const map = <T>(v: unknown, item: (x: unknown) => x is T): Record<string, T> | undefined => {
      if (v === null || typeof v !== 'object' || Array.isArray(v)) return undefined;
      const e = Object.entries(v as Record<string, unknown>);
      return e.every(([, x]) => item(x)) ? Object.fromEntries(e) as Record<string, T> : undefined;
    };
    const repo = (x: string) => x.replace(/^([a-z][a-z-]*)(?=[#@])/, k => normRepo(k));
    const others = strs(d.criteria_others);
    if (others) r.criteriaOthers = others;
    const used = nat(d.budget_used);
    if (used !== undefined) r.budgetUsed = used;
    const budgetPrs = strs(d.budget_prs);
    if (budgetPrs) r.budgetPrs = budgetPrs.map(repo);
    const gate = nat(d.gate_runs_used);
    if (gate !== undefined) r.gateRunsUsed = gate;
    const rows = map(d.artifact_rows, (x): x is number => nat(x) !== undefined);
    if (rows) r.artifactRows = rows;
    const sums = map(d.artifact_sha256, (x): x is string => typeof x === 'string');
    if (sums) r.artifactSha256 = sums;
    for (const key of ['absorbs', 'rejects', 'defers'] as const) {
      const v = strs(d[key]);
      if (v) r[key] = v;
    }
    const plan = map(d.batches, (x): x is string[] => strs(x) !== undefined);
    if (plan) r.batchPlan = plan;
    if (Array.isArray(d.reviews)) {
      const reviews = d.reviews.map(x => review(x, repo));
      if (reviews.every(x => x !== undefined)) r.reviews = reviews as RecordReview[];
    }
    if (typeof d.result === 'string' && d.result !== '') r.result = d.result as Result;
    const answers = strs(d.answers);
    if (answers) r.answers = answers;
  }

  private extraCriteria?: string[];
  /** The info `record-batch-missing` of `batch`, withdrawn when the front matter gives the number. */
  private batchMissing?: Diagnostic;

  // -- everything --

  read(): ParsedRecord {
    const { day, dayEnd } = this.dates();
    const crit = findCriteriaLine(this.lines, this.bodyLine);
    const nature = this.nature();
    const kindR = detectKind(this.info, this.h1Text, nature);
    const kind = kindR.kind;
    this.fc.kind = kindR.confidence;
    // A kind read from the head only (HEAD_ONLY_KINDS) has no title rule to match or to differ from: no info on either.
    const headOnly = !this.opts.prose && HEAD_ONLY_KINDS.has(String(this.md.frontMatter.data?.kind));
    if (kindR.rule === 'fallback' && !headOnly) this.warn('info', 'record-kind-fallback', `no kind rule matched; read as ${kind}`, this.h1?.line);
    if (!this.h1) this.warn('warning', 'record-no-h1', 'no H1 heading', 1);
    const { task, tasks } = this.tasks(kind);
    const batch = this.batch(kind);
    let closes = kind === 'close' || !!crit?.closes;
    if (kind === 'close') this.fc.closes = 'high';
    else if (crit?.closes) this.fc.closes = 'high';
    if (this.legacy) closes = false;
    let checked: string[] = [];
    let unchecked: number | undefined;
    let progress: Record<string, string> = {};
    const looseProgress: string[] = [];
    if (crit) {
      checked = crit.checked;
      unchecked = crit.unchecked;
      this.extraCriteria = checked;
      this.fc.criteria = 'high';
      progress = parseProgress(crit.prose, looseProgress);
      if (Object.keys(progress).length > 0 || looseProgress.length > 0) this.fc.progress = 'low';
    }
    const { own: prs, mentioned: mentionedPrs, self: selfPr } = this.prSplit(kind, batch, crit, task);
    const { findings, resolves, findingTasks } = this.findings(kind, tasks, task);
    const ticks = this.statedTicks(kind, task, crit, closes);
    const denominators = kind === 'start' ? this.denominators() : undefined;
    const { adrs, cited: citedAdrs } = this.adrs(kind);
    const budgetStated = this.budgetStated(kind);
    const record: ParsedRecord = {
      id: originalPath(this.path),
      kind: 'record',
      title: this.h1Text || this.info.name,
      project: this.info.project,
      src: this.src(this.h1?.line ?? 1),
      dir: this.info.dir,
      ...(day ? { day } : {}),
      ...(dayEnd ? { dayEnd } : {}),
      recordKind: kind,
      ...(task ? { task } : {}),
      tasks,
      ...(batch !== undefined ? { batch } : {}),
      checked,
      ...(unchecked !== undefined ? { unchecked } : {}),
      progress,
      ...(looseProgress.length > 0 ? { looseProgress: uniq(looseProgress) } : {}),
      closes,
      prs,
      ...(mentionedPrs.length > 0 ? { mentionedPrs } : {}),
      merges: this.merges(),
      baseline: this.baseline(),
      artifacts: this.artifacts(kind),
      adrs,
      ...(citedAdrs.length > 0 ? { citedAdrs } : {}),
      findings,
      resolves,
      ...(denominators ? { denominators } : {}),
      ...(budgetStated ? { budgetStated } : {}),
      amendedBy: [],
      fromFrontMatter: false,
      confidence: 'high',
      extra: {
        ...(this.info.fileDay ? { fileDay: this.info.fileDay } : {}),
        ...(this.info.slug ? { slug: this.info.slug } : {}),
        ...(nature ? { nature } : {}),
        ...(crit ? { criteriaLine: crit.line, criteriaState: crit.checked.length > 0 ? 'checked' : crit.uncounted ? 'unchecked-uncounted' : 'unchecked' } : {}),
        ...(ticks.length > 0 ? { ticks } : {}),
        ...(findingTasks ? { findingTasks } : {}),
        ...(selfPr ? { selfPr: true as const } : {}),
        ...this.extras(kind),
      },
      fieldConfidence: this.fc,
    };
    if (!this.opts.prose) this.applyFrontMatter(record);
    // A batch number read from the front matter is the record's batch number (TS-09): nothing is missing.
    if (record.batch !== undefined && this.batchMissing) this.diagnostics.splice(this.diagnostics.indexOf(this.batchMissing), 1);
    if (this.md.frontMatter.error) this.warn('warning', 'record-front-matter-invalid', `front matter ignored: ${this.md.frontMatter.error}`, this.md.frontMatter.errorLine ?? 1);
    record.confidence = overallConfidence(record, kindR, this.legacy);
    return record;
  }
}

/** One item of `reviews` (ADR-0081 decision 16) when it has the item's shape, else undefined; `repo` names `koine` `casxi-build`. */
function review(x: unknown, repo: (s: string) => string): RecordReview | undefined {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return undefined;
  const v = x as Record<string, unknown>;
  const str = (k: string) => (typeof v[k] === 'string' ? v[k] as string : undefined);
  if (typeof v.round !== 'number' || !Number.isInteger(v.round) || !str('role') || !str('verdict') || !str('sha256')) return undefined;
  return {
    round: v.round, role: str('role')!,
    ...(str('lens') ? { lens: str('lens')! } : {}),
    ...(str('commit') ? { commit: repo(str('commit')!) } : {}),
    ...(str('draft_sha256') ? { draftSha256: str('draft_sha256')! } : {}),
    verdict: str('verdict')!, sha256: str('sha256')!,
    ...(str('pr') ? { pr: repo(str('pr')!) } : {}),
  };
}

function overallConfidence(r: ParsedRecord, kind: KindResult, legacy: boolean): Confidence {
  if (r.fromFrontMatter) return 'front-matter';
  if (r.recordKind === 'ledger') return 'medium';
  if (legacy) return r.task && r.fieldConfidence.task !== 'low' ? 'medium' : 'low';
  if (TASK_KINDS.has(r.recordKind) && !r.task && !isPlanning(r.extra.nature)) return 'low';
  if (kind.confidence !== 'high' || r.fieldConfidence.task === 'medium') return 'medium';
  return 'high';
}

/**
 * "不变", "不改", "没有改": the clause names files that were not produced; "不带入", "不在分母内",
 * "不入库": files the work leaves out ("`src/number/migration.rs` 的 2 例不在分母内").
 */
const NEGATED = /不变(?![式量性])|不改|未改|没有改|不新增|不动|无需改动|没有改动|不涉及|不带入|不在分母|不入库/;
/** The clause right after the path excludes it too ("`as-scout.md`，不入库"). */
const EXCLUDED_AFTER = /^[，,]\s*(?:都|均|也|皆)?(?:不入库|不带入|不在分母)/;

/** Whether the path at `at` of `text` is in a clause that excludes it (see NEGATED). */
function excluded(text: string, at: number): boolean {
  if (NEGATED.test(clauseAround(text, at))) return true;
  const ends = ['。', '；', '，'].map(c => text.indexOf(c, at)).filter(i => i !== -1);
  return ends.length > 0 && EXCLUDED_AFTER.test(text.slice(Math.min(...ends)));
}

/** Section titles of a criterion: "D1：工具链", "D1（勾选）", "D1–D3：…", "D3 的判断", "判据". */
const CRITERION_SECTION = /^(?:D\d+(?:\s*[–、]\s*D\d+)*\s*(?:[：:（]|的)|判据)/;

/** Words that make a top-level directory a workspace or a new directory (see `artifacts`). */
const WORKSPACE_BEFORE = /(?:工作区|顶层|新建|建立)\s*$/;
const WORKSPACE_AFTER = /^\s*(?:[（(][^）)]*[）)])?\s*(?:自成|是|为)?(?:工作区|目录)/;

/** A directory at the top level of a repository (`kernel/`, `xtask/`); a candidate only (`artifacts`). */
const TOP_DIR = /^(?!(?:artifacts|worktrees|work|target)\/)[A-Za-z0-9_][A-Za-z0-9_.-]*\/$/;

/** Every repository named in the `。`/`；`-clause of `text` before `at` ("kosmo、kalyx 新建 `xtask/`"). */
function clauseRepos(text: string, at: number): string[] {
  const start = Math.max(text.lastIndexOf('。', at - 1), text.lastIndexOf('；', at - 1)) + 1;
  return uniq([...text.slice(start, at).matchAll(REPO_WORD)].map(m => m[1] ?? BUILD));
}

/** casxi-build directories (a path there is casxi-build's unless the clause names a repository). */
const BUILD_DIRS = /^(?:progress|plans|templates|docs\/(?:decisions|proposals|governance|research|architecture|product))\//;

/** Labels of the items that list what a batch produced. */
const ARTIFACT_LABEL = /^(?:交付|交付位置|交付物|产出|位置|内容|新建|新增|改动(?:文件)?|文件|仓库\s*\/\s*提交)(?:（[^）]*）)?$/;

/** A change verb right before a path ("写入 krepi `CONTRIBUTING.md`") or after it in its clause ("`AGENTS.md:5` 改写为现状"). */
const CHANGE_BEFORE = /(?:写入|写在|写进|放在|冻结为|改写|新建|新增|加入|加上|改|删去|删除|生成|更新|修订|补入|入库为|入库[^，。；`（(]{0,4}[（(])\s*(?:(?:casxi-build|krepi|kalyx|kosmo|kyto|kyma)\s*)?(?:的\s*)?$/;
const CHANGE_AFTER = /^[^，。；`]{0,24}?(?:改写|写入|新建|新增|加入|加上|删去|去掉|固定|改为|生成|更新|修订|补上|增加|替换|加标记)/;

/**
 * Top-level files of a repository (`AGENTS.md`, `rust-toolchain.toml`, `Cargo.toml`, `.gitignore`).
 * Other bare names (`lib.rs`, `contract.md`, `cases.json`) are basenames under a directory the
 * text names elsewhere, or scratch files; they are not listed.
 */
const TOP_FILE = /^(?:[A-Z][A-Z0-9_-]*\.md|LICENSE(?:-[A-Z0-9]+)?|Cargo\.(?:toml|lock)|[a-z-]*toolchains?\.toml|(?:clippy|rustfmt|deny)\.toml|lean-toolchain|lakefile\.(?:lean|toml)|\.gitignore|\.gitattributes)$/;

/** Paths of a backticked token: `artifactPaths`, plus top-level files and `path:line` references. */
function fileTokenPaths(token: string): string[] {
  const t = token.replace(/:\d+(?:[–-]\d+)?$/, '');
  if (!t.includes('/')) return TOP_FILE.test(t) ? [t] : [];
  return artifactPaths(t);
}

/** The `。`/`；`/`，`-clause of `text` around offset `at`. */
function clauseAround(text: string, at: number): string {
  const start = Math.max(text.lastIndexOf('。', at), text.lastIndexOf('；', at), text.lastIndexOf('，', at)) + 1;
  const ends = ['。', '；', '，'].map(c => text.indexOf(c, at)).filter(i => i !== -1);
  return text.slice(start, ends.length > 0 ? Math.min(...ends) : text.length);
}

/** Paths in a backticked token: `{a,b}` expanded; only file-like tokens (an extension, or a trailing `/` after two or more segments). */
export function artifactPaths(token: string): string[] {
  if (!/^[A-Za-z0-9_.][A-Za-z0-9_.{}\/,+-]*$/.test(token) || !token.includes('/')) return [];
  if (/^(?:artifacts|worktrees|work|\.\.?)\//.test(token)) return [];
  const brace = /^(.*)\{([^{}]*)\}(.*)$/.exec(token);
  const expanded = brace ? brace[2].split(',').map(x => `${brace[1]}${x}${brace[3]}`) : [token];
  return expanded.filter(p => !/[{},]/.test(p) && (/^[^/]+\/[^/]+.*\/$/.test(p) || /\.[A-Za-z][A-Za-z0-9]{0,7}$/.test(p)));
}

/** Role of an artifact by its path (an archived file's by its original path, lib/archive.ts). */
function roleOf(at: string): { role?: string } {
  const path = originalPath(at);
  if (path.startsWith('docs/proposals/')) return { role: 'proposal' };
  if (path.startsWith('progress/data/')) return { role: 'data' };
  if (path.startsWith('docs/decisions/')) return { role: 'ADR' };
  const base = posix.basename(path);
  if (base === 'contract.md') return { role: 'contract' };
  if (base === 'requirements.md') return { role: 'requirements' };
  return {};
}

/** `krepi@dc973a0:docs/x.md`, `krepi:docs/x.md` or a casxi-build path → Artifact. */
export function parseArtifactRef(s: string): Artifact {
  const a = /^([a-z][a-z-]*)@([0-9a-f]{7,40}):(.+)$/.exec(s);
  if (a) return { repo: normRepo(a[1]), sha: a[2], path: a[3], ...roleOf(a[3]) };
  const b = /^([a-z][a-z-]*):(.+)$/.exec(s);
  if (b) return { repo: normRepo(b[1]), path: b[2], ...roleOf(b[2]) };
  return { repo: BUILD, path: s, ...roleOf(s) };
}

// ---- context entries ----

const OTHER_REPOSITORY = /^([a-z][a-z0-9-]*)@([0-9a-f]{7,40}):(.+)$/;
/** The lines an entry names at the end of its path (scripts/check_metadata.py CONTEXT_LINES). */
const CONTEXT_LINES = /:(\d+)(?:[-–](\d+))?$/;

/**
 * Split a `context` entry as written (docs/governance/metadata.md, 上下文条目): the repository (koine is
 * `casxi-build`, also when written `koine@<commit>:<path>`), the commit the entry names, the path
 * without a leading `./` (which the check lets through: `./plans/koine.md` is `plans/koine.md`), and
 * the anchor or the lines (ADR-0070 decision 4). The lines are a `:<line>` or `:<first>–<last>`
 * (`-` too) at the end of an entry without an anchor, the first at least 1 and the last not before
 * it, as the check reads them; anything else stays in the path.
 */
export function parseContextEntry(entry: string): ContextEntry {
  const hash = entry.indexOf('#');
  let target = hash < 0 ? entry : entry.slice(0, hash);
  let lines: { line: number; endLine: number } | undefined;
  const l = hash < 0 ? CONTEXT_LINES.exec(target) : null;
  if (l) {
    const line = Number(l[1]), endLine = Number(l[2] ?? l[1]);
    if (line >= 1 && endLine >= line) {
      lines = { line, endLine };
      target = target.slice(0, l.index);
    }
  }
  const m = OTHER_REPOSITORY.exec(target);
  const bare = (path: string) => path.replace(/^(?:\.\/)+/, '');
  return {
    entry,
    ...(m ? { repo: normRepo(m[1]), rev: m[2], path: bare(m[3]) } : { repo: BUILD, path: bare(target) }),
    ...(hash < 0 ? {} : { anchor: entry.slice(hash + 1) }),
    ...lines,
  };
}

// ---- public parse ----

/** Parse one history record (any commit). Undefined record when `path` is not under progress/history. */
export function parseRecord(path: string, text: string, ctx: ParseCtx, opts: RecordOptions = {}): RecordResult {
  const info = recordPathInfo(path);
  const diagnostics: Diagnostic[] = [];
  if (!info) return { diagnostics };
  const reader = new RecordReader(path, info, parseMd(text), ctx, opts, diagnostics);
  const record = reader.read();
  return { record, diagnostics, ...(reader.candidates.length > 0 && record.fieldConfidence.artifacts !== 'front-matter' ? { candidates: reader.candidates } : {}) };
}

/** Sort key of a record within its task: day, then path. */
const seriesKey = (r: ParsedRecord) => `${r.day ?? r.extra.fileDay ?? ''}\0${r.id}`;

/**
 * Fill fields that need the task's other records: the batch number of a close record that does
 * not state it (the last earlier batch number + 1, else the number of earlier batch records + 1)
 * and the count of "本批未勾选判据" (1 + the immediately preceding batches without ticks). Both are
 * marked 'medium' and reported as info diagnostics.
 */
export function inferRecordSeries(records: ParsedRecord[], ctx?: ParseCtx): Diagnostic[] {
  const out: Diagnostic[] = [];
  const byTask = new Map<string, ParsedRecord[]>();
  for (const r of records) if (r.task && !r.fromFrontMatter) (byTask.get(r.task) ?? byTask.set(r.task, []).get(r.task)!).push(r);
  for (const list of byTask.values()) {
    list.sort((a, b) => (seriesKey(a) < seriesKey(b) ? -1 : 1));
    list.forEach((r, i) => {
      const earlier = list.slice(0, i).filter(x => x.recordKind === 'batch' || x.recordKind === 'decision' || x.recordKind === 'close');
      if (r.recordKind === 'close' && r.batch === undefined) {
        const last = Math.max(0, ...earlier.map(x => x.batch ?? 0));
        r.batch = last > 0 ? last + 1 : earlier.length + 1;
        r.fieldConfidence.batch = 'medium';
        out.push(diag('info', 'record-batch-inferred', `${r.id}: batch ${r.batch} inferred from ${earlier.length} earlier batch record(s)`, ctx?.src(r.src?.path ?? r.id, r.src?.line)));
      }
      if (r.extra.criteriaState === 'unchecked-uncounted' && r.unchecked === undefined) {
        let streak = 1;
        for (let k = earlier.length - 1; k >= 0 && earlier[k].checked.length === 0 && earlier[k].extra.criteriaLine; k--) streak++;
        r.unchecked = streak;
        r.fieldConfidence.criteria = 'medium';
        out.push(diag('info', 'record-unchecked-inferred', `${r.id}: "本批未勾选判据" counted as the ${streak}. unchecked batch`, ctx?.src(r.src?.path ?? r.id, r.extra.criteriaLine)));
      }
    });
  }
  return out;
}

/**
 * A finding is registered once: when several records claim it (a later record narrating
 * "登记为 KD-34–KD-36" or "末尾追加 KD-47–KD-55"), the earliest record by the time it was added
 * (then day, then path) keeps it. Resolutions are not deduplicated: a start record absorbing a
 * finding and the close that deletes it are both resolution events. Run after `attachRecordGit`.
 */
export function dedupeFindingActs(records: ParsedRecord[], ctx?: ParseCtx): Diagnostic[] {
  const out: Diagnostic[] = [];
  const order = [...records].sort((a, b) => {
    const ka = `${a.addedAt ? Date.parse(a.addedAt) : Number.MAX_SAFE_INTEGER}`.padStart(16, '0') + seriesKey(a);
    const kb = `${b.addedAt ? Date.parse(b.addedAt) : Number.MAX_SAFE_INTEGER}`.padStart(16, '0') + seriesKey(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  for (const field of ['findings'] as const) {
    const first = new Map<string, ParsedRecord>();
    for (const r of order) {
      if (r.fromFrontMatter) continue;
      const keep: string[] = [];
      for (const id of r[field]) {
        const owner = first.get(id);
        if (!owner) {
          first.set(id, r);
          keep.push(id);
        } else {
          out.push(diag('info', 'record-finding-repeated', `${r.id}: ${id} is ${field === 'findings' ? 'registered' : 'resolved'} by the earlier ${owner.id}; dropped here`, ctx?.src(r.src?.path ?? r.id, r.src?.line)));
        }
      }
      r[field] = keep;
      if (keep.length === 0) delete r.fieldConfidence[field];
    }
  }
  return out;
}

/**
 * Join casxi-build's first-parent log (oldest first, changes under progress/history, archived or
 * not): the PR and time that added each record and the PRs (or direct commits) that amended it
 * later. An archive move (lib/archive.ts) does not add the record and amends it only when it changed
 * the content. The adding PR is removed from `prs` and `mentionedPrs` (it is not named in the
 * record; docs/governance/metadata.md does not store it), except that a record whose adding PR carries its
 * work (`selfPr`: "本 PR 中的 ADR-0038", a delivery item without a PR number) lists it first in `prs`.
 * A record whose own PRs include another casxi-build PR is that PR's work: it is not `selfPr`, and
 * the adding PR stays out of `prs` (an `atlas/` PR of a koine batch, a koine PR a component
 * record's front matter names).
 */
export function attachRecordGit(records: ParsedRecord[], commits: GitCommit[]): void {
  const byId = new Map(records.map(r => [r.id, r]));
  for (const c of commits) {
    const by = c.pr ? `${BUILD}#${c.pr.number}` : `${BUILD}@${c.sha.slice(0, 7)}`;
    for (const ch of c.changes) {
      const r = byId.get(originalPath(ch.path));
      if (!r) continue;
      if (isArchiveMove(ch)) {
        if (!isPureArchiveMove(ch) && !r.amendedBy.includes(by)) r.amendedBy.push(by);
      } else if (ch.status === 'A' || ch.status === 'R' || ch.status === 'C') {
        r.addedAt = c.t;
        if (c.pr) r.addedBy = by;
        else delete r.addedBy;
        r.extra.addedCommit = c.sha;
        r.amendedBy = [];
      } else if (ch.status === 'M' && !r.amendedBy.includes(by)) {
        r.amendedBy.push(by);
      }
    }
  }
  for (const r of records) {
    if (r.addedBy) r.prs = r.prs.filter(p => p !== r.addedBy);
    // Another casxi-build PR of its own carries the work, whether the adding PR is known or not yet
    // (a record on a branch read from a working tree).
    if (r.extra.selfPr && r.prs.some(p => p.startsWith(`${BUILD}#`))) delete r.extra.selfPr;
    if (!r.addedBy) continue;
    if (r.extra.selfPr) r.prs.unshift(r.addedBy);
    if (r.mentionedPrs) {
      r.mentionedPrs = r.mentionedPrs.filter(p => p !== r.addedBy);
      if (r.mentionedPrs.length === 0) delete r.mentionedPrs;
    }
  }
}

// ---- proposals ----

export interface ProposalMeta {
  /** Stable proposal id (`CAS-CTX-001`, `SYS-WAIT-001`), when the proposal has one. */
  id?: string;
  /** Specification version as written in the id bullet ("3"). */
  version?: string;
  family: 'cas-record' | 'sys-feature' | 'comparison' | 'selection' | 'position' | 'plan-change' | 'other';
  /** Owning task (krepi/kosmo: the 性质 bullet; CAS/SYS: the first feature/proof task). */
  task?: EntityId;
  tasks: EntityId[];
  batch?: number;
  criteria: string[];
  /** The front matter's task, batch, criteria and decided_by, each read when it has its shape (proposalHead). */
  head?: NonNullable<ProposalInfo['head']>;
}

export interface ProposalDoc extends Doc {
  proposal: ProposalMeta;
}

const PROPOSAL_ID = /(?<![A-Z0-9-])((?:CAS|SYS)-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d{3})(?![A-Z0-9-])/;

/**
 * The keys of a proposal's front matter (docs/governance/metadata.md, 提案; koine/0.3/A02/T00, 0.2's DD-168),
 * each read only with its shape, else left out: `task` a task id (also one without a stage version, as the frozen
 * System's `system/V06/T00`), `batch` a whole number from 1,
 * `criteria` a list of criterion keys (`D3`), `decided_by` a list of ADRs (`ADR-0058`). Undefined when none reads.
 */
export function proposalHead(data: Readonly<Record<string, unknown>> | undefined): ProposalMeta['head'] {
  if (!data) return undefined;
  const list = (v: unknown, re: RegExp) => (Array.isArray(v) && v.length > 0 && v.every(x => typeof x === 'string' && re.test(x)) ? v as string[] : undefined);
  const task = typeof data.task === 'string' && /^[a-z]+\/(?:\d+\.\d+\/)?[A-Z]\d{2}\/T\d{2}$/.test(data.task) ? data.task : undefined;
  const batch = Number.isInteger(data.batch) && (data.batch as number) >= 1 ? data.batch as number : undefined;
  const criteria = list(data.criteria, /^D\d+$/);
  const decidedBy = list(data.decided_by, /^ADR-\d{4}$/);
  const head = { ...(task ? { task } : {}), ...(batch ? { batch } : {}), ...(criteria ? { criteria } : {}), ...(decidedBy ? { decidedBy } : {}) };
  return Object.keys(head).length > 0 ? head : undefined;
}

/** Proposal metadata from the H1 and header bullets (decided_by comes from ADR backlinks later); `head` from the front matter. */
export function parseProposalMeta(path: string, md: MdDoc): ProposalMeta {
  const h1 = md.title ?? '';
  const bullets = md.headerBullets();
  const idBullet = bullets.find(b => /提案 ID/.test(b.label));
  const id = PROPOSAL_ID.exec(h1)?.[1] ?? (idBullet ? PROPOSAL_ID.exec(idBullet.value)?.[1] : undefined);
  const version = idBullet ? /`[^`]+`\s*\/\s*(\d+)|规格版本：\s*(\d+)/.exec(idBullet.value) : undefined;
  const nature = bullets.find(b => b.label === '性质');
  const natureText = nature ? plainText(nature.value) : '';
  const base = posix.basename(path);
  const family: ProposalMeta['family'] = base.startsWith('cas-') ? 'cas-record'
    : id?.startsWith('SYS-') ? 'sys-feature'
    : /立场清单/.test(natureText) ? 'position'
    : /(?<!不是)比较提案/.test(natureText) ? 'comparison'
    : /选型提案/.test(natureText) ? 'selection'
    : /计划变更提案/.test(natureText) ? 'plan-change'
    : 'other';
  const taskBullets = bullets.filter(b => /^(?:功能任务 \/ 证明任务|执行责任|对应功能 \/ 证明任务|功能责任|证明责任)$/.test(b.label));
  const sources = nature ? [nature, ...taskBullets] : taskBullets;
  const tasks = uniq(sources.flatMap(b => workIdsIn(maskUrls(b.value)))).filter(t => /\/T\d{2}$/.test(t) || !nature);
  const batch = /批\s*(\d+)/.exec(natureText)?.[1];
  const crit = /(?:覆盖|对应)判据\s*(D\d+(?:\s*[–、]\s*D\d+)*)/.exec(natureText) ?? /\/T\d{2}\s*(?:批\s*\d+\s*的?\s*)?(D\d+(?:[–、]D\d+)*)/.exec(natureText);
  // The spec's front matter of a proposal is that of the files other than cas-*.md.
  const head = family === 'cas-record' ? undefined : proposalHead(md.frontMatter.data);
  return {
    ...(id ? { id } : {}),
    ...(version ? { version: version[1] ?? version[2] } : {}),
    family,
    ...(tasks[0] ? { task: tasks[0] } : {}),
    tasks,
    ...(batch ? { batch: Number(batch) } : {}),
    criteria: crit ? expandCriteria(crit[1].replace(/\s+/g, '')) : [],
    ...(head ? { head } : {}),
  };
}

/** Proposal as a Doc entity with its metadata (contentShard comes from sources/docs.ts on merge). */
export function parseProposal(path: string, text: string, ctx: ParseCtx): { doc: ProposalDoc; diagnostics: Diagnostic[] } {
  const { doc, md, diagnostics } = parseDoc(path, text, ctx);
  const proposal = parseProposalMeta(path, md);
  if (!proposal.task && proposal.family !== 'other') {
    diagnostics.push(diag('info', 'proposal-no-task', `${path}: no owning task in the header bullets`, ctx.src(path, 1)));
  }
  return { doc: { ...doc, proposal }, diagnostics };
}

// ---- extraction at casxi-build's head ----

/**
 * PR hints from git: the lowest casxi-build PR that added a record per directory (from the
 * progress/history log) and the highest merged PR of every readable component repository (of a
 * deleted one, its last).
 */
export async function prHints(ctx: ExtractCtx, historyLog: GitCommit[]): Promise<{ buildFloor: Record<string, number>; maxMerged: Record<string, number>; merges: MergeIndex }> {
  const buildFloor: Record<string, number> = {};
  for (const c of historyLog) {
    if (!c.pr) continue;
    for (const ch of c.changes) {
      if (ch.status !== 'A') continue;
      const dir = recordPathInfo(ch.path)?.dir;
      if (dir !== undefined && (buildFloor[dir] === undefined || c.pr.number < buildFloor[dir])) buildFloor[dir] = c.pr.number;
    }
  }
  const maxMerged: Record<string, number> = Object.fromEntries(Object.entries(DELETED_REPOS).map(([k, r]) => [k, r.maxMerged]));
  const merges: MergeIndex = { byPr: new Map(), byCommit: new Map() };
  const infos = new Map(ctx.infos.map(i => [i.key, i]));
  await Promise.all(Object.entries(ctx.repos).map(async ([key, repo]) => {
    const info = infos.get(key);
    if (!repo || !info) return;
    const log = key === BUILD ? await firstParentHistory(ctx, { changes: false }) : await repo.firstParentLog(info.head, { changes: false });
    const max = Math.max(0, ...log.map(c => c.pr?.number ?? 0));
    if (max > 0) maxMerged[key] = max;
    if (key === BUILD) return;
    for (const c of log) {
      if (!c.pr) continue;
      const pr = `${key}#${c.pr.number}`, id = `${key}@${c.sha.slice(0, 7)}`;
      if (!merges.byPr.has(pr)) merges.byPr.set(pr, { id, ct: c.ct });
      merges.byCommit.set(id, { pr, ct: c.ct });
    }
  }));
  return { buildFloor, maxMerged, merges };
}

/** Component PRs and their merge commits on first-parent main (git), both ways. */
export interface MergeIndex {
  byPr: Map<EntityId, { id: EntityId; ct: number }>;
  byCommit: Map<EntityId, { pr: EntityId; ct: number }>;
}

/**
 * The merges of a record are the merge commits of its own PRs (git): a merge it names that is
 * another PR's leaves `merges`, an own PR whose merge it does not name adds it; in merge order.
 * Legacy records are left as they are. Returns info diagnostics.
 */
export function reconcileMerges(records: ParsedRecord[], index: MergeIndex, ctx?: ParseCtx): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const r of records) {
    if (!isNewDir(r.dir) && r.dir !== 'maintenance') continue;
    const kept = r.merges.filter(m => { const p = index.byCommit.get(m); return !p || r.prs.includes(p.pr); });
    const added = r.prs.map(p => index.byPr.get(p)?.id).filter((m): m is EntityId => !!m && !kept.includes(m));
    if (kept.length === r.merges.length && added.length === 0) continue;
    const dropped = r.merges.filter(m => !kept.includes(m));
    const at = (m: EntityId) => index.byCommit.get(m)?.ct ?? Number.MAX_SAFE_INTEGER;
    r.merges = [...kept, ...added].map((m, i) => ({ m, i })).sort((a, b) => at(a.m) - at(b.m) || a.i - b.i).map(x => x.m);
    out.push(diag('info', 'record-merges-from-git', `${r.id}: merges of its own PRs (git)${dropped.length ? `; ${dropped.join(', ')} is another PR's` : ''}${added.length ? `; ${added.join(', ')} added` : ''}`, ctx?.src(r.src?.path ?? r.id, r.src?.line)));
  }
  return out;
}

/**
 * One commit, one id: a commit a record's `merges` or `baseline` writes with more than 7 digits
 * (`koine@0a7c2ef0` in the front matter) is named by its first 7, as text references, the timeline
 * and the PRs' merge commits name it, when the repository read has it (`commit`: a full SHA, the
 * commit reachable from the head read). One it does not have, or a repository that is not read
 * (the private ones in CI), keeps the id as written. Run after the artifact checks, whose pins stay
 * as they were found.
 */
export async function normalizeCommitIds(records: ParsedRecord[], commit: (repo: string, rev: string) => Promise<string | undefined>): Promise<void> {
  const short = async (id: EntityId): Promise<EntityId> => {
    const at = id.indexOf('@');
    const repo = id.slice(0, at), sha = id.slice(at + 1);
    if (at <= 0 || !/^[0-9a-f]{8,40}$/.test(sha)) return id;
    const full = await commit(repo, sha);
    return full?.startsWith(sha) ? `${repo}@${full.slice(0, 7)}` : id;
  };
  await Promise.all(records.map(async r => {
    r.merges = uniq(await Promise.all(r.merges.map(short)));
    r.baseline = uniq(await Promise.all(r.baseline.map(short)));
  }));
}

/** The component repositories of the new projects at their heads (relative artifact paths). */
export async function repoTrees(ctx: ExtractCtx): Promise<Record<string, RepoTree>> {
  const out: Record<string, RepoTree> = {};
  await Promise.all(projectNames().staged.map(async key => {
    const repo = ctx.repos[key];
    const head = ctx.infos.find(i => i.key === key)?.head;
    if (!repo || !head) return;
    out[key] = repoTree((await repo.lsTree(head)).map(e => e.path));
  }));
  return out;
}

/**
 * The records of progress/history/** at `ctx`'s head (archived ones included), each read by parseRecord, then
 * filled and checked against git as described in the header; with `prose`, every record is read from its text
 * only (RecordOptions.prose), through the same steps.
 */
export async function readRecords(ctx: ExtractCtx, opts: Pick<RecordOptions, 'prose'> = {}): Promise<{ records: ParsedRecord[]; diagnostics: Diagnostic[] }> {
  const diagnostics: Diagnostic[] = [];
  const all = await ctx.snap.list();
  const paths = new Set(all);
  const recordPaths = (await ctx.snap.listMarkdownByOriginalPath('progress/history/')).filter(p => HISTORY_PATH.test(originalPath(p)));
  const [texts, log] = await Promise.all([
    Promise.all(recordPaths.map(p => ctx.snap.readText(p))),
    firstParentHistory(ctx, { paths: ['progress/history', `${ARCHIVE_DIR}progress/history`] }),
  ]);
  const [{ buildFloor, maxMerged, merges }, trees, { rules }] = await Promise.all([prHints(ctx, log), repoTrees(ctx), readMetadataRules(ctx)]);
  const records: ParsedRecord[] = [];
  const candidates = new Map<EntityId, ArtifactCandidate[]>();
  recordPaths.forEach((path, i) => {
    const text = texts[i];
    if (text === undefined) {
      diagnostics.push(diag('error', 'record-unreadable', `${path}: blob listed but not readable`, ctx.src(path)));
      return;
    }
    const dir = recordPathInfo(path)?.dir ?? '';
    const read = parseRecord(path, text, ctx, { paths, prs: { buildFloor: buildFloor[dir], maxMerged }, trees, rules, ...(opts.prose ? { prose: true } : {}) });
    diagnostics.push(...read.diagnostics);
    if (read.record) records.push(read.record);
    if (read.record && read.candidates) candidates.set(read.record.id, read.candidates);
  });
  diagnostics.push(...inferRecordSeries(records, ctx));
  attachRecordGit(records, log);
  diagnostics.push(...dedupeFindingActs(records, ctx));
  diagnostics.push(...reconcileMerges(records, merges, ctx));
  // Artifacts against git: paths only the merges can confirm, then every artifact at its commit.
  const git = gitArtifacts(ctx);
  await confirmCandidates(records, candidates, git);
  diagnostics.push(...await checkRecordArtifacts(records, git, ctx));
  await normalizeCommitIds(records, (repo, rev) => git.commit?.(repo, rev) ?? Promise.resolve(undefined));
  return { records, diagnostics };
}

/** HistoryRecord entities for progress/history/** and proposal Docs for docs/proposals/*.md (archived ones included). */
export async function extractRecords(ctx: ExtractCtx): Promise<Part> {
  const part = emptyPart();
  const proposalPaths = (await ctx.snap.listMarkdownByOriginalPath('docs/proposals/')).filter(p => /^docs\/proposals\/[^/]+\.md$/.test(originalPath(p)));
  const [{ records, diagnostics }, proposalTexts] = await Promise.all([
    readRecords(ctx),
    Promise.all(proposalPaths.map(p => ctx.snap.readText(p))),
  ]);
  part.diagnostics.push(...diagnostics);
  part.entities.push(...records);
  proposalPaths.forEach((path, i) => {
    const text = proposalTexts[i];
    if (text === undefined) return;
    const { doc, diagnostics } = parseProposal(path, text, ctx);
    part.diagnostics.push(...diagnostics);
    part.entities.push(doc);
  });
  return part;
}
