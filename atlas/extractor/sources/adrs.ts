// ADRs (docs/decisions/*.md) and the decisions inside them.
//
// One Adr per numbered file (ADR-0001 … ADR-NNNN, contiguous) plus the historical redirect stub
// `0008-native-runtime-providers.md` (status 'redirect', id = its path). From each ADR: the number
// and title (H1 after the full-width colon), the header bullets in order, the date and the days the
// owner decided (日期), the status (状态 head), later changes (后续变更 bullet, the `## 后续变更` H2
// of ADR-0010, the free dated paragraph of ADR-0001), projects, relations to other ADRs, decisions,
// delivered task criteria (交付 …), concluded owner decisions (对 OD-… 作出结论, 结案 OD-…), basis
// records and proposals (links in 依据), baselines (基线) and authority pointers (状态 "以 [X] 为准").
//
// Front matter (koine's docs/governance/metadata.md#adr) is preferred when present: date, status,
// projects, relations, delivers, concludes and basis then come from it (structured), the prose is
// still read for the header, decisions and diagnostics; its keys and relation types are those of the
// page's two tables at the commit read (lib/metadata.ts), not checked without the page. Without
// front matter, relations are derived from the
// 关系 bullet (and the legacy keys 替代范围, 细化范围, 关联), from the title and decision-title
// parentheticals, and from other ADRs' 后续变更 notes: a verb table, bracket constructions
// (与 … 一致, 在 … 之内, 把 … 推广), post-ref phrases (… 的读法, … 适用, … 不变), a negation and
// boilerplate filter (不修订, 正文不改, 先例, 无关), and quoted text ignored. One relation per
// (type, target ADR); parts (决策 3 的 P2, ① 的 R-T5、R-T6, 复核条件第 1 条 …) are merged. These are
// heuristics (structured = false).
//
// Decision schemes (survey adrs.md §5): prose (one decision), numbered (`1. text`), bold
// (`1. **标题。**`), grouped (bold items under `### group`, numbering continuous), circled
// (`### ① …`, ADR-0025) and d-items (`### D1 …` with `#### D1-a …` / `#### G1 …` sub-items,
// ADR-0037/0038). Only the decision section (`## 决策|决定|当时的决策|决策与原因|决策项`) counts.
//
// All parsers are pure (text + SourceRef info in, model objects out). `extractAdrs(ctx)` reads
// casxi-build at its head and adds the PR that added each file and the PRs that amended it.

import { posix } from 'node:path';
import type { Nodes } from 'mdast';
import { scanRefs } from '../../shared/ids.ts';
import type {
  Adr, AdrRelation, AdrRelationType, Day, Decision, Diagnostic, Edge, EntityId, Md, ProjectId, SourceRef,
} from '../../shared/model.ts';
import { originalPath } from '../lib/archive.ts';
import { BUILD, diag, emptyPart, firstParentHistory, sourceRef, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { checkDocsProse } from '../lib/prose.ts';
import { historyRun, tableSpec } from '../lib/spec.ts';
import type { GitCommit } from '../lib/git.ts';
import { parseMd, plainText, type HeaderBullet, type MdDoc, type MdListItem, type MdSection } from '../../parse/md.ts';
import { enumerated, metadataRules, readMetadataRules, type MetadataRules } from '../lib/metadata.ts';
import { vocab } from '../lib/vocab.ts';

/** Bump when the parse result changes shape or meaning (cache keys, consumers). */
export const ADR_PARSER_VERSION = 1;

export const DECISIONS_DIR = 'docs/decisions/';
/** The redirect stub kept for old links (scripts/check-docs.py DECISION_ALIAS_NAME). */
export const ALIAS_FILE = '0008-native-runtime-providers.md';
export const ALIAS_PATH = `${DECISIONS_DIR}${ALIAS_FILE}`;
/**
 * The stub's exact text, as check-docs read it (its prose: lines joined by LF, so without the final one; no front
 * matter), and the two ADRs it names, whose text (front matter blank) starts with their titles (DECISION_ALIAS_BODY).
 */
export const ALIAS_BODY = '# 原生运行时提供者决策的历史入口\n\n此路径保留旧记录中的链接；正式编号为 [ADR-0009](0009-native-runtime-providers.md)。ADR-0008 用于 [内核形式化](0008-kernel-formal-verification.md)。';
const ALIAS_NAMED: readonly [string, string][] = [
  [`${DECISIONS_DIR}0009-native-runtime-providers.md`, '# ADR-0009：'],
  [`${DECISIONS_DIR}0008-kernel-formal-verification.md`, '# ADR-0008：'],
];
/** ADR-0001 to ADR-0007 are kept: the numbering holds at least seven (check-docs.py validate_decisions). */
export const ADR_RETAINED = 7;

const FILE_RE = /^docs\/decisions\/(\d{4})-([a-z0-9.-]+)\.md$/;
const TITLE_RE = /^ADR-(\d{4})：(.+)$/;
const DECISION_SECTION = /^(?:决策|决定|当时的决策|决策与原因|决策项)$/;

/** Header keys seen in ADR-0001–0040 (survey §1); others are reported as drift (info). */
export const HEADER_LABELS = [
  '日期', '编号', '状态', '后续变更', '依据', '关系', '基线', '公开性', '引用写法', '输入材料',
  '范围修订', '背景', '替代范围', '细化范围', '后续细化', '关联',
] as const;

/** Decision provenance tags in decision titles (ADR-0028 on). */
export const DECISION_TAGS = ['负责人已定', '推荐默认', '规则推出', '设计定', '读法'] as const;

/** Upper bound of a decision's `text` (characters); the full text is in the document. */
export const DECISION_TEXT_LIMIT = 6000;

// ---------------------------------------------------------------------------------------------
// Result types (local extensions of the model; listed in the module report as model requests)

export type DecisionScheme = 'prose' | 'numbered' | 'bold' | 'grouped' | 'circled' | 'd-items';
export type RelationSource = 'front-matter' | 'relations' | 'header' | 'title' | 'decision-title' | 'later-changes';

export interface AdrRelationX extends AdrRelation {
  /** Every part phrase found for this (type, target), in order; `part` is them joined by "；". */
  parts: string[];
  /** Keys of the ADR's own decisions that carry the relation ("（决策 3）", "（本 ADR 决策 8）"). */
  decisions: string[];
  source: RelationSource;
  /** True when read from front matter. */
  structured: boolean;
  /** Line of the clause in the ADR that states it (or in the target ADR, for later-change notes). */
  line?: number;
  /** The target ADR's 后续变更 names the source ADR (only meaningful for revises/supersedes/…). */
  noted?: boolean;
  /** For source 'later-changes': the ADR whose note states the relation (`line` is in that file). */
  notedIn?: EntityId;
}

export interface Baseline {
  repo: string;
  ref?: string;
  sha: string;
  /** First SHA of the repository in the bullet (later ones are annotations). */
  primary: boolean;
  line: number;
}

export interface LaterChange {
  day?: Day;
  /** ADRs named in the entry (other than this one). */
  adrs: EntityId[];
  text: Md;
  line: number;
  /** Where the entry was written: the 后续变更 bullet, the `## 后续变更` section or a free paragraph. */
  from: 'bullet' | 'section' | 'paragraph' | 'refines-bullet';
}

export interface OwnerDecisionItem {
  /** "决定 n" (numbered items nested under 依据). */
  n: number;
  text: Md;
  line: number;
}

export interface DocPointer {
  path: string;
  anchor?: string;
  line: number;
}

export interface AdrX extends Adr {
  /** Repository path of the file. */
  path: string;
  scheme: DecisionScheme | 'redirect';
  /** Top-level decisions (numbered items, circled sections, D items; 1 for prose). */
  decisionCount: number;
  /** Status head as written ("已采纳", "ACCEPTED", …). */
  statusHead?: string;
  /** The redirect target of the alias stub. */
  redirectTo?: EntityId;
  /** 日期 bullet as written. */
  dateText?: Md;
  baselines: Baseline[];
  /** Plans and status pages the 状态 bullet names as authoritative ("以 [X] 为准"). */
  authorities: DocPointer[];
  /** Other casxi-build documents linked from 依据 (plans, research, data files). */
  basisDocs: string[];
  /** ADRs linked from 依据 (cited inputs, not relations). */
  basisAdrs: EntityId[];
  /** History records the 状态 bullet points to as the process record ("过程见 [记录](…)"); not in `basis`. */
  processRecords: EntityId[];
  ownerDecisions: OwnerDecisionItem[];
  laterChangeEntries: LaterChange[];
  /** 公开性 bullet present (public-wording rule). */
  publicWording: boolean;
  relations: AdrRelationX[];
  inbound: AdrRelationX[];
  /** How `projects` was obtained. */
  projectsFrom: 'front-matter' | 'curated' | 'title' | 'title+body';
}

export interface DecisionX extends Decision {
  scheme: DecisionScheme;
  /** Numbered decisions: the item number. */
  number?: number;
  /** Sub-items of D items: the parent key ("D1" for "D1-a"). */
  parent?: string;
  /** Keys a combined heading covers ("G5、G6" → G5, G6; "O2–O5" → O2…O5). */
  aliases?: string[];
  /** The parenthetical of the title, as written ("负责人已定，决定 1、12"). */
  note?: string;
  /** Nested sub-items ("第 m 步/项/小点"), with site anchors `d15-s5`. */
  steps?: { n: number; line: number; anchor: string }[];
  /** `text` was cut at DECISION_TEXT_LIMIT characters. */
  truncated?: boolean;
}

export interface ParsedAdr {
  adr: AdrX;
  decisions: DecisionX[];
  diagnostics: Diagnostic[];
  /** Relations other ADRs hold toward this one, as stated in this ADR's later-change notes (from = the other ADR). */
  notedRelations: AdrRelationX[];
  /** Relations derived from the prose even when front matter supplied them (for comparison). */
  proseRelations: AdrRelationX[];
}

// ---------------------------------------------------------------------------------------------
// Small helpers

type SrcFn = (line?: number, endLine?: number, anchor?: string) => SourceRef;

function srcFactory(path: string, at: SourceRef | ParseCtx): SrcFn {
  const ctx = at as ParseCtx;
  if (typeof ctx.src === 'function') return (l, e, a) => ctx.src(path, l, e, a);
  const r = at as SourceRef;
  return (l, e, a) => sourceRef(r.repo, r.sha, path, l, e, a);
}

const pad4 = (n: number) => String(n).padStart(4, '0');
export const adrId = (n: number): EntityId => `ADR-${pad4(n)}`;

/** Entity id of a decision: "ADR-0036#15", "ADR-0037#D1-a", "ADR-0025#①". */
export const decisionId = (adr: EntityId, key: string): EntityId => `${adr}#${key}`;

const CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';

/**
 * Site anchor of a decision: `d15` for numbered decisions, the lower-cased key for lettered keys
 * (`d1-a`, `g5-g6`, `r1`), `q1` for circled ones (①). Matches the anchors the survey proposes for
 * casxi-build (`<a id="d15">`).
 */
export function decisionAnchor(key: string): string {
  const c = CIRCLED.indexOf(key);
  if (c !== -1) return `q${c + 1}`;
  if (/^\d/.test(key)) return `d${key}`;
  return key.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
}

/** Expand "4、7", "5–7、9", "3–5" into ["4","7"], ["5","6","7","9"], ["3","4","5"]. */
export function expandNumberList(s: string): string[] {
  const out: string[] = [];
  for (const piece of s.split(/[、,，和与及]/)) {
    const m = /^\s*(\d+)\s*(?:[–—-]\s*(\d+))?\s*$/.exec(piece);
    if (!m) continue;
    const a = Number(m[1]), b = m[2] ? Number(m[2]) : a;
    if (b < a || b - a > 100) continue;
    for (let i = a; i <= b; i++) out.push(String(i));
  }
  return [...new Set(out)];
}

/**
 * Resolve a link URL found in a decision file to a casxi-build path (and anchor). `from` is the
 * file (an in-page "#anchor" link then resolves to it) or its directory (default; an in-page link
 * then names no path and resolves to undefined, never to the directory).
 */
export function resolveAdrLink(url: string, from = DECISIONS_DIR): { path: string; anchor?: string } | undefined {
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) return undefined;
  const hash = url.indexOf('#');
  const file = hash === -1 ? url : url.slice(0, hash);
  let anchor = hash === -1 ? undefined : url.slice(hash + 1);
  if (anchor) {
    try { anchor = decodeURIComponent(anchor); } catch { /* keep as written */ }
  }
  if (file === '' && from.endsWith('/')) return undefined;
  const base = from.endsWith('/') ? from : posix.dirname(from) + '/';
  let path: string;
  try {
    path = file === '' ? from : posix.normalize(posix.join(base, decodeURI(file)));
  } catch {
    path = posix.normalize(posix.join(base, file));
  }
  if (path.startsWith('..') || path.startsWith('/')) return undefined;
  return anchor ? { path, anchor } : { path };
}

