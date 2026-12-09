// Small text helpers shared by the plan parsers (sources/plans*.ts). Pure; no I/O.

import type { Budget, EntityId, Md, ProjectId } from '../../shared/model.ts';
import { parseWorkId } from '../../shared/ids.ts';
import { plainText, type MdRow } from '../../parse/md.ts';
import { alternation as keys, projectNames, projectPattern } from '../lib/projects.ts';
import { splitOutside } from '../lib/three-cells.ts';

/** The founded projects (lib/projects.ts): their delivery plans, stage plans and target scopes are read. */
export const activeProjects = (): readonly ProjectId[] => projectNames().founded;
/** Projects with stage plans: the founded ones and kyma, which had them until it was merged into kyto (older commits). */
export const stagedProjects = (): readonly ProjectId[] => projectNames().staged;
/** A stage plan: plans/<p>-<x.y>.md of a staged project. */
export const stageFile = () => projectPattern('stage-file', p => new RegExp(`^plans\\/(${keys(p.staged)})-(\\d+\\.\\d+)\\.md$`));
/**
 * A milestone page of a stage plan split by milestone (ADR-0066 decisions 2, 3): plans/<p>-<x.y>-<milestone>.md
 * beside the index page plans/<p>-<x.y>.md, <milestone> the last segment of the milestone ID in lower case.
 */
export const milestonePlanFile = () =>
  projectPattern('milestone-plan-file', p => new RegExp(`^plans\\/(${keys(p.staged)})-(\\d+\\.\\d+)-([a-z]\\d{2})\\.md$`));
/**
 * Stage plans archived with their project (plans/archive/cas-0.5.md, plans/archive/kyma-0.1.md): frozen versions; of any
 * project of the key table.
 */
export const archivedStageFile = () => projectPattern('archived-stage-file', p => new RegExp(`^plans\\/archive\\/(${keys(p.all)})-(\\d+\\.\\d+)\\.md$`));
/** The krepi target scope's per-version pages (since ADR-0052; earlier its items were under ### 0.x). */
export const KREPI_TARGET_PAGE = /^plans\/krepi-target-v(\d+\.\d+)\.md$/;
/** The krepi target scope's code catalogue (since ADR-0052). */
export const KREPI_TARGET_CODES = 'plans/krepi-target-codes.md';
export const NONE = /^[—-]$/;

/** Strip one pair of edge backticks (the checker's `cell.strip("`")`). */
export function stripTicks(s: string): string {
  return s.trim().replace(/^`+|`+$/g, '').trim();
}

/** Collapse whitespace (newlines from `<br>` included) to single spaces. */
export function oneLine(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

/** Plain one-line text of a raw Markdown fragment. */
export function plain(raw: Md): string {
  return oneLine(plainText(raw));
}

/**
 * Split on `sep` outside （…）, (…), […] and backtick spans, trimming the parts and dropping
 * empty ones. Used for "；"-separated clauses and "、"-separated lists in cells.
 */
export function splitTop(s: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0, code = false, cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '`') code = !code;
    else if (!code && (c === '（' || c === '(' || c === '[')) depth++;
    else if (!code && (c === '）' || c === ')' || c === ']')) depth = Math.max(0, depth - 1);
    if (!code && depth === 0 && s.startsWith(sep, i)) {
      out.push(cur);
      cur = '';
      i += sep.length - 1;
      continue;
    }
    cur += c;
  }
  out.push(cur);
  return out.map(x => x.trim()).filter(x => x !== '');
}

/** Raw cell by column index ('' when the index or the cell is missing). */
export function cell(row: MdRow, i: number): string {
  return i >= 0 ? (row.cells[i] ?? '') : '';
}

/** Project key of a work id, a version/checkpoint id (`kalyx@0.3`, `kalyx@v0.1.0`) or a criterion id. */
export function projectOf(id: EntityId): string | undefined {
  const at = /^([a-z]+)@/.exec(id);
  if (at) return at[1];
  return parseWorkId(id.split('#')[0])?.project;
}

