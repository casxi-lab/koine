// The old reading of a status page (old-reading/index.ts says when it may run): the state, the tasks and the refusals the
// 建议归属 cell words, the sources its intro and its rows word, the owner decisions of the 待负责人决定 section with those its
// intro prose decides, the 下一步 list and the findings a status note names. Moved from sources/status.ts by
// koine/0.3/A02/T01 with the function bodies unchanged; no rule is added here. What only reads the columns of a page
// (sources/status.ts) stays there.

import { parseWorkId, scanRefs } from '../../shared/ids.ts';
import type { Budget, EntityId, FindingState, ProjectId, SourceRef } from '../../shared/model.ts';
import { parseMd, type MdDoc, type MdLink, type MdSection, type MdTable } from '../../parse/md.ts';
import { originalPath } from '../lib/archive.ts';
import { diag, sourceRef } from '../lib/context.ts';
import { headerText } from '../lib/spec.ts';
import { vocab } from '../lib/vocab.ts';
import {
  cellOf, closingParen, DAY, linkTargets, mergeProseDecision, odTitle, pageMeta, plainOfCol, reportDrift, resolveLink, rowWidth, targetId, truncate, typed,
  uniq, workIds, workMentions, type FindingEvent, type NextItem, type OwnerDecisionX, type PageCtx,
} from '../sources/status.ts';

const OD_ID = /^OD-[A-Z]?\d{2,3}$/;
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

// ---- the assignees and refusals of 建议归属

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

// ---- prose helpers: paragraphs of a section, clauses, links inside them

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

/** Text with link destinations removed (`[t](u)` → `[t]`), for keyword tests. */
const withoutUrls = (s: string) => s.replace(/\]\([^)]*\)/g, ']');

// ---- the notes of the status rows

/** Finding events in a status note. */
export function findingEventsOf(note: string): FindingEvent[] {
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

// ---- 下一步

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

export function parseNext(ctx: PageCtx): NextItem[] {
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

export function parseOwnerDecisions(ctx: PageCtx): OwnerDecisionX[] {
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
        ...scanRefs(conclusion).filter(r => r.kind === 'adr').map(r => r.id),
        ...linkTargets(ctx, row.links.filter(l => recordCol === -1 || l.cell === recordCol)),
        ...(recordCol !== -1 ? scanRefs(row.cells[recordCol]).filter(r => r.kind === 'adr').map(r => r.id) : []),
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
  for (const r of scanRefs(clause)) if (r.kind === 'adr' && !inTitle(r.start)) adrs.push({ id: r.id, at: r.start });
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

/** The number a transferred finding was registered as elsewhere, by its 建议归属 as plain text ("已在 [...] 登记为 KD-72"). */
export function transferredToOf(ownerPlain: string): EntityId | undefined {
  return /登记为\s*([A-Z]{2}-\d{2,3})/.exec(ownerPlain)?.[1];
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
export function introSources(ctx: PageCtx, section: MdSection): Map<string, SourceHint> {
  const out = new Map<string, SourceHint>();
  for (const p of paragraphs(ctx.doc, section)) {
    for (const [a, b] of clauseSpans(p.raw)) {
      const clause = p.raw.slice(a, b);
      if (!/发现/.test(withoutUrls(clause))) continue;
      const occ = findingRefs(withoutUrls(clause));
      if (occ.length === 0) continue;
      const task = scanRefs(withoutUrls(clause)).find(r => r.kind === 'work' && parseWorkId(r.id)?.isTask)?.id;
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

/** Source task, batch and PR from the 发现 prose ("`kalyx/0.2/F03/T00` 开工时的发现", "PR #314 评审"). */
export function proseSource(text: string): { task?: string; batch?: number; pr?: string } {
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