/** ADR id of a casxi-build path in docs/decisions (the alias resolves to ADR-0009). */
export function adrOfPath(path: string): EntityId | undefined {
  if (path === ALIAS_PATH) return 'ADR-0009';
  const m = FILE_RE.exec(path);
  return m ? `ADR-${m[1]}` : undefined;
}

function lineAt(text: string, offset: number): number {
  let n = 0;
  for (let i = text.indexOf('\n'); i !== -1 && i < offset; i = text.indexOf('\n', i + 1)) n++;
  return n;
}

function cap(text: string): { text: string; truncated: boolean } {
  return text.length > DECISION_TEXT_LIMIT ? { text: text.slice(0, DECISION_TEXT_LIMIT), truncated: true } : { text, truncated: false };
}

// ---------------------------------------------------------------------------------------------
// 日期 and 状态

// The head: the ADR's day, optionally the time zone.
const DATE_HEAD = /^(\d{4}-\d{2}-\d{2})(?:（America\/Los_Angeles）)?/;
// When a decision clause says it happened: 同日 (the date stated last), a day, or a day range whose
// end may leave out the year ("2026-11-05 至 11-06").
const WHEN = String.raw`(?:(同日)|\s*(\d{4}-\d{2}-\d{2})(?:\s*至\s*(\d{4}-)?(\d{2}-\d{2}))?)`;
// "负责人的决定作于 …", "负责人的要求与决定作于 …" (ADR-0042), "负责人的决定与 krepi 的会签都作于 …" (ADR-0038).
const DECIDED_CLAUSE = new RegExp(String.raw`^负责人的(?:要求与)?决定(?:与 krepi 的会签都)?作于${WHEN}$`);
// A further group of answers and its day: "起草前另问的五题、…待负责人定的四项同日回答",
// "krepi、kosmo 第二轮评审中交负责人的六项 2026-11-12 回答" (ADR-0041).
const ANSWERED_CLAUSE = new RegExp(String.raw`^[^\d，；。]*?\S${WHEN}\s*(?:回答|作答)$`);

export interface AdrDate {
  day?: Day;
  decidedDays?: { from: Day; to: Day };
  /** The bullet matched the documented grammar exactly. */
  exact: boolean;
}

/**
 * Parse a 日期 value (survey §1 "Date grammar", extended):
 *
 *   DAY[（America/Los_Angeles）][；DECIDED[（，|；）ANSWERED]*][。]
 *   DECIDED  = 负责人的[要求与]决定[与 krepi 的会签都]作于 WHEN
 *   ANSWERED = <who or what, no digits> WHEN 回答
 *   WHEN     = 同日 | YYYY-MM-DD [至 [YYYY-]MM-DD]
 *
 * 同日 is the day stated last (the ADR's day in DECIDED). `decidedDays` spans every day the
 * clauses name. Anything else is drift (`exact` false, day = the first date written), and so is a
 * decision day after the ADR's day or a range that ends before it starts.
 */
export function parseAdrDate(value: string): AdrDate {
  const v = plainText(value).trim().replace(/。$/, '');
  const head = DATE_HEAD.exec(v);
  const drift = (): AdrDate => {
    const any = /\d{4}-\d{2}-\d{2}/.exec(v);
    return any ? { day: any[0], exact: false } : { exact: false };
  };
  if (!head) return drift();
  const day = head[1];
  const rest = v.slice(head[0].length);
  if (rest === '') return { day, exact: true };
  if (!rest.startsWith('；')) return drift();
  const parts = rest.slice(1).split(/[，；]/);
  const days: Day[] = [];
  let last = day;
  for (let i = 0; i < parts.length; i++) {
    const m = (i === 0 ? DECIDED_CLAUSE : ANSWERED_CLAUSE).exec(parts[i].trim());
    if (!m) return drift();
    if (m[1]) {
      days.push(last);
      continue;
    }
    const from = m[2];
    const to = m[4] ? `${m[3] ? m[3].slice(0, 4) : from.slice(0, 4)}-${m[4]}` : from;
    if (to < from) return drift();
    days.push(from, to);
    last = to;
  }
  const sorted = [...days].sort();
  const decidedDays = { from: sorted[0], to: sorted.at(-1)! };
  if (decidedDays.to > day) return { day, decidedDays, exact: false };
  return { day, decidedDays, exact: true };
}

const STATUS_HEADS: [RegExp, Adr['status']][] = [
  [/^(?:部分(?:被.{0,40}?)?(?:取代|替代)|PARTIALLY[ -]SUPERSEDED)/i, 'partially-superseded'],
  [/^(?:已被.{0,40}?取代|已取代|SUPERSEDED)/i, 'superseded'],
  [/^(?:提议|草案|待批准|PROPOSED)/i, 'proposed'],
  [/^(?:ACCEPTED|架构方向已采纳|已采纳|采纳设计)/, 'accepted'],
];

/** Status of a 状态 value by its head (survey §2). `known` is false when no head matched. */
export function parseAdrStatus(value: string): { status: Adr['status']; head?: string; known: boolean } {
  const v = plainText(value).trim();
  for (const [re, status] of STATUS_HEADS) {
    const m = re.exec(v);
    if (m) return { status, head: m[0], known: true };
  }
  return { status: 'accepted', known: false };
}

// ---------------------------------------------------------------------------------------------
// Projects

const TITLE_PROJECTS: [RegExp, ProjectId][] = [
  [/krepi/, 'krepi'], [/kalyx/, 'kalyx'], [/kosmo/, 'kosmo'], [/kyto/, 'kyto'], [/koine/, 'koine'], [/kyma/, 'kyma'],
  [/kamp/, 'kamp'], [/krino/, 'krino'], [/kyklo/, 'kyklo'],
  [/\bCAS\b|casxi-cas/, 'cas'], [/\bSystem\b|casxi-system/, 'system'],
];
const FROZEN: ProjectId[] = ['system', 'cas', 'kyma'];

/**
 * Projects of ADR-0001–0009, whose titles do not name one (survey table A: "SYS → kyto, krepi"
 * lists the successors a frozen-era decision still binds). Confidence 'owner'.
 */
export const CURATED_PROJECTS: Record<number, ProjectId[]> = {
  1: ['build'], 2: ['build'], 3: ['system'], 4: ['system', 'krepi', 'kyto'], 5: ['system'], 6: ['system'],
  7: ['system', 'kosmo'], 8: ['system', 'krepi'], 9: ['system'],
};

/** Work IDs of another project mentioned at least this often in the decision section add it. */
export const BODY_PROJECT_MIN = 3;

/** Projects named in a title, active projects first, each in title order. */
export function titleProjects(title: string): ProjectId[] {
  const found: { p: ProjectId; at: number }[] = [];
  for (const [re, p] of TITLE_PROJECTS) {
    const m = re.exec(title);
    if (m) found.push({ p, at: m.index });
  }
  found.sort((a, b) => Number(FROZEN.includes(a.p)) - Number(FROZEN.includes(b.p)) || a.at - b.at);
  return found.map(f => f.p);
}

// ---------------------------------------------------------------------------------------------
// Prose masking and clauses

interface Span { start: number; end: number }

interface Masked {
  /** Same length as the input: link URLs, code, math, quotes and （…） replaced by spaces. */
  mask: string;
  /** As `mask`, but quotes kept (part phrases such as “默认”第 3 项 read through it). */
  light: string;
  quotes: Span[];
  parens: Span[];
}

function blank(chars: string[], s: number, e: number): void {
  for (let i = s; i < e && i < chars.length; i++) if (chars[i] !== '\n') chars[i] = ' ';
}