/** Version id of a work, criterion, checkpoint or version id (undefined for unstaged ids like `system/M17/T03`). */
export function versionOfAny(id: EntityId, checkpointVersion?: (id: EntityId) => EntityId | undefined): EntityId | undefined {
  if (/^[a-z]+@v\d/.test(id)) return checkpointVersion?.(id) ?? id.replace(/@v(\d+\.\d+)\..*$/, '@$1');
  if (/^[a-z]+@\d/.test(id)) return id;
  const w = parseWorkId(id.split('#')[0]);
  return w?.stage ? `${w.project}@${w.stage}` : undefined;
}

/** Segment of `raw` around [start, end) delimited by "。", "；" or `<br>` (raw Markdown). */
export function segmentAround(raw: string, start: number, end: number): { text: string; start: number } {
  const stops = /。|；|<br\s*\/?>/gi;
  let from = 0, to = raw.length;
  for (const m of raw.matchAll(stops)) {
    const s = m.index!, e = s + m[0].length;
    if (e <= start) from = e;
    else if (s >= end) {
      to = m[0] === '。' ? e : s;
      break;
    }
  }
  return { text: raw.slice(from, to).trim(), start: from };
}

/** Plain label (≤ max chars) of the sentence around a mention, kept centred on `needle`. */
export function labelAround(raw: string, start: number, end: number, needle: string, max = 160): string {
  const seg = balance(plain(segmentAround(raw, start, end).text));
  if (seg.length <= max) return seg;
  const at = Math.max(0, seg.indexOf(needle));
  const from = Math.max(0, Math.min(at - Math.floor((max - needle.length) / 2), seg.length - max + 1));
  const body = seg.slice(from, from + max - 2);
  return `${from > 0 ? '…' : ''}${body}${from + max - 2 < seg.length ? '…' : ''}`;
}

/** Drop a leading "（" or trailing "）" left unmatched by cutting a sentence out of a parenthesis. */
export function balance(s: string): string {
  let t = s.trim();
  const count = (c: string) => [...t].filter(x => x === c).length;
  while (t.endsWith('）') && count('）') > count('（')) t = t.slice(0, -1).trim();
  while (t.startsWith('（') && count('（') > count('）')) t = t.slice(1).trim();
  return t.replace(/^[、，,]\s*/, '');
}

