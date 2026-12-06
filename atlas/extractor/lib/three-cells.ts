// The grammar of the three cells of the target scopes (落点, 实例化状态, 前提) and of entry references
// (条目引用): docs/governance/metadata.md, section 三格的文法 (ADR-0078, OD-D185 questions 6–10). The
// words it lists (the landing word table, the line table, the position words, the relative positions
// of krepi's attached entries and the segment heads of krepi's entry tables) are read from the page,
// and the project keys from its project key table (the caller passes them); this module only knows
// the shapes the section writes. Used by the gate on pages migrated out of its transition constant
// (extractor/spec-gate.ts); it says whether a cell is written as the grammar says, not what the cell
// means.
//
// - A landing cell (落点) is items separated by 、, or parts separated by ；; both separators are
//   read outside brackets (（…）, (…), 「…」 and code spans), so the ；-separated entry references in
//   the bracket after a krepi part name (krepi「A」先行；krepi「B」本版) stay in their part. A part is
//   “（线 ）头：部分名（括注）”, its 头 one item, its colon the first one outside brackets; the brackets
//   after a part name are read as notes when they are instantiation ids or 前提：, and, in krepi's
//   split codes (`entryNotes`), as the attached entries, each an entry reference with a relative
//   position; any other bracket is part of the name. A krepi part may end with 〔表外〕.
// - krepi's entry table code cell (L10) is segments separated by 。, each “段头：…” with a segment
//   head of the section or a landing word; inside, parts separated by ；, each a code list (codes
//   separated by 、, each code maybe followed by its part name in brackets and by 〔表外〕) or a
//   landing item followed by such a code list in brackets.
// - The code catalogue's landing is a subset of the union of its split parts' versions
//   (`landingVersions`; krepi's 〔表外〕 parts are left out of the union).

import { parseMd } from '../../parse/md.ts';

export interface ThreeCellWords {
  /** 落点词表 first column. */
  landingWords: string[];
  /** 线表 (kyto): the backticked words after **线表**. */
  lines: string[];
  /** 位置词表: the backticked words after **位置词表**. */
  positions: string[];
  /** The relative positions of krepi's attached entries (落点格: “各带相对位置（本版、先行、余部）”). */
  relative: string[];
  /** The segment heads of krepi's entry table code cells (条目表的落点: “段头为“本版”“先行部分”“余部””). */
  segmentHeads: string[];
  /** The project keys (the spec's project key table): the projects of entry references and work ids. */
  projects: string[];
}

/** The word lists of the section 三格的文法 of the spec page, or undefined when it has none; `projects` are the spec's project keys. */
export function readThreeCellWords(specText: string, projects: readonly string[]): ThreeCellWords | undefined {
  const doc = parseMd(specText);
  const sec = doc.section('三格的文法');
  if (!sec) return undefined;
  const table = doc.tables(sec).find(t => t.headers[0]?.trim() === '落点词');
  const body = sec.body;
  const after = (label: string) => {
    const at = body.indexOf(`**${label}**`);
    if (at === -1) return [];
    const rest = body.slice(at + label.length + 4);
    const end = rest.search(/\*\*|\n\n/);
    return [...(end === -1 ? rest : rest.slice(0, end)).matchAll(/`([^`]+)`/g)].map(m => m[1]);
  };
  const relative = /相对位置（([^（）]+)）/.exec(body)?.[1].split('、').map(s => s.trim()).filter(Boolean) ?? [];
  const heads = /段头为((?:“[^”]+”)+)/.exec(body)?.[1];
  return {
    landingWords: (table?.rows ?? []).map(r => (r.plain[0] ?? '').trim()).filter(Boolean),
    lines: after('线表'), positions: after('位置词表'), relative,
    segmentHeads: heads ? [...heads.matchAll(/“([^”]+)”/g)].map(m => m[1]) : [],
    projects: [...projects],
  };
}

const OPEN = '（(「[', CLOSE = '）)」]';

/** The index of the first `sep` in `s` outside brackets (（…）, (…), 「…」, […]) and code spans, or -1. */
export function indexOutside(s: string, sep: string): number {
  let depth = 0, code = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '`') code = !code;
    else if (!code && OPEN.includes(c)) depth++;
    else if (!code && CLOSE.includes(c)) depth = Math.max(0, depth - 1);
    else if (!code && depth === 0 && s.startsWith(sep, i)) return i;
  }
  return -1;
}

/** Split on `sep` outside brackets and code spans (`indexOutside`), trimming the pieces; empty pieces are kept. */
export function splitOutside(s: string, sep: string): string[] {
  const out: string[] = [];
  let rest = s;
  for (let i = indexOutside(rest, sep); i !== -1; i = indexOutside(rest, sep)) {
    out.push(rest.slice(0, i).trim());
    rest = rest.slice(i + sep.length);
  }
  out.push(rest.trim());
  return out;
}

