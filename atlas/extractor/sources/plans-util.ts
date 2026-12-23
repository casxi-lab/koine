// Small text helpers shared by the plan parsers (sources/plans*.ts). Pure; no I/O.

import type { Budget, EntityId, Md, ProjectId } from '../../shared/model.ts';
import { parseWorkId } from '../../shared/ids.ts';
import { plainText, type MdRow } from '../../parse/md.ts';
import { budgetCell as legacyBudget } from '../lib/legacy.ts';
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

/**
 * A 预算 cell (T02) by its first clause (budgetHead; ADR-0079 decisions 10, 11), the later clauses being text for people:
 * `head`, and from it the scale and the limit, in `批` as `batchLimit`, in `PR` or `atlas/ 的 PR` as `prLimit` with the
 * text after the scale up to the next “，” outside brackets as `prLimitText`. Only `raw` when the first clause is not
 * written so. `legacy`: the plan of a closed stage, a frozen one or one in history, which writes `<规模>；` (lib/legacy.ts
 * budgetCell).
 */
export function readBudget(raw: Md, scales: readonly string[], units: readonly string[], legacy = false): Budget {
  const written = legacy ? legacyBudget(raw, scales) : raw.trim();
  const read = budgetHead(plain(written), scales, units);
  if (!read || (read.rest !== '' && !read.rest?.startsWith('，'))) return { raw };
  const { rest, ...head } = read;
  const b: Budget = { raw, size: head.size as Budget['size'], head: rest ? { ...head, rest } : head };
  if (head.unit === '批') b.batchLimit = head.limit;
  else {
    b.prLimit = head.limit;
    // None where the separator stands in a code span or a link (`M，≤3 PR` in backticks): the head reads the plain text.
    const [size, limit] = splitOutside(splitOutside(written, '；')[0], '，');
    if (limit !== undefined && plain(size).trim() === head.size) b.prLimitText = limit;
  }
  return b;
}

/** koine in a budget's composition: its keys, or 本仓库 (the plan is koine's page). */
const KOINE_NAMED = /(?<![0-9A-Za-z_-])(?:casxi-build|koine)(?![0-9A-Za-z_-])|本仓库/;

/**
 * Whose PRs a budget in `PR` counts, from its first clause only (ADR-0079 decision 11): the implementation repositories'
 * unless the composition names koine or an ADR; a clause of it that says 不计 or 不另计 names nothing that counts.
 * - 'components': koine's do not count ("krepi；koine 的提案与 ADR 不计", no composition);
 * - 'build': only koine's ("koine");
 * - 'with-build': koine's too ("koine 1 个、krepi 1 个", "本仓库：提案、补充各 1 个；kyto 1 个", "ADR 与 kalyx 文档各 1 个").
 * `adr`: whether the PR that adds the task's ADR counts, which no clause says 不计 ("…，ADR 与计划变更的 PR 不计").
 */
export function budgetCounts(head: BudgetHead): { scope: 'components' | 'build' | 'with-build'; adr: boolean } {
  const clauses = [...splitOutside(head.composition ?? '', '；'), ...splitOutside(head.rest ?? '', '，')].map(x => x.trim()).filter(Boolean);
  const excluded = (x: string) => /不(?:另)?计/.test(x);
  const composition = splitOutside(head.composition ?? '', '；').map(x => x.trim()).filter(x => x !== '' && !excluded(x));
  if (composition.length === 1 && KOINE_NAMED.exec(composition[0])?.[0] === composition[0]) return { scope: 'build', adr: true };
  const named = composition.some(x => KOINE_NAMED.test(x) || /ADR(?!-\d)/.test(x));
  return { scope: named ? 'with-build' : 'components', adr: named && !clauses.some(x => excluded(x) && /ADR(?!-\d)/.test(x)) };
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