/** Whether the text right before a mention negates it ("不等 X", "不以 X 为前提", "不依赖 X"). */
export function negatedBefore(raw: string, start: number): boolean {
  return /不(?:等|以|依赖|需要?|要求)[^。；，]{0,6}$/.test(raw.slice(Math.max(0, start - 12), start).replace(/`/g, ''));
}

/** The raw text of the clause (between "。", "；" or `<br>`) before and after [start, end). */
export function clauseAround(raw: string, start: number, end: number): { before: string; after: string } {
  const stops = /。|；|<br\s*\/?>/gi;
  let from = 0, to = raw.length;
  for (const m of raw.matchAll(stops)) {
    const s = m.index!, e = s + m[0].length;
    if (e <= start) from = e;
    else if (s >= end) {
      to = s;
      break;
    }
  }
  return { before: raw.slice(from, start), after: raw.slice(end, to) };
}

/**
 * How a criterion relates to the work ID written at [start, end) of its 完成判据 cell. Only explicit
 * prerequisite wording in the ID's own clause makes it a prerequisite:
 * - 'declared': the clause is labelled "前提：…" or "前提（判据级的跨项目前提…）：…";
 * - 'marked': "以 X …为（判据级的）前提", "等（待）X …", "X …已合入（跨项目）";
 * - 'negated': "不等 X", "不以 X 为前提" (see negatedBefore);
 * - 'reverse': "作为 / 是 X 的前提" (the criterion is the prerequisite of X);
 * - 'mention': anything else, e.g. a conditional input ("开工记录冻结时 X 已合入的，以其结论为输入"),
 *   a record-only mention ("历史记录写明 X 的状态"), a source ("转自 X"), a boundary ("分界：…X").
 */
export type MentionRole = 'declared' | 'marked' | 'negated' | 'reverse' | 'mention';

export function mentionRole(raw: Md, start: number, end: number): MentionRole {
  if (negatedBefore(raw, start)) return 'negated';
  const c = clauseAround(raw, start, end);
  const before = c.before.replace(/`/g, ''), after = c.after.replace(/`/g, '');
  const PREREQ = '(?:判据级的?)?(?:跨项目的?)?前提';
  if (/(?:作为|是)[^，。；]*$/.test(before) && new RegExp(`^[^，。；]*?的${PREREQ}`).test(after)) return 'reverse';
  if (/^\s*(?:D\d+：\s*)?(?:[•·]\s*)?前提(?:（[^）]*）)?[：:]/.test(before)) return 'declared';
  if (/以[^，。；以]{0,24}$/.test(before) && new RegExp(`^[^，。；]*?为${PREREQ}`).test(after)) return 'marked';
  if (/(?<!不)等(?:待)?\s*$/.test(before)) return 'marked';
  if (/^[^，。；]*?已合入（跨项目）/.test(after)) return 'marked';
  return 'mention';
}

const SIZE = /^(XL|[SML])；/;
// "N 批" is a batch budget (casxi-build record PRs, "不计 PR 预算"), not a cap on implementation PRs;
// koine counts its casxi-build-only tasks in batches (batchLimit) and its casxi-atlas tasks in PRs.
const PR_CAP = /^(?:krepi |casxi-build )?≤?\s*(\d+)\s*个?\s*(?:实现仓库 |casxi-atlas |`?atlas\/`?\s*的\s*)?PR/;
const PR_CAP_LATER = /(?:^|与|，|；)\s*≤\s*(\d+)\s*个\s*(?:casxi-atlas\s*|`?atlas\/`?\s*的\s*)PR/;
const BATCH_CAP = /^≤?\s*(\d+)\s*批/;
const PR_TOTAL = /合计按 (\d+) 个 PR 计/;

/**
 * Parse a 预算 cell: `S|M|L|XL；…`, the first "≤N PR" figure (fallback "合计按 N 个 PR 计"), and the
 * text of that figure up to the next top-level "，" or "；". A batch budget ("1 批（只改 casxi-build）")
 * sets no PR cap: it stays in `raw`.
 */
export function parseBudget(raw: Md): Budget {
  const b: Budget = { raw };
  const s = SIZE.exec(raw.trim());
  if (!s) return b;
  b.size = s[1] as Budget['size'];
  const rest = raw.trim().slice(s[0].length);
  const batches = BATCH_CAP.exec(rest);
  if (batches) b.batchLimit = Number(batches[1]);
  const m = PR_CAP.exec(rest) ?? PR_CAP_LATER.exec(splitTop(rest, '；')[0] ?? '');
  if (m) {
    b.prLimit = Number(m[1]);
    const first = splitTop(rest, '；')[0] ?? '';
    b.prLimitText = splitTop(first, '，')[0];
  } else {
    const t = PR_TOTAL.exec(rest);
    if (t) {
      b.prLimit = Number(t[1]);
      b.prLimitText = t[0];
    }
  }
  return b;
}

/** A regular-expression alternation of the words `xs`, longer first. */
const alternation = (xs: readonly string[]) => [...xs].sort((a, b) => b.length - a.length).map(x => x.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).join('|');

/** The head of a 预算 cell's first clause, `<规模>，<上限> <单位>` and the composition right after it (T02). */
export interface BudgetHead extends NonNullable<Budget['head']> {
  /** The rest of the first clause after the head and the composition: "" or a clause after "，" when the clause is written as T02 has it. */
  rest?: string;
}

/**
 * The head of the first clause (before the first "；" outside brackets and code spans) of a 预算 cell in
 * plain text: a scale of `scales`, "，", an upper bound `≤N` or `N`, maybe the measure word 个, a unit of
 * `units` (the value type 预算单位), then maybe the composition in brackets right after the unit (nested
 * brackets kept); `rest` is what follows, undefined when the bracket does not close (ADR-0079 decisions 10,
 * 11: "L，≤5 个 `atlas/` 的 PR"). Undefined when the clause does not start so (a cell before its page's
 * migration writes the scale only) or `scales` or `units` is empty. The one reading of the head: the task
 * entities (sources/plans-stage.ts) and the gate (spec-gate.ts budgetProblem, budgetUnit) take it.
 */
export function budgetHead(cell: string, scales: readonly string[], units: readonly string[]): BudgetHead | undefined {
  if (scales.length === 0 || units.length === 0) return undefined;
  const first = splitOutside(cell.trim(), '；')[0];
  const m = new RegExp(`^(${alternation(scales)})，(≤?)(\\d+) (?:个 )?(${alternation(units)})(?=（|，|$)`).exec(first);
  if (!m) return undefined;
  const head: BudgetHead = { size: m[1], limit: Number(m[3]), atMost: m[2] === '≤', unit: m[4] };
  let rest: string | undefined = first.slice(m[0].length);
  if (rest.startsWith('（')) {
    let depth = 0, end = -1;
    for (let i = 0; i < rest.length && end === -1; i++) {
      if (rest[i] === '（') depth++;
      else if (rest[i] === '）' && --depth === 0) end = i;
    }
    if (end !== -1) head.composition = rest.slice(1, end);
    rest = end === -1 ? undefined : rest.slice(end + 1);
  }
  return rest === undefined ? head : { ...head, rest };
}

export interface CriterionPart {
  key: string;        // "D3"
  n: number;
  text: Md;           // raw text after "Dn：", trailing <br> removed
  start: number;      // offset of "Dn：" in the cell
  end: number;        // offset where the next criterion (or the cell) starts
}

const CRIT = /(^|<br\s*\/?>|(?<=。))\s*D(\d+)：/g;

/**
 * Split a 完成判据 cell into D1…Dn. A marker counts only at the cell start, after `<br>` or after
 * "。", and only when it carries the next number in sequence (so a quoted "D2：" inside a criterion
 * is kept as text). Returns the parts and whether the numbering was contiguous from D1.
 */
export function splitCriteria(raw: Md): { parts: CriterionPart[]; contiguous: boolean; lead: string } {
  const marks: { n: number; start: number; body: number }[] = [];
  for (const m of raw.matchAll(CRIT)) {
    const n = Number(m[2]);
    if (n !== marks.length + 1) continue;
    marks.push({ n, start: m.index! + m[1].length, body: m.index! + m[0].length });
  }
  const parts = marks.map((mk, i) => {
    const end = i + 1 < marks.length ? marks[i + 1].start : raw.length;
    let text = raw.slice(mk.body, end).trim();
    text = text.replace(/(?:<br\s*\/?>\s*)+$/i, '').trim();
    return { key: `D${mk.n}`, n: mk.n, text, start: mk.start, end };
  });
  const lead = (marks.length > 0 ? raw.slice(0, marks[0].start) : raw).replace(/(?:<br\s*\/?>\s*)+$/i, '').trim();
  const numbered = [...raw.matchAll(/(?:^|<br\s*\/?>|。)\s*D(\d+)：/g)].map(m => Number(m[1]));
  const contiguous = parts.length > 0 && numbered.every((n, i) => n === i + 1);
  return { parts, contiguous, lead };
}

/** Queue positions written as "#1–#16、#21–#24、#33". */
export function parsePositions(raw: string): number[] {
  const out: number[] = [];
  for (const m of raw.matchAll(/#(\d+)(?:–#(\d+))?/g)) {
    const a = Number(m[1]), b = Number(m[2] ?? m[1]);
    for (let i = a; i <= b; i++) out.push(i);
  }
  return out;
}

/** Resolve a relative link of a casxi-build document to a repository path (fragment dropped). */
export function resolvePath(fromPath: string, url: string): string | undefined {
  if (/^[a-z]+:/i.test(url) || url.startsWith('#')) return undefined;
  const target = url.split('#')[0];
  if (!target) return undefined;
  const parts = fromPath.split('/').slice(0, -1);
  for (const seg of target.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return parts.join('/');
}

export function uniq<T>(xs: Iterable<T>): T[] {
  return [...new Set(xs)];
}