/** Mask everything a verb search must not see; quotes and top-level parentheticals are recorded. */
export function maskProse(raw: string): Masked {
  const c = raw.split('');
  const re = (r: RegExp, fn: (m: RegExpExecArray) => void) => {
    for (const m of c.join('').matchAll(r)) fn(m as RegExpExecArray);
  };
  // Inline links and reference links: keep the text, blank the brackets and the target.
  re(/\[([^[\]\n]*)\](\([^()\s]*(?:\([^()]*\)[^()\s]*)*(?:\s+"[^"]*")?\)|\[[^\]\n]*\])/g, m => {
    blank(c, m.index, m.index + 1);
    blank(c, m.index + 1 + m[1].length, m.index + m[0].length);
  });
  re(/<[a-z][^>\n]*>|<\/[a-z]+>/gi, m => blank(c, m.index, m.index + m[0].length));
  re(/`[^`\n]*`/g, m => blank(c, m.index, m.index + m[0].length));
  re(/\$[^$\n]+\$/g, m => blank(c, m.index, m.index + m[0].length));
  const light = [...c];
  const quotes: Span[] = [];
  const pairs: [string, string][] = [['“', '”'], ['「', '」'], ['‘', '’']];
  for (let i = 0; i < c.length; i++) {
    const p = pairs.find(([o]) => o === c[i]);
    if (!p) continue;
    const j = c.indexOf(p[1], i + 1);
    if (j === -1) continue;
    quotes.push({ start: i, end: j + 1 });
    blank(c, i, j + 1);
    i = j;
  }
  re(/"[^"\n]*"/g, m => {
    quotes.push({ start: m.index, end: m.index + m[0].length });
    blank(c, m.index, m.index + m[0].length);
  });
  const parens: Span[] = [];
  let depth = 0, open = -1;
  for (let i = 0; i < c.length; i++) {
    if (c[i] === '（') {
      if (depth === 0) open = i;
      depth++;
    } else if (c[i] === '）' && depth > 0) {
      depth--;
      if (depth === 0) {
        parens.push({ start: open, end: i + 1 });
        blank(c, open, i + 1);
        blank(light, open, i + 1);
      }
    }
  }
  return { mask: c.join(''), light: light.join(''), quotes, parens };
}

const inside = (spans: Span[], at: number) => spans.some(s => at >= s.start && at < s.end);

/** Clause spans of a masked text: split at ；。： (and blank lines); `colon: false` keeps ：. */
function clauses(mask: string, colon = true): Span[] {
  const out: Span[] = [];
  const sep = colon ? /[；。：]|\n\s*\n/g : /[；。]|\n\s*\n/g;
  let start = 0;
  for (const m of mask.matchAll(sep)) {
    out.push({ start, end: m.index! });
    start = m.index! + m[0].length;
  }
  out.push({ start, end: mask.length });
  return out.filter(s => mask.slice(s.start, s.end).trim() !== '');
}

interface AdrRef { id: EntityId; start: number; end: number }

/** ADR references in raw Markdown: `ADR-NNNN` mentions plus links to decision files with other text. */
function adrRefs(raw: string, self?: EntityId): AdrRef[] {
  const out: AdrRef[] = [];
  for (const r of scanRefs(raw, { bareNumbers: false })) {
    if (r.kind === 'adr' && r.id !== self) out.push({ id: r.id, start: r.start, end: r.end });
  }
  for (const m of raw.matchAll(/\[([^[\]\n]*)\]\(([^()\s]+)\)/g)) {
    if (/ADR-\d{4}/.test(m[1])) continue;
    const target = resolveAdrLink(m[2]);
    const id = target ? adrOfPath(target.path) : undefined;
    if (id && id !== self) out.push({ id, start: m.index!, end: m.index! + m[0].length });
  }
  return out.sort((a, b) => a.start - b.start);
}

// ---- part phrases ----

const P_NUM = String.raw`(?:\d+(?:\.\d+)?|\(\d+\))`;
const P_NUMS = String.raw`${P_NUM}(?:\s*[、–]\s*${P_NUM})*`;
const P_ID = String.raw`(?:(?!ADR-)[A-Z]{1,3}-[A-Z]?\d+(?:\.\d+)?|[A-Z]\d+(?:-[a-z])?)`;
const P_IDS = String.raw`${P_ID}(?:\s*[、–]\s*${P_ID})*`;
const P_UNIT = String.raw`(?:(?:决策|决定)\s*${P_NUMS}(?:\s*\([a-z0-9]\))?(?:\s*第\s*${P_NUMS}\s*(?:步|项|小点|条))?` +
  String.raw`|第\s*${P_NUMS}\s*(?:项|节|条|步|小点)(?:\s*风险\s*${P_NUM})?` +
  String.raw`|复核条件(?:\s*第\s*${P_NUMS}\s*条)?|“默认”\s*第\s*${P_NUM}\s*项|[①-⑳](?:\s*[–、]\s*[①-⑳])*|${P_IDS})`;
const PART_RE = new RegExp(String.raw`^[\s\u00a0]*(?:的\s*)?(${P_UNIT}(?:\s*(?:中的|的|中|与|和|及|、)\s*${P_UNIT})*)(?![0-9A-Za-z])`);

/**
 * The part phrase at the start of `text` (prose after an ADR reference, links, code and
 * parentheticals blanked): "决策 3 的 P2", "OM-2、OM-3、OM-7", "① 的 R-T5、R-T6", "第 5 节风险 10",
 * "复核条件第 1、2、6 条", "“默认”第 3 项". "" when none.
 */
export function partOf(text: string): string {
  const m = PART_RE.exec(text);
  if (!m) return '';
  return m[1].replace(/[\s\u00a0]+/g, ' ').replace(/\s*、\s*/g, '、').replace(/\s*–\s*/g, '–').trim();
}

/** Whether part `q` already contains part `p` as a whole unit ("决策 15" does not contain "决策 1"). */
function containsPart(q: string, p: string): boolean {
  for (let i = q.indexOf(p); i !== -1; i = q.indexOf(p, i + 1)) {
    const before = q[i - 1], after = q[i + p.length];
    if (!(before && /[0-9A-Za-z.]/.test(before)) && !(after && /[0-9A-Za-z.]/.test(after))) return true;
  }
  return false;
}

// ---- verbs ----

type VerbType = AdrRelationType | 'applies?';

const PRE_VERBS: [RegExp, VerbType][] = [
  [/^不(?:修订|修改|取代|替代|补充|细化)/, 'keeps'],
  [/^部分取代/, 'partially-supersedes'],
  [/^重新确定/, 'applies'],
  [/^(?:取代|替代|替换)/, 'supersedes'],
  [/^(?:修订|修改)/, 'revises'],
  [/^补充/, 'supplements'],
  [/^细化/, 'refines'],
  [/^扩展/, 'extends'],
  [/^推广/, 'generalizes'],
  [/^(?:落实|执行|写定)/, 'implements'],
  [/^(?:遵循|延续|继(?!续))/, 'consistent-with'],
  [/^记录/, 'applies?'],
  [/^保留/, 'keeps'],
];
const PRE_RE = /不(?:修订|修改|取代|替代|补充|细化)|部分取代|重新确定|取代|替代|替换|修订|修改|补充|细化|扩展|推广|落实|执行|写定|遵循|延续|继(?!续)|记录|保留/g;

const BRACKETS: Record<string, [RegExp, AdrRelationType][]> = {
  '与': [[/一致|同向|并行|共同实施/, 'consistent-with'], [/交叠/, 'overlaps']],
  '在': [[/之内/, 'within']],
  '把': [[/推广/, 'generalizes'], [/扩展/, 'extends'], [/用到/, 'applies']],
};
const OPEN_RE = /[与在把]/g;

const POST_WORDS: [RegExp, AdrRelationType][] = [
  [/读法/, 'reinterprets'], [/适用/, 'applies'], [/扩展/, 'extends'], [/推广/, 'generalizes'],
  [/(?<!正文(?:的)?\s?)(?:不变|不改)/, 'keeps'],
];

/** Default relation of refs in legacy header keys that are themselves relation verbs. */
const LABEL_TYPES: Record<string, AdrRelationType> = {
  '替代范围': 'partially-supersedes', '细化范围': 'refines', '后续细化': 'refines', '关联': 'related', '关系': 'related',
};

interface Token { pos: number; end: number; verb: string; type?: VerbType; open?: string }

function tokensOf(mask: string, span: Span): Token[] {
  const s = mask.slice(span.start, span.end);
  const out: Token[] = [];
  for (const m of s.matchAll(PRE_RE)) {
    const type = PRE_VERBS.find(([re]) => re.test(m[0]))![1];
    out.push({ pos: span.start + m.index!, end: span.start + m.index! + m[0].length, verb: m[0], type });
  }
  for (const m of s.matchAll(OPEN_RE)) out.push({ pos: span.start + m.index!, end: span.start + m.index! + 1, verb: m[0], open: m[0] });
  return out.sort((a, b) => a.pos - b.pos);
}

/** A relation as found in one clause, before merging (`proseRelations`). */
export interface RawRelation {
  type: AdrRelationType;
  verb: string;
  to: EntityId;
  part: string;
  text: Md;
  line: number;
  decisions: string[];
  source: RelationSource;
}

export interface ProseOpts {
  self?: EntityId;
  /** Header key the text came from (默认 relation for refs without a verb). */
  label?: string;
  /** Strict: only explicit verbs and brackets (no post-ref phrases, label defaults or 'related'). */
  strict?: boolean;
  source: RelationSource;
  /** File line of the first line of `raw`. */
  line: number;
  /** Own decision of a decision-title parenthetical. */
  decision?: string;
}

const OWN_DECISION = /^(?:本 ADR )?决策 ?([\d、–\- ]+)(?:$|[，；])/;

/** Relations stated in a piece of prose (one header value, a title, a parenthetical). */
export function proseRelations(raw: string, opts: ProseOpts): RawRelation[] {
  const out: RawRelation[] = [];
  for (const seg of segmentsOf(raw)) processSegment(raw, seg, opts, out);
  return out;
}

interface Segment extends Span {
  /** A "- " sub-bullet: its first ADR is the subject every clause of the bullet is about. */
  bullet: boolean;
}

/** Sub-bullet segments of a header value ("- …" lines at column 0 after dedent); one segment when none. */
function segmentsOf(raw: string): Segment[] {
  const lines = raw.split('\n');
  const starts: number[] = [];
  let off = 0;
  const offsets = lines.map(l => { const o = off; off += l.length + 1; return o; });
  lines.forEach((l, i) => { if (/^[-*] /.test(l)) starts.push(i); });
  if (starts.length === 0) return [{ start: 0, end: raw.length, bullet: false }];
  const out: Segment[] = [];
  if (starts[0] > 0 && raw.slice(0, offsets[starts[0]]).trim() !== '') out.push({ start: 0, end: offsets[starts[0]], bullet: false });
  starts.forEach((li, k) => {
    const end = k + 1 < starts.length ? offsets[starts[k + 1]] : raw.length;
    out.push({ start: offsets[li] + 2, end, bullet: true });
  });
  return out;
}

const PART_LEAD = /^(?:决策 ?\d|复核条件|第 ?\d|[①-⑳])/;
const NOT_A_PART = /不变|不改|无关/;

function addRawPart(r: RawRelation, p: string): void {
  if (p) r.part = r.part ? `${r.part}；${p}` : p;
}

/**
 * Relations of one segment. A clause that has no ADR reference but starts with a part phrase
 * ("决策 10 中…", "复核条件中…") adds a part to the relation it continues: in a sub-bullet, the
 * bullet's latest positive relation; in a paragraph, only the relation of the clause just before
 * (a paragraph's "决策 4 …" usually means this ADR's own decision). A clause that names the same
 * ADR again without a verb does the same ("取代 X 的以下部分：X 决策 8 中…").
 */
function processSegment(full: string, seg: Segment, opts: ProseOpts, out: RawRelation[]): void {
  const raw = full.slice(seg.start, seg.end);
  const { mask, light, quotes, parens } = maskProse(raw);
  const refs = adrRefs(raw, opts.self).filter(r => !inside(quotes, r.start) && !inside(parens, r.start));
  const lineOf = (at: number) => opts.line + lineAt(full, seg.start + at);
  const subject = refs[0]?.id;
  let latest: RawRelation | undefined;     // latest positive relation of the segment
  let previous: RawRelation | undefined;   // the relation the previous clause stated or continued

  for (const cl of clauses(mask)) {
    const continues = seg.bullet ? latest : previous;
    let stated: RawRelation | undefined;
    const emit = (r: RawRelation) => {
      out.push(r);
      if (r.type !== 'related' && r.type !== 'keeps') { stated = r; latest = r; }
    };
    const inClause = refs.filter(r => r.start >= cl.start && r.start < cl.end);
    const toks = tokensOf(mask, cl);
    const clauseText = raw.slice(cl.start, cl.end).trim().replace(/^\*+\s*/, '').replace(/\s*\*+$/, '');
    const own = parens
      .filter(p => p.start >= cl.start && p.start < cl.end)
      .map(p => OWN_DECISION.exec(raw.slice(p.start + 1, p.end - 1).trim()))
      .flatMap(m => (m ? expandNumberList(m[1]) : []));
    const decisions = opts.decision ? [opts.decision, ...own] : own;
    const lead = mask.slice(cl.start, cl.end).replace(/^[\s*]+/, '');
    const leadLight = light.slice(cl.start, cl.end).replace(/^[\s*]+/, '');

    if (inClause.length === 0) {
      if (opts.strict) { previous = undefined; continue; }
      // "补充决策 6 的形式化组织": a verb with an implicit target, the segment's subject ADR.
      const lv = /^(补充|修订|修改|取代|细化|落实|执行|写定)(?=\s*(?:决策|第|复核条件|[①-⑳]))/.exec(lead);
      if (lv && subject) {
        const type = PRE_VERBS.find(([re]) => re.test(lv[1]))![1] as AdrRelationType;
        emit({
          type, verb: lv[1], to: subject, part: partOf(leadLight.slice(lv[1].length)), text: clauseText,
          line: lineOf(cl.start), decisions, source: opts.source,
        });
      } else if (continues && PART_LEAD.test(lead)) {
        if (!NOT_A_PART.test(lead)) addRawPart(continues, partOf(leadLight));
        stated = continues;
      }
      previous = stated;
      continue;
    }

    inClause.forEach((ref, k) => {
      const next = inClause[k + 1];
      const untilNext = mask.slice(ref.end, next ? next.start : cl.end);
      const after = mask.slice(ref.end, cl.end);
      const lightNext = light.slice(ref.end, next ? next.start : cl.end);
      const part = partOf(lightNext);
      const pm = PART_RE.exec(lightNext);
      const afterPart = pm ? lightNext.slice(pm[0].length) : lightNext;
      let type: AdrRelationType | undefined;
      let verb = '';
      let skip = false;

      // 1. The nearest verb or bracket opener before the ref.
      const before = toks.filter(t => t.end <= ref.start).reverse();
      for (const t of before) {
        if (t.open) {
          const nextPre = toks.find(x => x.type && x.pos >= ref.end);
          const window = mask.slice(ref.end, nextPre ? nextPre.pos : cl.end);
          const hit = BRACKETS[t.open].map(([re, ty]) => ({ m: re.exec(window), ty })).filter(x => x.m).sort((a, b) => a.m!.index - b.m!.index)[0];
          if (hit) {
            type = hit.ty;
            verb = `${t.open}…${hit.m![0]}`;
            break;
          }
          continue;
        }
        if (t.type === 'applies?') {
          if (/适用/.test(after)) { type = 'applies'; verb = `${t.verb}…适用`; break; }
          continue;
        }
        type = t.type as AdrRelationType;
        verb = t.verb;
        if (type !== 'revises' && type !== 'keeps' && /^\s*(?:中\s*)?的\s*读法/.test(afterPart)) {
          type = 'reinterprets';
          verb = '的读法';
        }
        break;
      }
      // 2. The relation being continued names the same ADR again.
      if (!type && continues && ref.id === continues.to && !/不变|不改|无关|先例|正文/.test(after)) {
        addRawPart(continues, part);
        stated = continues;
        return;
      }
      // 3. Post-ref phrases, boilerplate and citations.
      if (!type && !opts.strict) {
        if (/先例|无关/.test(untilNext)) skip = true;
        else if (/^[^读适扩推]*正文/.test(untilNext)) skip = true;
        else {
          const hit = POST_WORDS.map(([re, ty]) => ({ m: re.exec(after), ty })).filter(x => x.m).sort((a, b) => a.m!.index - b.m!.index)[0];
          if (hit) { type = hit.ty; verb = hit.m![0]; }
        }
        if (!skip && !type && opts.label) {
          type = LABEL_TYPES[opts.label];
          verb = opts.label;
        }
      }
      if (skip || !type) return;
      if (type === 'supersedes' && (part || /部分/.test(untilNext))) type = 'partially-supersedes';
      emit({ type, verb, to: ref.id, part, text: clauseText, line: lineOf(ref.start), decisions, source: opts.source });
    });
    previous = stated;
  }

  // Parentheticals are clauses of their own: an outer verb does not govern a ref inside them.
  for (const p of parens) {
    const inner: Segment = { start: seg.start + p.start + 1, end: seg.start + p.end - 1, bullet: false };
    if (inner.end <= inner.start) continue;
    processSegment(full, inner, { ...opts, strict: true }, out);
  }
}

/** Merge raw relations into one per (type, target); drop 'related'/'keeps' when a typed one exists. */
function mergeRelations(from: EntityId, raws: RawRelation[], structured: boolean): AdrRelationX[] {
  const byKey = new Map<string, AdrRelationX>();
  for (const r of raws) {
    if (r.to === from) continue;
    const key = `${r.type} ${r.to}`;
    let x = byKey.get(key);
    if (!x) {
      x = { type: r.type, verb: r.verb, from, to: r.to, text: r.text, parts: [], decisions: [], source: r.source, structured, line: r.line };
      byKey.set(key, x);
    }
    for (const p of r.part ? r.part.split('；') : []) addPart(x.parts, p);
    for (const d of r.decisions) if (!x.decisions.includes(d)) x.decisions.push(d);
  }
  const all = [...byKey.values()];
  const positive = new Set(all.filter(r => r.type !== 'related' && r.type !== 'keeps').map(r => r.to));
  const typed = new Set(all.filter(r => r.type !== 'related').map(r => r.to));
  return all
    .filter(r => !(r.type === 'related' && typed.has(r.to)) && !(r.type === 'keeps' && positive.has(r.to)))
    .map(finishRelation);
}

function addPart(parts: string[], p: string): void {
  if (!p || parts.some(q => containsPart(q, p))) return;
  for (let i = parts.length - 1; i >= 0; i--) if (containsPart(p, parts[i])) parts.splice(i, 1);
  parts.push(p);
}

function finishRelation(r: AdrRelationX): AdrRelationX {
  const out: AdrRelationX = { ...r };
  if (r.parts.length > 0) out.part = r.parts.join('；');
  else delete out.part;
  return out;
}

// ---------------------------------------------------------------------------------------------
// Later changes (后续变更): entries and the relations they note

/** An entry starts with a date followed by the ADR or the person that changed the decision. */
const ENTRY_START = /(?:^|(?<=[；。]\s*))(\d{4}-\d{2}-\d{2}) (?=\[?ADR-\d{4}|负责人|用户)/g;

function laterEntries(raw: string, line: number, self: EntityId, from: LaterChange['from']): LaterChange[] {
  const starts = [...raw.matchAll(ENTRY_START)].map(m => m.index!);
  if (starts.length === 0 || starts[0] !== 0) starts.unshift(0);
  const out: LaterChange[] = [];
  starts.forEach((s, i) => {
    const e = i + 1 < starts.length ? starts[i + 1] : raw.length;
    const text = raw.slice(s, e).trim();
    if (!text || /^暂无/.test(text)) return;
    const day = /^(\d{4}-\d{2}-\d{2}) /.exec(text)?.[1] ?? /^同日（(\d{4}-\d{2}-\d{2})）/.exec(text)?.[1];
    const adrs = [...new Set(adrRefs(text, self).map(r => r.id))];
    out.push({ ...(day ? { day } : {}), adrs, text, line: line + lineAt(raw, s), from });
  });
  return out;
}

/**
 * Relations a later-change note records (from the named ADR to `self`): "[ADR-0039] 按…决定修订本
 * ADR", "由 ADR-0006 补充为…", "已由 [ADR-0004] 替换为…". Only the first ADR of a clause counts;
 * a verb whose object is another ADR ("修订 ADR-0004") is not about `self`. Negations never count.
 */
interface NotedRaw extends RawRelation {
  /** The ADR the note names (the relation's source). */
  by: EntityId;
}

function notedRelations(raw: string, line: number, self: EntityId, label?: string): NotedRaw[] {
  const out: NotedRaw[] = [];
  const { mask, light, quotes } = maskProse(raw);
  const refs = adrRefs(raw, self).filter(r => !inside(quotes, r.start));
  for (const cl of clauses(mask, false)) {
    const ref = refs.find(r => r.start >= cl.start && r.start < cl.end);
    if (!ref) continue;
    const toks = tokensOf(mask, cl).filter(t => t.type && t.type !== 'keeps' && t.type !== 'applies?');
    let t = toks.find(x => x.pos >= ref.end);
    let type: AdrRelationType | undefined;
    if (t) {
      const objectRef = refs.find(r => r.start >= t!.end && r.start < cl.end && mask.slice(t!.end, r.start).trim() === '');
      if (objectRef) continue;
    } else {
      // A verb before the ref only as the entry's topic ("2026-10-08 命名补充：…见 [ADR-0002]").
      t = toks.filter(x => x.end <= ref.start).pop();
      if (t && !/^\s*(?:\d{4}-\d{2}-\d{2})?\s*\S{0,6}$/.test(mask.slice(cl.start, t.pos))) t = undefined;
    }
    if (t) type = t.type as AdrRelationType;
    else if (label && LABEL_TYPES[label] && label !== '关联') type = LABEL_TYPES[label];
    if (!type) continue;
    let part = t ? partOf(light.slice(t.end, cl.end)) : '';
    if (!part) part = partOf(light.slice(cl.start, cl.end).replace(/^\s*(?:\d{4}-\d{2}-\d{2}\s*)?/, ''));
    if (type === 'supersedes' && part) type = 'partially-supersedes';
    out.push({
      type, verb: t?.verb ?? label ?? '', to: self, by: ref.id, part, text: raw.slice(cl.start, cl.end).trim(),
      line: line + lineAt(raw, cl.start), decisions: [], source: 'later-changes',
    });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Delivers, concludes, baselines

const DELIVERS_RE = /交付\s*`?((?:krepi|kalyx|kosmo|kyto|koine|kyma)\/\d+\.\d+\/[A-Z]\d{2}\/T\d{2})`?\s*(?:的\s*)?(D\d+(?:\s*[、–]\s*D?\d+)*)/g;

/** Task criteria delivered: "交付 `krepi/0.1/F01/T00` D3–D5" → krepi/0.1/F01/T00#D3, #D4, #D5. */
export function parseDelivers(raw: string): EntityId[] {
  const out: EntityId[] = [];
  for (const m of raw.matchAll(DELIVERS_RE)) {
    for (const n of expandNumberList(m[2].replace(/D/g, ''))) out.push(`${m[1]}#D${n}`);
  }
  return [...new Set(out)];
}