/** `s` without its last bracket （…） (nested brackets inside it kept) and that bracket's content; undefined when `s` does not end with one. */
function trailingBracket(s: string): { before: string; inner: string } | undefined {
  const t = s.trimEnd();
  if (!t.endsWith('）')) return undefined;
  let depth = 0;
  for (let i = t.length - 1; i >= 0; i--) {
    if (t[i] === '）') depth++;
    else if (t[i] === '（' && --depth === 0) return { before: t.slice(0, i).trimEnd(), inner: t.slice(i + 1, -1) };
  }
  return undefined;
}

const VERSION = /^\d+\.\d+$/;
/** An alternation of the words `xs` for a regular expression; one that matches nothing when there are none. */
const alt = (xs: readonly string[]) => (xs.length === 0 ? '(?!)' : xs.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'));
/** 项目（ 目标全集）（ 版本）「名称」, names written together sharing the prefix; the project one of `projects`. */
const entryRef = (projects: readonly string[]) => `(?:${alt(projects)})(?: ?目标全集)?(?: ?\\d+\\.\\d+)?(?:「[^「」]+」)+`;
const workId = (projects: readonly string[]) => new RegExp(`^(?:${alt(projects)})/\\d+\\.\\d+/[A-Z]\\d{2}(?:/T\\d{2}(?:–T\\d{2})?)?$`);

/** Whether `s` (trimmed) is an entry reference, with what may follow it (part and relative position). */
export function isEntryRef(s: string, projects: readonly string[]): boolean {
  return new RegExp(`^${entryRef(projects)}`).test(s.trim());
}

/** A reason a single landing item is not written as the grammar says, or undefined. */
function landingItem(item: string, w: ThreeCellWords, codeShape: (c: string) => boolean): string | undefined {
  const s = item.trim();
  if (s === '—') return undefined;
  if (VERSION.test(s)) return undefined;
  if (/^\d+\.\d+ ?– ?\d+\.\d+$/.test(s)) return undefined;
  if (/^\d+\.\d+ (?:之后|起)$/.test(s)) return undefined;
  if (w.landingWords.includes(s)) return undefined;
  const pos = /^(\d+\.\d+) ?(.+)$/.exec(s);
  if (pos && w.positions.includes(pos[2].trim())) return undefined;
  const merged = /^并入 (.+)$/.exec(s);
  if (merged && splitOutside(merged[1], '、').every(c => codeShape(c))) return undefined;
  return `"${s}" is no landing item (version, range, “之后”, “起”, landing word, version with a position word, 并入 codes, or —)`;
}

/** A bracket after a part name that is read as a note: one that starts as an id (`<letters>/`) or with 前提： (else it is part of the name). */
const isNote = (inner: string) => /^(?:[A-Za-z]+\/|前提：)/.test(inner.trim());

/** The bracket after a part name: instantiation ids or 前提： with a code or entry reference, 、-separated. */
function partNote(note: string, w: ThreeCellWords, codeShape: (c: string) => boolean): string | undefined {
  for (const x of splitOutside(note, '、').map(s => s.replace(/`/g, ''))) {
    if (workId(w.projects).test(x)) continue;
    const pre = /^前提：(.+)$/.exec(x);
    if (pre && (codeShape(pre[1].trim()) || isEntryRef(pre[1], w.projects))) continue;
    return `"${x}" in a part's parenthetical is neither an instantiation id nor 前提： with a code or entry reference`;
  }
  return undefined;
}

/** The attached entries after a krepi part name: entry references separated by ；, each with a relative position. */
function entryNote(note: string, w: ThreeCellWords): string | undefined {
  const re = new RegExp(`^${entryRef(w.projects)} ?(?:${alt(w.relative)})$`);
  for (const x of splitOutside(note, '；')) {
    if (!re.test(x)) return `"${x}" in a part's attached entries is not an entry reference with a relative position (${w.relative.join('、')})`;
  }
  return undefined;
}

/** One part of a landing cell, as `parseLanding` reads it. */
export interface LandingPart {
  /** The kyto line it starts with, if any. */
  line?: string;
  /** The items of its head (or of the whole cell when it has no parts). */
  items: string[];
  /** The part name (the text after the head's colon, its notes removed); undefined without a colon. */
  name?: string;
  /** Marked 〔表外〕 (krepi). */
  outside: boolean;
  /** Problems of its notes and shape. */
  problems: string[];
}

export interface LandingOptions {
  /** krepi's split codes: the bracket after a part name may be its attached entries (`entryNote`). */
  entryNotes?: boolean;
}

/** Read a landing cell into its parts (see the head of this module). */
export function parseLanding(cell: string, w: ThreeCellWords, codeShape: (c: string) => boolean, opts: LandingOptions = {}): LandingPart[] {
  const out: LandingPart[] = [];
  const text = cell.replace(/`/g, '').trim();
  for (const raw of splitOutside(text, '；')) {
    const problems: string[] = [];
    let part = raw;
    const outside = /〔表外〕$/.test(part);
    part = part.replace(/〔表外〕$/, '').trim();
    const line = w.lines.find(l => part.startsWith(`${l} `));
    if (line) part = part.slice(line.length).trim();
    const colon = indexOutside(part, '：');
    let head = colon === -1 ? part : part.slice(0, colon).trim();
    // A head without a part name may itself carry the instantiation note after the version.
    const hb = trailingBracket(head);
    if (hb && isNote(hb.inner)) {
      const p = partNote(hb.inner, w, codeShape);
      if (p) problems.push(p);
      head = hb.before;
    }
    // Items are 、-separated; the codes of a 并入 item are 、-separated too.
    const items: string[] = [];
    for (const item of splitOutside(head, '、')) {
      const last = items.at(-1);
      if (last?.startsWith('并入 ') && codeShape(item)) items[items.length - 1] = `${last}、${item}`;
      else items.push(item);
    }
    let name: string | undefined;
    if (colon !== -1) {
      name = part.slice(colon + 1).trim();
      // The notes after the part name, from the last bracket back; a bracket that is no note ends them.
      for (let b = trailingBracket(name); b; b = trailingBracket(name)) {
        if (isNote(b.inner)) {
          const p = partNote(b.inner, w, codeShape);
          if (p) problems.push(p);
        } else if (opts.entryNotes && isEntryRef(b.inner, w.projects)) {
          const p = entryNote(b.inner, w);
          if (p) problems.push(p);
        } else break;
        name = b.before;
      }
      if (name === '') problems.push(`part "${raw}" has no part name`);
    }
    out.push({ ...(line ? { line } : {}), items, ...(name !== undefined ? { name } : {}), outside, problems });
  }
  return out;
}

/**
 * The reasons a landing cell (落点) is not written as the grammar says: items separated by 、, or
 * parts separated by ；, a part being “（线 ）头：部分名（括注）” (krepi parts may end with 〔表外〕).
 */
export function landingProblems(cell: string, w: ThreeCellWords, codeShape: (c: string) => boolean, opts: LandingOptions = {}): string[] {
  if (cell.replace(/`/g, '').trim() === '') return ['the landing cell is empty'];
  const out: string[] = [];
  for (const part of parseLanding(cell, w, codeShape, opts)) {
    out.push(...part.problems);
    for (const item of part.items) {
      const p = landingItem(item, w, codeShape);
      if (p) out.push(p);
    }
  }
  return out;
}

/** The reasons a code list of krepi's entry table is not written as the grammar says: codes separated by 、, each maybe followed by （部分名） and 〔表外〕. */
function codeListProblems(s: string, codeShape: (c: string) => boolean): string[] {
  const out: string[] = [];
  for (const raw of splitOutside(s, '、')) {
    let item = raw.replace(/〔表外〕$/, '').trim();
    const b = trailingBracket(item);
    if (b) item = b.before;
    if (!codeShape(item)) out.push(`"${raw}" is not a code (maybe followed by its part name in brackets and 〔表外〕)`);
  }
  return out;
}

/**
 * The reasons a code cell of krepi's entry table (L10) is not written as the grammar says (see the
 * head of this module): “—”, or segments separated by 。, each “段头：…”.
 */
export function entryCodeProblems(cell: string, w: ThreeCellWords, codeShape: (c: string) => boolean): string[] {
  const text = cell.replace(/`/g, '').trim();
  if (text === '—') return [];
  if (text === '') return ['the code cell is empty'];
  const out: string[] = [];
  const segments = splitOutside(text, '。');
  if (segments.at(-1) === '') segments.pop();
  for (const seg of segments) {
    const colon = indexOutside(seg, '：');
    const head = colon === -1 ? '' : seg.slice(0, colon).trim();
    if (colon === -1 || !(w.segmentHeads.includes(head) || w.landingWords.includes(head))) {
      out.push(`segment "${seg}" does not start with a segment head (${[...w.segmentHeads, ...w.landingWords].join('、')}) and ：`);
      continue;
    }
    const body = seg.slice(colon + 1).trim();
    if (body === '') {
      out.push(`segment "${seg}" is empty`);
      continue;
    }
    for (const part of splitOutside(body, '；')) {
      // A landing item (a version first, or any item the grammar knows) with its codes in brackets; else a code list.
      const b = trailingBracket(part);
      const head = b ? b.before : part;
      if (/^\d+\.\d+/.test(head) || !landingItem(head, w, codeShape)) {
        const item = landingItem(head, w, codeShape);
        if (item) out.push(item);
        if (b) out.push(...codeListProblems(b.inner, codeShape));
      } else out.push(...codeListProblems(part, codeShape));
    }
  }
  return out;
}

const cmp = (a: string, b: string) => {
  const [x1, y1] = a.split('.').map(Number), [x2, y2] = b.split('.').map(Number);
  return x1 - x2 || y1 - y2;
};

/**
 * The versions a landing cell lands in (versions, ranges and “起” expanded over `universe`, a version
 * with a position word as the version, “<v> 之后” as itself); `skipOutside`: leave out the parts
 * marked 〔表外〕.
 */
export function landingVersions(cell: string, w: ThreeCellWords, codeShape: (c: string) => boolean, universe: readonly string[], skipOutside = false): Set<string> {
  const out = new Set<string>();
  for (const part of parseLanding(cell, w, codeShape)) {
    if (skipOutside && part.outside) continue;
    for (const raw of part.items) {
      const s = raw.trim();
      let m: RegExpExecArray | null;
      if (VERSION.test(s)) out.add(s);
      else if ((m = /^(\d+\.\d+) ?– ?(\d+\.\d+)$/.exec(s))) for (const v of universe) { if (cmp(v, m[1]) >= 0 && cmp(v, m[2]) <= 0) out.add(v); }
      else if ((m = /^(\d+\.\d+) 起$/.exec(s))) for (const v of universe) { if (cmp(v, m[1]) >= 0) out.add(v); }
      else if (/^\d+\.\d+ 之后$/.test(s)) out.add(s);
      else if ((m = /^(\d+\.\d+) ?(.+)$/.exec(s)) && w.positions.includes(m[2].trim())) out.add(m[1]);
    }
  }
  return out;
}

/** The index of the first closing bracket in `s` that no bracket of `s` opens (the end of the bracket `s` starts in), or `s.length`. */
function closingBracket(s: string): number {
  let depth = 0, code = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '`') code = !code;
    else if (!code && OPEN.includes(c)) depth++;
    else if (!code && CLOSE.includes(c) && --depth < 0) return i;
  }
  return s.length;
}

/** Whether index `at` of `s` is inside a name 「…」 or a code span. */
function inNameOrCode(s: string, at: number): boolean {
  let names = 0, code = false;
  for (let i = 0; i < at; i++) {
    const c = s[i];
    if (c === '`') code = !code;
    else if (!code && c === '「') names++;
    else if (!code && c === '」') names = Math.max(0, names - 1);
  }
  return code || names > 0;
}

/** The relation word before the references a prerequisite cell's `isRef` is asked about. */
export type Relation = '前提' | '见';

/**
 * The reasons a prerequisite cell (前提) is not written as the grammar says: “—” or clauses separated
 * by ；; the references after 前提： or 见 (up to the next ，。 outside brackets, the bracket the
 * relation word is in, or the clause's end), 、-separated outside brackets, are references `isRef`
 * takes for that relation word (work ids, criterion references, tags, ADRs and decisions; after 见
 * also paths, links and pinned citations) or entry references. The relation words are read outside
 * names 「…」 and code spans, and 见 only where no letter or digit comes right before it (so not in
 * 可见, 意见, nor in 参见, 另见, 详见).
 */
export function prerequisiteProblems(cell: string, isRef: (s: string, relation: Relation) => boolean, projects: readonly string[]): string[] {
  const text = cell.trim();
  if (text === '—') return [];
  if (text === '') return ['the prerequisite cell is empty (write —)'];
  const out: string[] = [];
  for (const clause of splitOutside(text, '；')) {
    for (const m of clause.matchAll(/前提：|(?<![\p{L}\p{N}])见 ?/gu)) {
      if (inNameOrCode(clause, m.index!)) continue;
      const relation: Relation = m[0].startsWith('见') ? '见' : '前提';
      let rest = clause.slice(m.index! + m[0].length);
      const end = Math.min(...['，', '。'].map(sep => indexOutside(rest, sep)).filter(i => i !== -1), closingBracket(rest), rest.length);
      rest = rest.slice(0, end);
      for (const ref of splitOutside(rest, '、').filter(Boolean)) {
        if (!isRef(ref, relation) && !isEntryRef(ref.replace(/`/g, ''), projects)) out.push(`"${ref.replace(/`/g, '')}" after ${relation === '见' ? '见' : '前提：'} is no reference`);
      }
    }
  }
  return out;
}
