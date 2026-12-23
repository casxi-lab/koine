// What an ADR without front matter says in prose (old-reading/index.ts says when it may be read): its relations to other
// ADRs, the criteria it delivers, the owner decisions it concludes and its projects. Relations are derived from the 关系
// bullet (and the legacy keys 替代范围, 细化范围, 关联) and from the title and decision-title parentheticals: a verb table,
// bracket constructions (与 … 一致, 在 … 之内, 把 … 推广), post-ref phrases (… 的读法, … 适用, … 不变), a negation and
// boilerplate filter (不修订, 正文不改, 先例, 无关), and quoted text ignored. One relation per (type, target ADR); parts
// (决策 3 的 P2, ① 的 R-T5、R-T6, 复核条件第 1 条 …) are merged. Moved from sources/adrs.ts by koine/0.3/A02/T01 with the
// function bodies unchanged; no rule is added here.

import { scanRefs } from '../../shared/ids.ts';
import type { AdrRelationType, EntityId, Md, ProjectId } from '../../shared/model.ts';
import type { HeaderBullet, MdDoc } from '../../parse/md.ts';
import { vocab } from '../lib/vocab.ts';
import {
  adrOfPath, type AdrRelationX, type AdrX, decisionSection, type DecisionX, lineAt, type RelationSource, resolveAdrLink,
} from '../sources/adrs.ts';

// ---------------------------------------------------------------------------------------------
// The whole reading

export type AdrProse = Pick<AdrX, 'relations' | 'delivers' | 'concludes' | 'projects' | 'projectsFrom'>;

/** The prose of one ADR: `titleLine` the line of its H1, `bullets` its header, `decisions` its parsed decisions. */
export interface AdrText { id: EntityId; number: number; title: string; titleLine: number; md: MdDoc; bullets: readonly HeaderBullet[]; decisions: readonly DecisionX[] }

/** The relations, delivered criteria, concluded owner decisions and projects of an ADR without front matter. */
export function readAdrText({ id, number, title, titleLine, md, bullets, decisions }: AdrText): AdrProse {
  const byLabel = (l: string) => bullets.filter(b => b.label === l);
  const raws: RawRelation[] = [];
  for (const b of bullets) {
    if (b.label === '关系' || b.label === '关联' || b.label === '替代范围' || b.label === '细化范围') {
      raws.push(...proseRelations(b.value, { self: id, label: b.label, source: b.label === '关系' ? 'relations' : 'header', line: b.line }));
    }
  }
  raws.push(...proseRelations(title, { self: id, strict: true, source: 'title', line: titleLine }));
  // The parenthetical of a numbered decision's title ("（修订 ADR-0017 决策 11）", "（OD-K14 的结论）").
  const noted: string[] = [];
  for (const d of decisions) {
    if (d.number === undefined || !d.note) continue;
    raws.push(...proseRelations(d.note, { self: id, strict: true, source: 'decision-title', line: d.src!.line!, decision: d.key }));
    for (const m of d.note.matchAll(/((?:OD-[A-Z]?\d{2,3}[、，\s]*)+)的结论/g)) noted.push(...(m[1].match(OD_RE) ?? []));
  }
  const relText = byLabel('关系').map(b => b.value).join('\n');
  const statusB = byLabel('状态')[0];
  const delivers = parseDelivers(relText);
  const concludes = [...new Set([
    ...parseConcludes(relText), ...(statusB ? parseConcludes(statusB.value) : []), ...parseConcludes(title), ...noted,
    ...decisions.flatMap(d => parseConcludes(d.text)),
  ])].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const out = { relations: mergeRelations(id, raws, false), delivers, concludes };
  if (CURATED_PROJECTS[number]) return { ...out, projects: [...CURATED_PROJECTS[number]], projectsFrom: 'curated' };
  const projects = titleProjects(title);
  const extra = bodyProjects(md, delivers).filter(p => !projects.includes(p));
  return { ...out, projects: [...projects, ...extra], projectsFrom: extra.length > 0 ? 'title+body' : 'title' };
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
// Delivers, concludes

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