const OD_RE = /OD-[A-Z]?\d{2,3}(?![0-9A-Za-z_])/g;

// A verdict that follows the owner decisions it concludes: "OD-U03 由本 ADR 结案", "OD-K03 由此结案",
// "OD-K06、OD-K09、OD-K10 按决策 14 结案", "OD-K10 随冻结结案", "…一次结案", "OD-K06 结案：…",
// "OD-U01、OD-U04、OD-U05 由决定 5 回答" (ADR-0030). Not "…结案前/后/时", not "已结案" (an earlier
// ADR's), and not after 待/等/未/须 ("待 OD-K05 结案").
const NUMS = String.raw`\d+(?:\s*[、–]\s*\d+)*`;
const TRAILING_VERDICT = new RegExp(
  String.raw`(?:由本 ADR|由此|按决[策定]\s*${NUMS}|随[^\s、，；。：]{1,6}?|一次)?\s*(?:结案|作出结论)(?!前|之前|后|以后|时)` +
  String.raw`|由(?:本 ADR|决[策定]\s*${NUMS})\s*(?:回答|作答)`, 'g');
const NOT_YET = /(?:待|等|等到|直到|未|尚未|须|需|在)\s*$/;

/**
 * Owner decisions concluded in a piece of prose: 对 … 作出结论, 结案 OD-…, and ODs followed by a
 * verdict (TRAILING_VERDICT). IDs in quotes are not read; parentheticals are read on their own.
 */
export function parseConcludes(raw: string): string[] {
  const out: string[] = [];
  const visit = (text: string) => {
    const { mask, quotes, parens } = maskProse(text);
    const ods = [...text.matchAll(OD_RE)].map(m => ({ id: m[0], start: m.index!, end: m.index! + m[0].length }))
      .filter(o => !inside(quotes, o.start) && !inside(parens, o.start));
    for (const cl of clauses(mask)) {
      const s = mask.slice(cl.start, cl.end);
      const inCl = ods.filter(o => o.start >= cl.start && o.start < cl.end);
      for (const m of s.matchAll(/作出结论/g)) {
        const at = cl.start + m.index!;
        const dui = s.lastIndexOf('对', m.index!);
        if (dui === -1) continue;
        for (const o of inCl) if (o.start > cl.start + dui && o.end <= at) out.push(o.id);
      }
      for (const m of s.matchAll(/结案/g)) {
        let at = cl.start + m.index! + 2;
        for (const o of inCl.filter(x => x.start >= at)) {
          if (!/^[\s、，和与及]*$/.test(mask.slice(at, o.start))) break;
          out.push(o.id);
          at = o.end;
        }
      }
      for (const m of s.matchAll(TRAILING_VERDICT)) {
        let at = cl.start + m.index!;
        const chain: string[] = [];
        for (const o of [...inCl].reverse().filter(x => x.end <= at)) {
          if (!/^[\s、，和与及]*$/.test(mask.slice(o.end, at))) break;
          chain.unshift(o.id);
          at = o.start;
        }
        if (chain.length > 0 && !NOT_YET.test(mask.slice(cl.start, at))) out.push(...chain);
      }
    }
    for (const p of parens) visit(text.slice(p.start + 1, p.end - 1));
  };
  visit(raw);
  return [...new Set(out)];
}

const BASELINE_RE = /(?:`?(?:casxi-lab\/)?([A-Za-z][\w.-]*)`?)\s*(main|origin\/main)?@`([0-9a-f]{7,40})`/g;
/**
 * A commit as the spec writes it, `仓库键@提交` (0.3's DD-200), where BASELINE_RE does not read it:
 * without backticks, or the whole reference in one code span; not a citation (`repo@commit:path`).
 */
const BASELINE_KEYED = /`([a-z][a-z0-9-]*)@([0-9a-f]{7,40})`|(?<![\w`/.@#-])([a-z][a-z0-9-]*)@([0-9a-f]{7,40})(?![\w`:@/.-])/g;

/** The offset of the end of the value's first sentence (its first 。 outside brackets and code spans), or its length. */
function firstSentenceEnd(raw: string): number {
  let depth = 0, code = false;
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c === '`') code = !code;
    else if (code) continue;
    else if (c === '（' || c === '(') depth++;
    else if (c === '）' || c === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && c === '。') return i;
  }
  return raw.length;
}

/**
 * Baseline refs of a 基线 value (survey §9): the first SHA per repository is primary. Read as
 * `repo@`sha``, `repo main@`sha`` (and `origin/main@`) anywhere in the value, and, as the spec writes
 * a commit (`仓库键@提交`, the SHA not in backticks or the whole reference in a code span; 0.3's
 * DD-200), in its first sentence (before the first 。): the commits the baseline names; a commit the
 * later sentences cite (an example's source, a citation's) is no baseline.
 */
export function parseBaselines(raw: string, line: number): Baseline[] {
  const found: { at: number; repo: string; ref?: string; sha: string }[] = [];
  for (const m of raw.matchAll(BASELINE_RE)) {
    if (m[1] === 'main') continue;
    found.push({ at: m.index!, repo: m[1], ...(m[2] ? { ref: m[2] } : {}), sha: m[3] });
  }
  const end = firstSentenceEnd(raw);
  for (const m of raw.matchAll(BASELINE_KEYED)) {
    if (m.index! >= end) break;
    const repo = m[1] ?? m[3];
    if (repo !== 'main') found.push({ at: m.index!, repo, sha: m[2] ?? m[4] });
  }
  const seen = new Set<string>();
  const out: Baseline[] = [];
  for (const f of found.sort((a, b) => a.at - b.at)) {
    out.push({ repo: f.repo, ...(f.ref ? { ref: f.ref } : {}), sha: f.sha, primary: !seen.has(f.repo), line: line + lineAt(raw, f.at) });
    seen.add(f.repo);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Decisions

function decisionSection(md: MdDoc): MdSection | undefined {
  return md.allSections().find(s => s.depth === 2 && DECISION_SECTION.test(s.title.trim()));
}

/** Tag of a title parenthetical: the earliest authority tag, else 读法. */
export function tagOf(note: string | undefined): string | undefined {
  if (!note) return undefined;
  const hits = (['负责人已定', '推荐默认', '规则推出', '设计定'] as const)
    .map(t => ({ t, at: note.indexOf(t) })).filter(h => h.at !== -1).sort((a, b) => a.at - b.at);
  if (hits.length > 0) return hits[0].t;
  return /读法/.test(note) ? '读法' : undefined;
}

/** Split "标题（注）" into the title and the trailing parenthetical. */
function splitNote(title: string): { title: string; note?: string } {
  const t = title.trim().replace(/[。.]$/, '');
  if (!t.endsWith('）')) return { title: t };
  let depth = 0;
  for (let i = t.length - 1; i >= 0; i--) {
    if (t[i] === '）') depth++;
    else if (t[i] === '（' && --depth === 0) {
      const head = t.slice(0, i).trim();
      return head ? { title: head, note: t.slice(i + 1, -1) } : { title: t };
    }
  }
  return { title: t };
}

/** Text up to the first 。；： or newline outside （…）, cut at `limit` characters. */
function firstSentence(text: string, limit = 60): string {
  let depth = 0, end = text.length;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '（') depth++;
    else if (ch === '）' && depth > 0) depth--;
    else if (depth === 0 && /[。；：\n]/.test(ch)) { end = i; break; }
  }
  const s = text.slice(0, end).trim();
  return s.length > limit ? `${s.slice(0, limit)}…` : s;
}

interface ItemTitle { title: string; note?: string; titleRaw?: string; bold: boolean }

function itemTitle(raw: string): ItemTitle {
  const b = /^\*\*(.+?)\*\*([。.]?)(（[^）]*）)?/.exec(raw);
  if (b) {
    const s = splitNote(b[1]);
    const after = b[3] ? b[3].slice(1, -1) : undefined;
    return { title: plainText(s.title), note: s.note ?? after, titleRaw: b[1], bold: true };
  }
  return { title: firstSentence(plainText(raw)), bold: false };
}

interface DecisionsResult {
  scheme: DecisionScheme;
  decisions: DecisionX[];
  count: number;
  diagnostics: Diagnostic[];
  /** Relations stated in decision-title parentheticals ("（修订 ADR-0017 决策 11）"). */
  relations: RawRelation[];
  concludes: string[];
}

const D_HEAD = /^(D\d+)\s+(.+)$/;
const D_SUB = /^(D\d+-[a-z])\s+(.+)$/;
const ID_SUB = /^([GRO]\d+(?:[、–][GRO]?\d+)?)\s+(.+)$/;

function subKey(raw: string): { key: string; aliases?: string[] } {
  const m = /^([A-Z])(\d+)([、–])([A-Z])?(\d+)$/.exec(raw);
  if (!m) return { key: raw };
  const [, p, a, sep, , b] = m;
  const from = Number(a), to = Number(b);
  const aliases = sep === '–' ? Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => `${p}${from + i}`) : [`${p}${a}`, `${p}${b}`];
  return { key: `${p}${a}-${p}${b}`, aliases };
}

function parseDecisions(md: MdDoc, adr: EntityId, title: string, project: ProjectId | undefined, srcf: SrcFn): DecisionsResult {
  const diagnostics: Diagnostic[] = [];
  const decisions: DecisionX[] = [];
  const relations: RawRelation[] = [];
  const concludes: string[] = [];
  const sec = decisionSection(md);
  const base = (key: string, scheme: DecisionScheme) => ({
    id: decisionId(adr, key), kind: 'decision' as const, adr, key, scheme, anchor: decisionAnchor(key),
    ...(project ? { project } : {}),
  });

  const prose = (text: string, line: number, endLine: number, anchor?: string): DecisionsResult => {
    const { text: t, truncated } = cap(text.trim());
    decisions.push({ ...base('1', 'prose'), title, text: t, ...(truncated ? { truncated } : {}), src: srcf(line, endLine, anchor) });
    return { scheme: 'prose', decisions, count: 1, diagnostics, relations, concludes };
  };

  if (!sec) {
    const h2 = md.allSections().filter(s => s.depth === 2);
    if (h2.length === 0) return { scheme: 'prose', decisions, count: 0, diagnostics, relations, concludes };
    const first = h2[0], last = h2[h2.length - 1];
    return prose(md.slice(first.line, last.endLine), first.line, last.endLine);
  }

  const h3 = sec.children.filter(s => s.depth === 3);
  // d-items: ### D1 … with #### D1-a / G1 / R1 / O2–O5 sub-items.
  if (h3.some(s => D_HEAD.test(s.title)) || sec.title.trim() === '决策项') {
    let count = 0;
    for (const s of h3) {
      const m = D_HEAD.exec(s.title);
      if (!m) continue;
      count++;
      const key = m[1];
      const subs = s.children.filter(c => c.depth === 4);
      const introEnd = subs.length > 0 ? subs[0].line - 1 : s.endLine;
      const { text, truncated } = cap(md.slice(s.bodyLine, introEnd).trim());
      const ht = splitNote(m[2]);
      decisions.push({
        ...base(key, 'd-items'), title: ht.title, ...(ht.note ? { note: ht.note } : {}), ...(tagOf(ht.note) ? { tag: tagOf(ht.note) } : {}),
        text, ...(truncated ? { truncated } : {}), src: srcf(s.line, s.endLine, s.anchor),
      });
      for (const c of subs) {
        const sm = D_SUB.exec(c.title) ?? ID_SUB.exec(c.title);
        if (!sm) continue;
        const { key: k, aliases } = subKey(sm[1]);
        const st = splitNote(sm[2]);
        const body = md.slice(c.bodyLine, c.endLine).trim();
        const tag = tagOf(st.note) ?? (/负责人 \d{4}-\d{2}-\d{2} 选/.test(body) ? '负责人已定' : undefined);
        const capped = cap(body);
        decisions.push({
          ...base(k, 'd-items'), title: st.title, parent: key, group: s.title, ...(aliases ? { aliases } : {}),
          ...(st.note ? { note: st.note } : {}), ...(tag ? { tag } : {}),
          text: capped.text, ...(capped.truncated ? { truncated: true } : {}), src: srcf(c.line, c.endLine, c.anchor),
        });
      }
    }
    return { scheme: 'd-items', decisions, count, diagnostics, relations, concludes };
  }

  // circled: ### ① 项表示 …
  if (h3.some(s => CIRCLED.includes(s.title.trim()[0]))) {
    let count = 0;
    for (const s of h3) {
      const t = s.title.trim();
      if (!CIRCLED.includes(t[0])) continue;
      count++;
      const st = splitNote(t.slice(1).trim());
      const { text, truncated } = cap(md.slice(s.bodyLine, s.endLine).trim());
      decisions.push({
        ...base(t[0], 'circled'), title: st.title, ...(st.note ? { note: st.note } : {}), ...(tagOf(st.note) ? { tag: tagOf(st.note) } : {}),
        text, ...(truncated ? { truncated } : {}), src: srcf(s.line, s.endLine, s.anchor),
      });
    }
    return { scheme: 'circled', decisions, count, diagnostics, relations, concludes };
  }

  // Numbered items at column 0 inside the section (also under ### groups).
  const all = md.listItems(sec, { nested: true });
  const items = all.filter(i => i.depth === 0 && i.ordered);
  if (items.length === 0) return prose(sec.body, sec.line, sec.endLine, sec.anchor);

  const column0 = sec.body.split('\n').filter(l => /^\d+\. /.test(l)).length;
  if (column0 !== items.length) {
    diagnostics.push(diag('info', 'adr-decision-count-drift', `${adr}: ${items.length} numbered items parsed, ${column0} column-0 lines look like items`, srcf(sec.line)));
  }
  const grouped = h3.length > 0 && items.some(i => h3.some(g => g.contains(i.line)));
  const titles = items.map(i => itemTitle(i.raw));
  const scheme: DecisionScheme = grouped ? 'grouped' : titles.filter(t => t.bold).length * 2 >= titles.length ? 'bold' : 'numbered';

  items.forEach((item, k) => {
    // The number as written (Markdown renumbers "1. a / 3. b" as 1, 2).
    const n = Number.parseInt(item.marker, 10) || (item.number ?? k + 1);
    if (n !== k + 1) {
      diagnostics.push(diag('warning', 'adr-decision-numbering', `${adr}: decision item ${k + 1} is numbered ${n}`, srcf(item.line)));
    }
    const key = String(n);
    const t = titles[k];
    let group: MdSection | undefined;
    for (let s = md.sectionAt(item.line); s; s = s.parent) if (s.depth === 3) { group = s; break; }
    const gnote = group ? splitNote(group.title) : undefined;
    const tag = tagOf(t.note) ?? tagOf(gnote?.note);
    const steps = stepsOf(all, item, key);
    const { text, truncated } = cap(item.raw);
    decisions.push({
      ...base(key, scheme), number: n, title: t.title || `决策 ${n}`,
      ...(group ? { group: group.title } : {}), ...(t.note ? { note: t.note } : {}), ...(tag ? { tag } : {}),
      text, ...(truncated ? { truncated } : {}), ...(steps.length > 0 ? { steps } : {}),
      src: srcf(item.line, item.endLine),
    });
    if (t.note) {
      relations.push(...proseRelations(t.note, { self: adr, strict: true, source: 'decision-title', line: item.line, decision: key }));
      for (const m of t.note.matchAll(/((?:OD-[A-Z]?\d{2,3}[、，\s]*)+)的结论/g)) concludes.push(...(m[1].match(OD_RE) ?? []));
    }
  });
  return { scheme, decisions, count: items.length, diagnostics, relations, concludes };
}

function stepsOf(all: MdListItem[], item: MdListItem, key: string): { n: number; line: number; anchor: string }[] {
  const subs = all.filter(i => i.depth === 1 && i.line > item.line && i.line <= item.endLine);
  return subs.map((s, i) => ({ n: s.number ?? i + 1, line: s.line, anchor: `${decisionAnchor(key)}-s${s.number ?? i + 1}` }));
}

// ---------------------------------------------------------------------------------------------
// Front matter (docs/governance/metadata.md#adr)

interface FmRead {
  date?: Day;
  status?: Adr['status'];
  projects?: ProjectId[];
  relations?: AdrRelationX[];
  delivers?: EntityId[];
  concludes?: EntityId[];
  basis?: EntityId[];
}

const strings = (v: unknown): string[] | undefined =>
  Array.isArray(v) && v.every(x => typeof x === 'string' || typeof x === 'number') ? v.map(String) : undefined;

function readFrontMatter(md: MdDoc, adr: EntityId, srcf: SrcFn, diagnostics: Diagnostic[], rules?: MetadataRules): FmRead | undefined {
  const fm = md.frontMatter;
  if (fm.error) {
    diagnostics.push(diag('warning', 'adr-front-matter-invalid', `${adr}: front matter ignored: ${fm.error}`, srcf(fm.errorLine ?? 1)));
    return undefined;
  }
  const d = fm.data;
  if (!d) return undefined;
  const at = srcf(1, fm.endLine);
  const warn = (msg: string) => diagnostics.push(diag('warning', 'adr-front-matter-field', `${adr}: front matter ${msg}`, at));
  if (d.kind !== 'adr') {
    warn(`kind is ${JSON.stringify(d.kind)}, expected "adr"; ignored`);
    return undefined;
  }
  if (rules?.adrKeys) for (const k of Object.keys(d)) if (!rules.adrKeys.has(k)) warn(`has unknown key ${k}`);
  const out: FmRead = {};
  if (typeof d.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.date)) out.date = d.date;
  else warn('date is missing or not YYYY-MM-DD');
  // The values are metadata.md's (the status row of its ADR key table); without them none is read,
  // and nothing is reported (metadata-rules-missing or metadata-rules-unread says why).
  if (enumerated(rules?.adrStatus, d.status)) out.status = d.status;
  else if (rules?.adrStatus) warn(`status ${JSON.stringify(d.status)} is not one of ${[...rules.adrStatus.values].join(', ')}`);
  const projects = strings(d.projects);
  if (projects) {
    out.projects = [];
    for (const p of projects) {
      // The project keys are the first column of metadata.md's project key table (the run's spec for a
      // commit whose page has none); a former repository key is no alias (DD-149, OD-D185 question 11). A key
      // there that is no ProjectId (ktema) is known and gives the ADR no project.
      const projectIds = vocab().projects as readonly string[];
      const known = (rules?.projectKeys ?? projectIds).includes(p);
      const n = projectIds.includes(p) ? (p as ProjectId) : undefined;
      if (!known) warn(`projects names an unknown project ${p}`);
      else if (n) out.projects.push(n);
    }
  } else warn('projects is missing or not a list');
  if (d.relations !== undefined) {
    out.relations = [];
    if (!Array.isArray(d.relations)) warn('relations is not a list');
    else for (const r of d.relations as unknown[]) {
      const o = r as Record<string, unknown>;
      const type = o?.type as AdrRelationType, to = o?.adr;
      const known = typeof type === 'string' && (rules?.adrRelationTypes?.has(type) ?? true);
      if (!known || typeof to !== 'string' || !/^ADR-\d{4}$/.test(to)) {
        warn(`relation ${JSON.stringify(r)} is not {type, adr, part?} with a known type`);
        continue;
      }
      const part = typeof o.part === 'string' && o.part !== '' ? o.part : undefined;
      out.relations.push({
        type, from: adr, to, ...(part ? { part } : {}), parts: part ? [part] : [], decisions: [], source: 'front-matter', structured: true, line: fm.endLine,
      });
    }
  }
  for (const k of ['delivers', 'concludes', 'basis'] as const) {
    if (d[k] === undefined) continue;
    const v = strings(d[k]);
    if (v) out[k] = v;
    else warn(`${k} is not a list of strings`);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// One ADR

/**
 * Parse one decision file. `at` is a SourceRef of the file at its commit (repo, sha, path) or a
 * ParseCtx. Relations are this ADR's outgoing relations; inbound ones and relations noted in other
 * ADRs' 后续变更 are added by `linkAdrs`.
 */
export function parseAdr(text: string, path: string, at: SourceRef | ParseCtx, rules?: MetadataRules): ParsedAdr {
  const srcf = srcFactory(path, at);
  const md = parseMd(text);
  const diagnostics: Diagnostic[] = [];
  const h1 = md.headings.find(h => h.depth === 1);
  const fileM = FILE_RE.exec(path);
  const titleM = h1 ? TITLE_RE.exec(h1.text) : null;

  // The redirect stub.
  if (!titleM) {
    const isAlias = path === ALIAS_PATH || path.endsWith(`/${ALIAS_FILE}`);
    if (!isAlias) {
      diagnostics.push(diag('error', 'adr-title', `${path}: H1 is not "# ADR-NNNN：标题"`, srcf(h1?.line ?? 1)));
    }
    const target = md.links().map(l => resolveAdrLink(l.url)).map(t => (t ? adrOfPath(t.path) : undefined)).find(Boolean);
    if (isAlias && !target) diagnostics.push(diag('warning', 'adr-alias-target', `${path}: redirect names no ADR`, srcf(1)));
    const n = fileM ? Number(fileM[1]) : 0;
    const adr: AdrX = {
      id: path, kind: 'adr', title: h1?.text ?? posix.basename(path), src: srcf(h1?.line ?? 1),
      number: n, statusText: '', status: 'redirect', projects: [], header: [], relations: [], inbound: [],
      decisions: [], delivers: [], concludes: [], basis: [], amendedBy: [], fromFrontMatter: false,
      path, scheme: 'redirect', decisionCount: 0, ...(target ? { redirectTo: target } : {}),
      baselines: [], authorities: [], basisDocs: [], basisAdrs: [], processRecords: [], ownerDecisions: [], laterChangeEntries: [],
      publicWording: false, projectsFrom: 'curated',
    };
    if (target) adr.summary = `历史入口，正式编号为 ${target}。`;
    return { adr, decisions: [], diagnostics, notedRelations: [], proseRelations: [] };
  }

  const number = Number(titleM[1]);
  const id = adrId(number);
  const title = titleM[2].trim();
  if (fileM && Number(fileM[1]) !== number) {
    diagnostics.push(diag('error', 'adr-number-mismatch', `${path}: file number ${fileM[1]} but H1 says ADR-${titleM[1]}`, srcf(h1!.line)));
  }
  if (!fileM) diagnostics.push(diag('warning', 'adr-file-name', `${path}: file name does not match NNNN-slug.md`, srcf(1)));

  const bullets = md.headerBullets();
  const header = bullets.map(b => ({ label: b.label, value: b.value }));
  const byLabel = (l: string) => bullets.filter(b => b.label === l);
  const one = (l: string): HeaderBullet | undefined => byLabel(l)[0];
  for (const b of bullets) {
    if (!(HEADER_LABELS as readonly string[]).includes(b.label)) {
      diagnostics.push(diag('info', 'adr-header-label', `${id}: header bullet ${b.label ? `"${b.label}"` : 'without a label'} is not one of the known keys`, srcf(b.line)));
    }
  }

  const fm = readFrontMatter(md, id, srcf, diagnostics, rules);

  // 日期
  const dateB = one('日期');
  const date: AdrDate = dateB ? parseAdrDate(dateB.value) : { exact: false };
  if (!dateB) diagnostics.push(diag('warning', 'adr-date-missing', `${id}: no 日期 bullet`, srcf(h1!.line)));
  // With front matter the block's date is authoritative (ADR-0042); prose wording is then only noted.
  else if (!date.exact) diagnostics.push(diag(fm?.date ? 'info' : 'warning', 'adr-date-drift', `${id}: 日期 "${dateB.value}" does not match the documented grammar`, srcf(dateB.line)));
  if (fm?.date && date.day && fm.date !== date.day) {
    diagnostics.push(diag('warning', 'adr-front-matter-date', `${id}: front matter date ${fm.date} differs from 日期 ${date.day}`, srcf(dateB!.line)));
  }

  // 状态
  const statusB = one('状态');
  const st: { status: Adr['status']; head?: string; known: boolean } = statusB ? parseAdrStatus(statusB.value) : { status: 'accepted', known: false };
  if (!statusB) diagnostics.push(diag('warning', 'adr-status-missing', `${id}: no 状态 bullet`, srcf(h1!.line)));
  else if (!st.known) diagnostics.push(diag(fm?.status ? 'info' : 'warning', 'adr-status-unknown', `${id}: 状态 head not in the vocabulary`, srcf(statusB.line)));

  // Later changes: bullet, H2 section (ADR-0010), free dated paragraphs in the header (ADR-0001).
  const later: { raw: string; line: number; from: LaterChange['from']; label?: string }[] = [];
  for (const b of byLabel('后续变更')) later.push({ raw: b.value, line: b.line, from: 'bullet' });
  for (const p of headerParagraphs(md)) if (/^\d{4}-\d{2}-\d{2}/.test(p.raw)) later.push({ ...p, from: 'paragraph' });
  const laterSec = md.allSections().find(s => s.depth === 2 && s.title.trim() === '后续变更');
  if (laterSec) later.push({ raw: laterSec.body.trim(), line: laterSec.bodyLine + leadingBlank(laterSec.body), from: 'section' });
  const laterChangeEntries = later.flatMap(l => laterEntries(l.raw, l.line, id, l.from));
  const refinesB = byLabel('后续细化');
  for (const b of refinesB) laterChangeEntries.push(...laterEntries(b.value, b.line, id, 'refines-bullet'));
  const laterChanges = later.length > 0 ? later.map(l => l.raw).join('\n\n') : undefined;
  const noted: AdrRelationX[] = [];
  const notes: { raw: string; line: number; label?: string }[] = [...later, ...refinesB.map(b => ({ raw: b.value, line: b.line, label: '后续细化' }))];
  for (const l of notes) {
    for (const r of notedRelations(l.raw, l.line, id, l.label)) {
      noted.push(finishRelation({
        type: r.type, verb: r.verb, from: r.by, to: id, text: r.text, parts: r.part ? [r.part] : [], decisions: [],
        source: 'later-changes', structured: false, line: r.line, notedIn: id,
      }));
    }
  }

  // Relations from the prose.
  const raws: RawRelation[] = [];
  for (const b of bullets) {
    if (b.label === '关系' || b.label === '关联' || b.label === '替代范围' || b.label === '细化范围') {
      raws.push(...proseRelations(b.value, { self: id, label: b.label, source: b.label === '关系' ? 'relations' : 'header', line: b.line }));
    }
  }
  raws.push(...proseRelations(title, { self: id, strict: true, source: 'title', line: h1!.line }));
  const project0 = fm?.projects?.[0];
  const dec = parseDecisions(md, id, title, project0, srcf);
  diagnostics.push(...dec.diagnostics);
  raws.push(...dec.relations);
  const prose = mergeRelations(id, raws, false);

  // Delivers, concludes (关系, 状态, title, decision titles and texts), basis (依据).
  const relB = byLabel('关系');
  const relText = relB.map(b => b.value).join('\n');
  const deliversProse = parseDelivers(relText);
  const concludesProse = [...new Set([
    ...parseConcludes(relText), ...(statusB ? parseConcludes(statusB.value) : []), ...parseConcludes(title), ...dec.concludes,
    ...dec.decisions.flatMap(d => parseConcludes(d.text)),
  ])].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const basisB = one('依据');
  const basisLinks = basisB ? md.links({ line: basisB.line, endLine: basisB.endLine }) : [];
  const basis: EntityId[] = [], basisDocs: string[] = [], basisAdrs: EntityId[] = [];
  for (const l of basisLinks) {
    // Resolved against the file: an in-page link ("[不采纳的方案](#不采纳的方案)", ADR-0036) is the
    // ADR itself, not another document.
    const t = resolveAdrLink(l.url, path);
    if (!t || t.path === path) continue;
    const a = adrOfPath(t.path);
    if (a) { if (a !== id && !basisAdrs.includes(a)) basisAdrs.push(a); continue; }
    // Records and proposals by id (lib/archive.ts), other documents by path.
    const target = originalPath(t.path);
    if (target.startsWith('progress/history/') || target.startsWith('docs/proposals/')) { if (!basis.includes(target)) basis.push(target); }
    else if (!basisDocs.includes(t.path)) basisDocs.push(t.path);
  }
  const ownerDecisions: OwnerDecisionItem[] = basisB
    ? md.listItems(undefined, { nested: true })
      .filter(i => i.depth === 1 && i.ordered && i.line > basisB.line && i.line <= basisB.endLine)
      .map(i => ({ n: i.number!, text: i.raw, line: i.line }))
    : [];

  // Authority pointers in 状态 ("以 [X] 为准").
  const authorities: DocPointer[] = statusB ? authorityLinks(md, statusB) : [];
  const processRecords = statusB
    ? [...new Set(md.links({ line: statusB.line, endLine: statusB.endLine }).map(l => resolveAdrLink(l.url)?.path)
      .filter((x): x is string => x !== undefined).map(originalPath)
      .filter(x => x.startsWith('progress/history/') && !basis.includes(x)))]
    : [];

  // Projects.
  let projects: ProjectId[];
  let projectsFrom: AdrX['projectsFrom'];
  if (fm?.projects) { projects = fm.projects; projectsFrom = 'front-matter'; }
  else if (CURATED_PROJECTS[number]) { projects = [...CURATED_PROJECTS[number]]; projectsFrom = 'curated'; }
  else {
    projects = titleProjects(title);
    projectsFrom = 'title';
    const extra = bodyProjects(md, deliversProse).filter(p => !projects.includes(p));
    if (extra.length > 0) { projects.push(...extra); projectsFrom = 'title+body'; }
    if (projects.length === 0) diagnostics.push(diag('info', 'adr-projects-none', `${id}: no project in the title or body`, srcf(h1!.line)));
  }
  const project = projects[0];
  if (project && !project0) for (const d of dec.decisions) d.project = project;

  const baselines = byLabel('基线').flatMap(b => parseBaselines(b.value, b.line));
  const relations = fm ? (fm.relations ?? []) : prose;
  if (fm) compareRelations(id, fm.relations ?? [], prose, srcf, diagnostics);

  const day = fm?.date ?? date.day;
  const adr: AdrX = {
    id, kind: 'adr', title, ...(project ? { project } : {}), src: srcf(h1!.line),
    number, ...(day ? { day } : {}),
    ...(date.decidedDays ? { decidedDays: date.decidedDays } : {}),
    statusText: statusB?.value ?? '', status: fm?.status ?? st.status, projects, header, relations, inbound: [],
    ...(laterChanges !== undefined ? { laterChanges } : {}),
    decisions: dec.decisions.map(d => d.id),
    delivers: fm ? (fm.delivers ?? []) : deliversProse,
    concludes: fm ? (fm.concludes ?? []) : concludesProse,
    basis: fm ? (fm.basis ?? []) : basis,
    amendedBy: [], fromFrontMatter: fm !== undefined,
    path, scheme: dec.scheme, decisionCount: dec.count,
    ...(st.head ? { statusHead: st.head } : {}),
    ...(dateB ? { dateText: dateB.value } : {}),
    baselines, authorities, basisDocs, basisAdrs, processRecords, ownerDecisions, laterChangeEntries,
    publicWording: byLabel('公开性').length > 0, projectsFrom,
  };
  return { adr, decisions: dec.decisions, diagnostics, notedRelations: noted, proseRelations: prose };
}

function leadingBlank(s: string): number {
  let n = 0;
  for (const l of s.split('\n')) { if (l.trim() !== '') break; n++; }
  return n;
}

/** Paragraphs between the H1 and the first H2 (outside the header list). */
function headerParagraphs(md: MdDoc): { raw: string; line: number }[] {
  const out: { raw: string; line: number }[] = [];
  const kids = md.root.children;
  const h1 = kids.findIndex(n => n.type === 'heading' && n.depth === 1);
  for (let i = h1 + 1; i < kids.length; i++) {
    const n = kids[i] as Nodes;
    if (n.type === 'heading') break;
    if (n.type === 'paragraph') out.push({ raw: md.rawOf(n), line: n.position!.start.line });
  }
  return out;
}

function authorityLinks(md: MdDoc, b: HeaderBullet): DocPointer[] {
  const out: DocPointer[] = [];
  const raw = b.value;
  let from = 0;
  for (const l of md.links({ line: b.line, endLine: b.endLine })) {
    const at = raw.indexOf(l.raw, from);
    if (at === -1) continue;
    from = at + l.raw.length;
    const rest = raw.slice(from);
    const stop = rest.search(/[；。]/);
    if (!/为准/.test(stop === -1 ? rest : rest.slice(0, stop))) continue;
    const t = resolveAdrLink(l.url);
    if (t) out.push({ path: t.path, ...(t.anchor ? { anchor: t.anchor } : {}), line: l.line });
  }
  return out;
}

/** Projects whose work IDs the decision section mentions at least BODY_PROJECT_MIN times, plus delivered tasks' projects. */
function bodyProjects(md: MdDoc, delivers: EntityId[]): ProjectId[] {
  const counts = new Map<ProjectId, number>();
  for (const d of delivers) counts.set(d.split('/')[0] as ProjectId, BODY_PROJECT_MIN);
  const sec = decisionSection(md);
  if (sec) {
    for (const r of scanRefs(sec.body, { bareNumbers: false })) {
      if (r.kind !== 'work') continue;
      const p = r.id.split('/')[0];
      if ((vocab().projects as readonly string[]).includes(p)) counts.set(p as ProjectId, (counts.get(p as ProjectId) ?? 0) + 1);
    }
  }
  return [...counts.entries()].filter(([, n]) => n >= BODY_PROJECT_MIN).sort((a, b) => b[1] - a[1]).map(([p]) => p);
}

function compareRelations(id: EntityId, fm: AdrRelationX[], prose: AdrRelationX[], srcf: SrcFn, diagnostics: Diagnostic[]): void {
  const key = (r: AdrRelationX) => `${r.type} ${r.to}`;
  const a = new Set(fm.map(key)), b = new Set(prose.filter(r => r.type !== 'keeps').map(key));
  const onlyProse = [...b].filter(k => !a.has(k)), onlyFm = [...a].filter(k => !b.has(k));
  if (onlyProse.length > 0 || onlyFm.length > 0) {
    diagnostics.push(diag('info', 'adr-front-matter-relations', `${id}: front matter relations differ from the prose (only front matter: ${onlyFm.join(', ') || '—'}; only prose: ${onlyProse.join(', ') || '—'})`, srcf(1)));
  }
}

// ---------------------------------------------------------------------------------------------
// All ADRs: numbering, noted relations, inbound, edges

/**
 * Join parsed ADRs: check numbering (contiguous 0001…N, as check-docs.py), mark relations whose
 * target notes them, compute inbound relations, emit `adr` edges (label = relation type) and
 * report relation targets that do not exist. A note no relation matches is info; an ADR without
 * front matter whose revision the target's 后续变更 does not mention is info (with front matter,
 * the error adr-later-change of sources/front-matter.ts covers it). `voidAdrs`: ADR numbers voided
 * in the ledger (ADR-0076 decision 7: a voided number is never given again), which the numbering
 * holds as placeholders; the CI entry reads them from the ledger branch (koine/0.3/A05/T01 D3, inventory
 * row 43), and `npm run sync` the same way at origin/main and in a working tree (DD-260). There are
 * none before koine, kalyx, kosmo, kyto and krepi all read 台账 (SHARED_PREFIX_PROJECTS in shared/ledger/kinds.ts);
 * a project's rollback voids its ADR numbers not merged (OD-D331).
 * An ADR that holds a voided number is `adr-numbering` too, naming the number (DD-272, OD-D345): a number
 * is voided only while no ADR holds it, so that ADR took it after the void (the CI entry leaves it here).
 * `leasedAdrs`: ADR numbers the ledger still leases, held as the voided ones are (DD-265, OD-D338): a
 * number leased and not merged yet, merged after a later one, or leased and not used until it is voided;
 * read and given with the voided ones, whatever the effectivity table says (DD-266).
 */
export function linkAdrs(parsed: ParsedAdr[], ctx?: { src?: (path: string, line?: number) => SourceRef; voidAdrs?: ReadonlySet<number>; leasedAdrs?: ReadonlySet<number> }): Part {
  const part = emptyPart();
  // The relation types whose target notes the relating ADR: the relation type table's 要加注记 column (T21), none without it.
  const noted: ReadonlySet<string> = metadataRules()?.notedRelations ?? new Set();
  const numbered = parsed.filter(p => p.adr.status !== 'redirect');
  const byId = new Map(numbered.map(p => [p.adr.id, p.adr]));
  const srcOf = (a: AdrX, line?: number): SourceRef | undefined => (a.src ? { ...a.src, ...(line ? { line } : {}) } : ctx?.src?.(a.path, line));

  const nums = numbered.map(p => p.adr.number).sort((a, b) => a - b);
  const dup = nums.filter((n, i) => nums.indexOf(n) !== i);
  // The ADRs' numbers and the ledger's placeholders, voided or still leased (DD-265), together run from 0001 without a gap.
  const held = [...new Set([...nums, ...(ctx?.voidAdrs ?? []), ...(ctx?.leasedAdrs ?? [])])].sort((a, b) => a - b);
  const gap = held.findIndex((n, i) => n !== i + 1);
  if (dup.length > 0 || gap !== -1) {
    const leased = [...(ctx?.leasedAdrs ?? [])].filter(n => !nums.includes(n)).sort((a, b) => a - b);
    const voided = (ctx?.voidAdrs?.size ? `; voided in the ledger: ${[...ctx.voidAdrs].sort((a, b) => a - b).map(pad4).join(', ')}` : '')
      + (leased.length > 0 ? `; leased in the ledger, not merged: ${leased.map(pad4).join(', ')}` : '');
    part.diagnostics.push(diag('error', 'adr-numbering', `ADR numbers must be unique and contiguous from 0001 (${dup.length > 0 ? `duplicates ${dup.join(', ')}` : `gap at ${pad4(gap + 1)}`}${voided})`));
  }
  // A voided number and the ADR that holds it count once above, so the ADR is reported here (DD-272).
  for (const p of numbered) {
    if (ctx?.voidAdrs?.has(p.adr.number)) {
      part.diagnostics.push(diag('error', 'adr-numbering', `${p.adr.id}: ${pad4(p.adr.number)} is voided in the ledger, and a voided ADR number is never given again (ADR-0076 decision 7)`, srcOf(p.adr)));
    }
  }

  // A target's later-change note marks the relation the relating ADR states; it adds none (koine/0.3/A01/T00
  // D4: the relations that need a note come from relations, and a missing note is the error adr-later-change
  // of the front matter checks, sources/front-matter.ts).
  for (const p of numbered) {
    for (const n of p.notedRelations) {
      const from = byId.get(n.from);
      if (!from) continue;
      const same = from.relations.find(r => r.to === n.to && r.type === n.type);
      if (same) { same.noted = true; continue; }
      part.diagnostics.push(diag('info', 'adr-later-change-unmatched', `${n.to}: 后续变更 notes ${n.type} by ${n.from}, which ${from.fromFrontMatter ? 'its front matter does not list' : 'it does not state'}`, srcOf(p.adr, n.line)));
    }
  }

  for (const a of byId.values()) {
    a.relations = dropShadowed(a.relations);
    for (const r of a.relations) {
      const target = byId.get(r.to);
      const at = srcOf(a, r.line);
      if (!target) {
        part.diagnostics.push(diag('warning', 'adr-relation-target-missing', `${a.id}: ${r.type} ${r.to}, which does not exist`, at));
        continue;
      }
      if (noted.has(r.type)) {
        const mentioned = (target.laterChanges ?? '').includes(a.id) || target.laterChangeEntries.some(e => e.adrs.includes(a.id));
        if (mentioned) r.noted = true;
        else if (!a.fromFrontMatter) part.diagnostics.push(diag('info', 'adr-later-change-missing', `${target.id}: ${a.id} ${r.type} it, but its 后续变更 does not say so`, srcOf(target)));
      }
      target.inbound.push(r);
      part.edges.push({ from: a.id, to: r.to, kind: 'adr', label: r.type, structured: r.structured, ...(at ? { src: at } : {}) } satisfies Edge);
    }
  }
  for (const a of byId.values()) a.inbound.sort((x, y) => x.from.localeCompare(y.from) || x.type.localeCompare(y.type));

  for (const p of parsed) {
    part.entities.push(p.adr, ...p.decisions);
    part.diagnostics.push(...p.diagnostics);
  }
  return part;
}

function dropShadowed(rels: AdrRelationX[]): AdrRelationX[] {
  const positive = new Set(rels.filter(r => r.type !== 'related' && r.type !== 'keeps').map(r => r.to));
  const typed = new Set(rels.filter(r => r.type !== 'related').map(r => r.to));
  return rels.filter(r => !(r.type === 'related' && typed.has(r.to)) && !(r.type === 'keeps' && positive.has(r.to)));
}

/** Parse and join decision files read at one commit (pure). */
export function parseAdrs(files: { path: string; text: string }[], ctx: ParseCtx): Part {
  return linkAdrs(files.map(f => parseAdr(f.text, f.path, ctx)), ctx);
}

// ---------------------------------------------------------------------------------------------
// Git: the PR that added each file and the PRs that amended it

export interface AdrChange { commit: string; t: string; pr?: EntityId }

export interface AdrGit { added?: AdrChange; amended: AdrChange[] }

/** Creation and amendments of decision files from casxi-build's first-parent log (oldest first, with changes). */
export function adrHistory(commits: GitCommit[]): Map<string, AdrGit> {
  const out = new Map<string, AdrGit>();
  for (const c of commits) {
    const change: AdrChange = { commit: c.sha, t: c.t, ...(c.pr ? { pr: `${BUILD}#${c.pr.number}` } : {}) };
    for (const ch of c.changes) {
      if (!ch.path.startsWith(DECISIONS_DIR) && !(ch.oldPath ?? '').startsWith(DECISIONS_DIR)) continue;
      if (ch.status === 'D') { out.delete(ch.path); continue; }
      const prev = (ch.oldPath ? out.get(ch.oldPath) : undefined) ?? out.get(ch.path);
      if (ch.status === 'R' && ch.oldPath) out.delete(ch.oldPath);
      if (!prev || ch.status === 'A') out.set(ch.path, { added: prev?.added ?? change, amended: prev?.amended ?? [] });
      else { prev.amended.push(change); out.set(ch.path, prev); }
    }
  }
  return out;
}

const changeId = (c: AdrChange): EntityId => c.pr ?? `${BUILD}@${c.commit.slice(0, 7)}`;

/** Fill `pr` and `amendedBy` of parsed ADRs from `adrHistory`. */
export function applyAdrHistory(parsed: ParsedAdr[], history: Map<string, AdrGit>): void {
  for (const p of parsed) {
    const h = history.get(p.adr.path);
    if (!h) continue;
    if (h.added?.pr) p.adr.pr = h.added.pr;
    const added = h.added ? changeId(h.added) : undefined;
    p.adr.amendedBy = [...new Set(h.amended.map(changeId))].filter(x => x !== added);
  }
}

// ---------------------------------------------------------------------------------------------
// Extraction at casxi-build's head

export interface AdrsPart extends Part {
  adrs: AdrX[];
}

export async function extractAdrs(ctx: ExtractCtx): Promise<AdrsPart> {
  const paths = (await ctx.snap.list(DECISIONS_DIR)).filter(p => /^docs\/decisions\/[^/]+\.md$/.test(p));
  const [texts, { rules }] = await Promise.all([Promise.all(paths.map(p => ctx.snap.readText(p))), readMetadataRules(ctx)]);
  const parsed: ParsedAdr[] = [];
  const diagnostics: Diagnostic[] = [];
  paths.forEach((path, i) => {
    const text = texts[i];
    if (text === undefined) {
      diagnostics.push(diag('error', 'adr-unreadable', `${path}: listed but not readable`, ctx.src(path)));
      return;
    }
    parsed.push(parseAdr(text, path, ctx, rules));
  });
  try {
    const log = await firstParentHistory(ctx, { paths: [DECISIONS_DIR.slice(0, -1)] });
    applyAdrHistory(parsed, adrHistory(log));
  } catch (e) {
    diagnostics.push(diag('warning', 'adr-git-history', `ADR history not read: ${(e as Error).message}`));
  }
  const part = linkAdrs(parsed, ctx);
  if (!historyRun() && tableSpec()) diagnostics.push(...decisionIdentities(new Map(paths.flatMap((p, i) => (texts[i] === undefined ? [] : [[p, texts[i]!] as const]))), part.diagnostics, parsed, ctx));
  part.diagnostics.unshift(...diagnostics);
  return { ...part, adrs: parsed.map(p => p.adr) };
}

/**
 * The two judgments of check-docs.py's validate_decisions that koine/0.3/A01/T02 batch 3 moved here (port map row 7):
 * `adr-alias`, the redirect stub, when it is there, is ALIAS_BODY exactly and the two ADRs it names start with their
 * titles; and the numbering (linkAdrs's `adr-numbering`, from the titles, the voided and the leased numbers as held)
 * retains ADR-0001 to ADR-0007, so that a numbering contiguous from 0001 with fewer than seven ADRs is the error too.
 * `texts`: the files of docs/decisions/ at the commit read; `found`: what linkAdrs reported. Not on a head read as
 * history (checked by the checker of its time) nor in a run without a table spec, as the other checks batch 3 moved.
 */
export function decisionIdentities(texts: ReadonlyMap<string, string>, found: readonly Diagnostic[], parsed: readonly ParsedAdr[], ctx: ParseCtx & { voidAdrs?: ReadonlySet<number>; leasedAdrs?: ReadonlySet<number> }): Diagnostic[] {
  const out: Diagnostic[] = [];
  const body = (path: string) => (texts.has(path) ? checkDocsProse(texts.get(path)!).lines.join('\n') : '');
  if (texts.has(ALIAS_PATH) && (body(ALIAS_PATH) !== ALIAS_BODY || ALIAS_NAMED.some(([path, title]) => !body(path).replace(/^\n+/, '').startsWith(title)))) {
    out.push(diag('error', 'adr-alias', 'historical decision alias must retain its exact redirects and canonical identities', ctx.src(ALIAS_PATH)));
  }
  const held = new Set([...parsed.filter(p => p.adr.status !== 'redirect').map(p => p.adr.number), ...(ctx.voidAdrs ?? []), ...(ctx.leasedAdrs ?? [])]);
  if (!found.some(d => d.code === 'adr-numbering') && held.size < ADR_RETAINED) {
    out.push(diag('error', 'adr-numbering', `ADR numbers must retain ADR-0001 through ADR-${pad4(ADR_RETAINED)} (found ${held.size})`));
  }
  return out;
}
