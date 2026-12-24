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
//   position; any other bracket is part of the name. An id written in the name itself, outside its
//   brackets or as a 、-separated piece of one, is a problem (`idsInPartName`), an id the text of a
//   bracket only mentions is not. A krepi part may end with 〔表外〕. An
//   instantiation id is a milestone or task id, or a range written `<first id>–<last segment>`: tasks
//   of one milestone (`…/F01/T01–T03`) or milestones of one stage and letter (`…/V00–V03`); a range
//   with both ends written in full is none (`instantiationIds`; OD-D362).
// - krepi's entry table code cell (L10) is segments separated by 。, each “段头：…” with a segment
//   head of the section or a landing word; inside, parts separated by ；, each a code list (codes
//   separated by 、, each code maybe followed by brackets and by 〔表外〕) or a landing item followed
//   by such a code list in brackets. After a code come its part name in the segment, its
//   instantiation ids, or both in two brackets, the part name first (OD-D363; `parseCodeItem`, read
//   from the last bracket back): a bracket that starts as an id (`<letters>/`, as a landing note
//   does) holds the ids, each 、-separated piece then judged as a note's id is, so a malformed id is
//   a problem rather than a part name (0.3's DD-274); any other bracket is the part name, and a
//   、-separated piece of it that starts as an id is a problem too (the ids go in a bracket of their
//   own).
// - The code catalogue's landing is a subset of the union of its split parts' versions
//   (`landingVersions`; krepi's 〔表外〕 parts are left out of the union).
// - A code list cell (the value type 代码列表) is codes separated by 、 (`codeList`; koine/0.3/A04/T01): in kalyx's
//   整体落点 (L09) each code may be followed by one bracket of instantiation ids, in the landing notes' shape; krepi's
//   代码清单 (T37) and kyto's 条目表 (L11) write no bracket after a code. A code whose brackets are not so is the
//   cell's problem, and is not read while the other codes of the cell are (L09's unit of reading is the code, each an
//   entity of its own; L11's the cell); a piece that is no code (a bracket before a code or between two) makes the
//   cell no code list, read as nothing.
//
// The extractor reads the values of a cell written so (koine/0.3/A02/T00 D1; the `read…` functions at the
// end, into ScopeCells of shared/model.ts): only a cell that is written as the grammar says as a whole,
// the gate's own judgement above (no problems) deciding it; any other cell reads as nothing (OD-D319
// question 4), the old readings of sources/plans-scope.ts staying as they are (D5). The values are taken by
// the same marks written once more (the items of `readLandingItem`, the segments of `readCodeSegments`, the
// relation scan of `readPrerequisites`), checked one by one against the gate's; where a piece would read as
// none all the same, the whole cell reads as nothing, not in part. The references a prerequisite cell may
// write (`isPrerequisiteRef`) are judged here for both, with the spec's key tables.

import type { CellRef, CodeSegment, EntityId, EntryRef, LandingItem, LandingPart as LandingRead, PrerequisiteClause, ProjectId } from '../../shared/model.ts';
import { scanRefs } from '../../shared/ids.ts';
import { parseMd } from '../../parse/md.ts';

export interface ThreeCellWords {
  /** 落点词表 first column. */
  landingWords: string[];
  /** 线表 (kyto): the backticked words after **线表**. */
  lines: string[];
  /** 位置词表: the backticked words after **位置词表**. */
  positions: string[];
  /** The relative positions of krepi's attached entries (落点格: “各带相对位置（本版、先行、余部、浮动、待定）”, OD-D552). */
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

/**
 * `s` without its brackets （…）, nested ones too (from the innermost out): the codes of a code list cell outside its
 * brackets, which the gate's 个数 (extractor/spec-gate.ts) and the check of krepi's 代码清单 against the landings
 * (sources/plans-scope.ts) both count (koine/0.3/A04/T01).
 */
export const outsideBrackets = (s: string): string => {
  const t = s.replace(/（[^（）]*）/g, '');
  return t === s ? s : outsideBrackets(t);
};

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
/**
 * The work ids an instantiation id (三格的文法 实例化编号) of one of `projects` names: a milestone or task id itself, or
 * the members of a range written `<first id>–<last segment>`, of tasks of one milestone (`…/F01/T01–T03`) or of
 * milestones of one stage and letter (`…/V00–V03`), its ends in order; undefined when `s` is none, a range with both
 * ends written in full among them (OD-D362). The gate (`isWorkId`) and the reading take ids by this one shape.
 */
function instantiationIds(s: string, projects: readonly string[]): EntityId[] | undefined {
  const m = new RegExp(`^((?:${alt(projects)})/\\d+\\.\\d+/)([A-Z])(\\d{2})(?:/T(\\d{2}))?(?:–([A-Z])(\\d{2}))?$`).exec(s);
  if (!m) return undefined;
  const [, stage, letter, ms, task, endLetter, end] = m;
  if (endLetter === undefined) return [s];
  // A range of tasks ends in T<nn>, a range of milestones in the first milestone's letter.
  if (endLetter !== (task === undefined ? letter : 'T')) return undefined;
  const from = Number(task ?? ms), to = Number(end);
  if (to < from) return undefined;
  const out: EntityId[] = [];
  for (let n = from; n <= to; n++) {
    const nn = String(n).padStart(2, '0');
    out.push(task === undefined ? `${stage}${letter}${nn}` : `${stage}${letter}${ms}/T${nn}`);
  }
  return out;
}

/** Whether `s` is an instantiation id of one of `projects` (`instantiationIds`). */
const isWorkId = (s: string, projects: readonly string[]) => instantiationIds(s, projects) !== undefined;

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

/** A bracket that starts as an id (`<letters>/`): a note of instantiation ids, after a part name or after a code of krepi's entry table. */
const isIdNote = (inner: string) => /^[A-Za-z]+\//.test(inner.trim());

/** A bracket after a part name that is read as a note: one that starts as an id (isIdNote) or with 前提： (else it is part of the name). */
const isNote = (inner: string) => isIdNote(inner) || /^前提：/.test(inner.trim());

/** The bracket after a part name: instantiation ids or 前提： with a code or entry reference, 、-separated. */
function partNote(note: string, w: ThreeCellWords, codeShape: (c: string) => boolean): string | undefined {
  for (const x of splitOutside(note, '、').map(s => s.replace(/`/g, ''))) {
    if (isWorkId(x, w.projects)) continue;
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

/**
 * The milestone and task ids of `projects` that a part name (`name`, its notes removed) holds itself, where they are read
 * as text and lost, rather than in the bracket after it (DD-322): any outside its brackets and names 「…」, and in each of
 * its brackets a 、-separated piece that starts as one. An id that a bracket only mentions (“（UD-66：<id> 选定时提前）”) is
 * part of the name, as the grammar has it; a second one mentioned there is joined by 与, for after 、 it reads as one of a list.
 */
function idsInPartName(name: string, projects: readonly string[]): string[] {
  const id = `(?:${alt(projects)})/\\d+\\.\\d+/[A-Z]\\d{2}(?:/T\\d{2})?(?:–[A-Z]\\d{2})?(?![0-9A-Za-z_])`;
  const pieces: string[] = [];
  // The brackets from the innermost out, each leaving a space where it stood.
  let outside = name.replace(/「[^「」]*」/g, '「」');
  for (let before = ''; outside !== before;) {
    before = outside;
    outside = before.replace(/[（(]([^（）()]*)[）)]/g, (_, inner: string) => {
      pieces.push(...splitOutside(inner, '、'));
      return ' ';
    });
  }
  return [
    ...[...outside.matchAll(new RegExp(`(?<![0-9A-Za-z_])${id}`, 'g'))].map(m => m[0]),
    ...pieces.flatMap(x => new RegExp(`^${id}`).exec(x)?.[0] ?? []),
  ];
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
  /** The notes of the head and of the part name (instantiation ids and 前提：), 、-separated, in the order written. */
  notes: string[];
  /** krepi's split codes: the attached entries after the part name, ；-separated, in the order written. */
  entries: string[];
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
    // The notes of the head, then those of the part name (read from the last bracket back).
    const headNotes: string[] = [];
    const notes: string[][] = [];
    const entries: string[][] = [];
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
      headNotes.push(...splitOutside(hb.inner, '、'));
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
          notes.unshift(splitOutside(b.inner, '、'));
        } else if (opts.entryNotes && isEntryRef(b.inner, w.projects)) {
          const p = entryNote(b.inner, w);
          if (p) problems.push(p);
          entries.unshift(splitOutside(b.inner, '；'));
        } else break;
        name = b.before;
      }
      if (name === '') problems.push(`part "${raw}" has no part name`);
      // A part's head is one item (三格的文法, 落点): “共用 0.2、0.3：N11” is two parts or a range (DD-360).
      if (items.length > 1) problems.push(`part "${raw}" has a head of ${items.length} items (${items.join('、')}): a part's head is one item`);
      // An id read as text of the name: neither the gate nor the reading would find it (DD-322).
      for (const x of idsInPartName(name, w.projects)) {
        problems.push(`"${x}" is in the part name "${name}": instantiation ids go in the bracket after the part name, separated by 、 (部分名（编号）); a bracket that only mentions ids joins them by 与`);
      }
    }
    out.push({
      ...(line ? { line } : {}), items, ...(name !== undefined ? { name } : {}), outside, problems,
      notes: [...headNotes, ...notes.flat()], entries: entries.flat(),
    });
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

/** One code of a code list of krepi's entry table as written (`parseCodeItem`). */
interface CodeItem {
  /** The text before the brackets: the code when it is written as the grammar says. */
  code: string;
  /** The part name in the segment: the bracket after the code that does not start as an id. */
  part?: string;
  /** The instantiation ids: the last bracket when it starts as an id (`isIdNote`), as written. */
  ids?: string;
  /** Marked 〔表外〕. */
  outside: boolean;
}

/**
 * A code of a code list of krepi's entry table read from the last bracket back: 〔表外〕 at the end, then the bracket of
 * instantiation ids when the last one starts as an id, then the bracket of the part name; so `KO08（部分名）（编号）`
 * (OD-D363), `KO08（编号）` and `KO08（部分名）`. Whatever is left is `code`, which the gate judges as a code.
 */
function parseCodeItem(raw: string): CodeItem {
  const outside = /〔表外〕$/.test(raw.trim());
  let code = raw.replace(/〔表外〕$/, '').trim();
  let ids: string | undefined, part: string | undefined;
  let b = trailingBracket(code);
  if (b && isIdNote(b.inner)) {
    ids = b.inner;
    code = b.before;
    b = trailingBracket(code);
  }
  if (b) {
    part = b.inner.trim();
    code = b.before;
  }
  return { code, ...(part !== undefined ? { part } : {}), ...(ids !== undefined ? { ids } : {}), outside };
}

/** The reason the instantiation ids after a code of krepi's entry table (a bracket that starts as an id) are not written as the grammar says, or undefined. */
function codeNote(inner: string, projects: readonly string[]): string | undefined {
  for (const x of splitOutside(inner, '、')) {
    if (!isWorkId(x, projects)) return `"${x}" in a code's parenthetical is no instantiation id (a bracket after a code that starts as an id holds instantiation ids only, separated by 、)`;
  }
  return undefined;
}

/** The 、-separated pieces of a code's part name that start as an id (`isIdNote`): ids written in the part name rather than in a bracket of their own (OD-D363). */
const idPiecesOfPart = (part: string) => splitOutside(part, '、').filter(isIdNote);

/**
 * The reasons a code list of krepi's entry table is not written as the grammar says: codes separated by 、, each maybe
 * followed by its part name, its instantiation ids or both in brackets (`parseCodeItem`; the ids judged by `codeNote`,
 * the part name by `idPiecesOfPart`), and by 〔表外〕.
 */
function codeListProblems(s: string, w: ThreeCellWords, codeShape: (c: string) => boolean): string[] {
  const out: string[] = [];
  for (const raw of splitOutside(s, '、')) {
    const c = parseCodeItem(raw);
    if (!codeShape(c.code)) {
      out.push(`"${raw}" is not a code (maybe followed by its part name in brackets and 〔表外〕)`);
      continue;
    }
    const p = c.ids !== undefined ? codeNote(c.ids, w.projects) : undefined;
    if (p) out.push(p);
    for (const x of c.part !== undefined ? idPiecesOfPart(c.part) : []) {
      out.push(`"${x}" in a code's part name starts as an instantiation id (a code's ids go in a bracket of their own after its part name: 代码（部分名）（编号）)`);
    }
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
        if (b) out.push(...codeListProblems(b.inner, w, codeShape));
      } else out.push(...codeListProblems(part, w, codeShape));
    }
  }
  return out;
}

/** One code of a code list cell (`codeList`): the code and the bracket after it, or why its brackets are not taken. */
export interface CodeListItem {
  code: string;
  /** The bracket after the code as written (L09: instantiation ids), when it is taken. */
  note?: string;
  /** Why the brackets after the code are not taken, when they are not: the gate reports it, and the code is not read. */
  problem?: string;
}

/**
 * A code list cell (the value type 代码列表; koine/0.3/A04/T01) by code: codes separated by 、 outside brackets, each maybe
 * followed by brackets (`trailingBracket`, from the last one back; a space before them is taken, as `trailingBracket`
 * takes it after a landing cell's head). With `notes` (kalyx's 整体落点, L09: 各代码之后可带实例化编号的括注) a code may
 * have one bracket, of instantiation ids separated by 、, each one by `instantiationIds` (the shape of the landing cell's
 * notes, OD-D362: by shape, of any project of `projects`, not by definition); without it (krepi's 代码清单 T37, kyto's
 * 条目表 L11, where the spec writes no bracket) a code has none. A code whose brackets are not so has a `problem`, the
 * other codes of the cell are taken. Undefined when a piece is no code followed by brackets (a bracket before a code or
 * between two, an ASCII or half bracket, no code at all): the cell is then no code list as a whole.
 */
export function codeList(cell: string, codeShape: (c: string) => boolean, projects: readonly string[], notes: boolean): CodeListItem[] | undefined {
  const out: CodeListItem[] = [];
  for (const piece of splitOutside(cell.replace(/`/g, '').trim(), '、')) {
    let code = piece;
    const brackets: string[] = [];
    for (let b = trailingBracket(code); b; b = trailingBracket(code)) {
      brackets.unshift(b.inner);
      code = b.before;
    }
    if (!codeShape(code)) return undefined;
    if (brackets.length === 0) out.push({ code });
    else if (!notes) out.push({ code, problem: `${code} is followed by a bracket (the codes of this column take none)` });
    else if (brackets.length > 1) out.push({ code, problem: `${code} is followed by ${brackets.length} brackets (one, of instantiation ids, at most)` });
    else if (brackets[0].trim() === '') out.push({ code, problem: `the bracket after ${code} is empty` });
    else {
      const bad = splitOutside(brackets[0], '、').find(x => !isWorkId(x, projects));
      out.push(bad === undefined ? { code, note: brackets[0] }
        : { code, problem: `"${bad}" in the bracket after ${code} is no instantiation id (the bracket after a code holds instantiation ids only, separated by 、)` });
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

/** The pending decisions of krepi's 前提与待决定 (三格的文法, 前提). */
const PENDING = /时问：|之内问：|要不要提问由.+决定/;

/**
 * The reasons a prerequisite cell (前提) is not written as the grammar says: “—” or clauses separated
 * by ；; the references after 前提： or 见 (up to the next ，。 outside brackets, the bracket the
 * relation word is in, or the clause's end), 、-separated outside brackets, are references `isRef`
 * takes for that relation word (work ids, criterion references, tags, ADRs and decisions; after 见
 * also paths, links and pinned citations) or entry references. The relation words are read outside
 * names 「…」 and code spans, and 见 only where no letter or digit comes right before it (so not in
 * 可见, 意见, nor in 参见, 另见, 详见). With `pending` (krepi's 前提与待决定), a pending clause
 * (“…时问：”, “…之内问：”, “要不要提问由…决定”) writes no relation word: the reading takes its
 * references as mentions, so one it writes is a problem rather than a prerequisite lost (DD-366).
 */
export function prerequisiteProblems(cell: string, isRef: (s: string, relation: Relation) => boolean, projects: readonly string[], opts: { pending?: boolean } = {}): string[] {
  const text = cell.trim();
  if (text === '—') return [];
  if (text === '') return ['the prerequisite cell is empty (write —)'];
  const out: string[] = [];
  for (const clause of splitOutside(text, '；')) {
    const pending = opts.pending === true && PENDING.test(clause);
    for (const m of clause.matchAll(/前提：|(?<![\p{L}\p{N}])见 ?/gu)) {
      if (inNameOrCode(clause, m.index!)) continue;
      const relation: Relation = m[0].startsWith('见') ? '见' : '前提';
      if (pending) {
        out.push(`the pending clause "${clause.replace(/`/g, '')}" writes ${relation === '见' ? '见' : '前提：'}: a pending clause names no relation (write the prerequisite in a clause of its own, separated by ；)`);
        continue;
      }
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

// ---- references (the spec's key tables; the gate and the reading share them) ----

/** The spec's key tables a reference is judged by (TableSpec has them). */
export interface RefKeys {
  projectKeys: readonly { key: string; codeShapes: readonly string[]; decisionLetter?: string }[];
  repoKeys: readonly { key: string }[];
}

const unticked = (s: string) => s.replace(/`/g, '').trim();

/** A task id of one of the projects. */
export const taskShapeOf = (k: RefKeys) => new RegExp(`^(?:${k.projectKeys.map(p => p.key).join('|')})/\\d+\\.\\d+/[A-Z]\\d{2}/T\\d{2}$`);
/** A milestone id of one of the projects. */
export const milestoneShapeOf = (k: RefKeys) => new RegExp(`^(?:${k.projectKeys.map(p => p.key).join('|')})/\\d+\\.\\d+/[A-Z]\\d{2}$`);

/** The project whose code shapes `s` is (`project`'s only when given), or undefined. */
export function codeProject(s: string, project: string | undefined, k: RefKeys): string | undefined {
  const text = unticked(s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1'));
  return k.projectKeys.filter(p => !project || p.key === project).find(p => p.codeShapes.some(sh => new RegExp(`^(?:${sh})$`).test(text)))?.key;
}

/** Whether `s` is a reference of 引用的写法: a work id, criterion reference or tag. */
export function isWorkRef(s: string, k: RefKeys): boolean {
  const x = unticked(s);
  if (taskShapeOf(k).test(x) || milestoneShapeOf(k).test(x)) return true;
  const crit = /^(.+)#D\d+$/.exec(x);
  if (crit && taskShapeOf(k).test(crit[1])) return true;
  return new RegExp(`^(?:${k.repoKeys.map(r => r.key).join('|')})@v\\d+\\.\\d+\\.0(?:-dev\\.\\d+)?$`).test(x);
}

/**
 * Whether `s` (as written, a code span allowed) is a reference a prerequisite cell may write after
 * its relation word (三格的文法, 前提: 判据级前提与所等的 ADR、授权写“前提：”，只为说明出处的写“见”):
 * a reference of 引用的写法 (isWorkRef), a code, an ADR (`ADR-0080`, maybe followed by 决策 n) or a
 * decision number; after 见 also a repository path (a file name with a letter extension, maybe with
 * #anchor or :line), a Markdown link and a pinned citation `<repository key>@<commit>:<path>[:<line>]`.
 */
export function isPrerequisiteRef(s: string, relation: Relation, k: RefKeys): boolean {
  const x = unticked(s);
  if (isWorkRef(x, k) || codeProject(x, undefined, k)) return true;
  if (/^ADR-\d{4}(?: ?决策 ?\d+(?:–\d+)?)?$/.test(x)) return true;
  const letters = k.projectKeys.flatMap(p => (p.decisionLetter ? [p.decisionLetter] : [])).join('');
  if (new RegExp(`^OD-[${letters}]?\\d{2,4}$`).test(x)) return true;
  if (relation !== '见') return false;
  if (/^\[[^\]]+\]\([^()\s]+\)$/.test(s.trim())) return true;
  const line = '(?::\\d+(?:[–-]\\d+)?)?';
  if (new RegExp(`^(?:${k.repoKeys.map(r => r.key).join('|')})@[0-9a-f]{7,40}:[^\\s:]+${line}$`).test(x)) return true;
  return new RegExp(`^(?!/)(?!.*(?:^|/)\\.\\.(?:/|$))[\\w./-]+\\.[A-Za-z][A-Za-z0-9]*(?:#\\S+)?${line}$`).test(x);
}

// ---- reading (koine/0.3/A02/T00 D1) ----

/** What reading one project's cells takes. */
export interface CellReading {
  words: ThreeCellWords;
  keys: RefKeys;
  project: ProjectId;
  /** The project's version ids in the version table's order (`<p>@<x.y>`, `<p>@<x.y>+` for “x.y 之后”). */
  versions: readonly EntityId[];
}

const codeOf = (r: CellReading) => (c: string) => codeProject(c, r.project, r.keys) !== undefined;
/** The project of a bare code in a cell: the page's own where its shapes take it (code shapes overlap, kyto's and kalyx's S01), else the first whose do. */
const ownCode = (c: string, r: CellReading) => codeProject(c, r.project, r.keys) ?? codeProject(c, undefined, r.keys);
const scopeId = (project: string, key: string): EntityId => `scope:${project}:${key}`;
const uniqIds = (xs: readonly EntityId[]) => [...new Set(xs)];

/** An entry reference (isEntryRef) read: its project, 目标全集, version, names and what follows; undefined when `s` is none. */
export function readEntryRef(s: string, projects: readonly string[], relative: readonly string[] = []): EntryRef | undefined {
  const m = new RegExp(`^(${alt(projects)})( ?目标全集)?(?: ?(\\d+\\.\\d+))?((?:「[^「」]+」)+)([\\s\\S]*)$`).exec(unticked(s));
  if (!m) return undefined;
  const project = m[1] as ProjectId;
  const names = [...m[4].matchAll(/「([^「」]+)」/g)].map(x => x[1].trim());
  let rest = m[5].trim();
  const part = /^的(.+?)部分/.exec(rest);
  if (part) rest = rest.slice(part[0].length).trim();
  const position = relative.find(x => rest === x);
  return {
    project, ...(m[2] ? { scope: true as const } : {}), ...(m[3] ? { version: m[3] } : {}), names, ids: names.map(n => scopeId(project, n)),
    ...(part ? { part: part[1].trim() } : {}), ...(position ? { position } : {}),
  };
}

/** The entry references written in `text` (as readEntryRef reads them; not in names or code spans), with their offsets, in order. */
export function entryRefsAt(text: string, projects: readonly string[]): { ref: EntryRef; start: number; end: number }[] {
  const out: { ref: EntryRef; start: number; end: number }[] = [];
  for (const m of text.matchAll(new RegExp(`(?<![0-9A-Za-z_/])${entryRef(projects)}`, 'g'))) {
    if (inNameOrCode(text, m.index!)) continue;
    const ref = readEntryRef(m[0], projects);
    if (ref) out.push({ ref, start: m.index!, end: m.index! + m[0].length });
  }
  return out;
}

/** The entry references written in `text` (entryRefsAt), in order. */
export function entryRefsIn(text: string, r: CellReading): EntryRef[] {
  return entryRefsAt(text, r.words.projects).map(x => x.ref);
}

/** A single landing item read (see LandingItem); undefined when it is none the grammar knows. */
export function readLandingItem(item: string, r: CellReading): LandingItem | undefined {
  const s = item.trim();
  const id = (v: string): EntityId => `${r.project}@${v}`;
  const at = (v: EntityId) => r.versions.indexOf(v);
  const rows = (from: number, to: number) => (from < 0 || to < from ? [] : r.versions.slice(from, to + 1).filter(v => !v.endsWith('+')));
  let m: RegExpExecArray | null;
  if (s === '—') return { kind: 'none', text: s, versions: [] };
  if (VERSION.test(s)) return { kind: 'version', text: s, versions: at(id(s)) >= 0 ? [id(s)] : [] };
  if ((m = /^(\d+\.\d+) ?– ?(\d+\.\d+)$/.exec(s))) return { kind: 'range', text: s, versions: rows(at(id(m[1])), at(id(m[2]))) };
  if ((m = /^(\d+\.\d+) 之后$/.exec(s))) return { kind: 'after', text: s, versions: at(`${id(m[1])}+`) >= 0 ? [`${id(m[1])}+`] : [] };
  if ((m = /^(\d+\.\d+) 起$/.exec(s))) return { kind: 'from', text: s, versions: rows(at(id(m[1])), r.versions.length - 1) };
  if (r.words.landingWords.includes(s)) return { kind: 'word', text: s, word: s, versions: [] };
  if ((m = /^(\d+\.\d+) ?(.+)$/.exec(s)) && r.words.positions.includes(m[2].trim())) {
    return { kind: 'position', text: s, word: m[2].trim(), versions: at(id(m[1])) >= 0 ? [id(m[1])] : [] };
  }
  if ((m = /^并入 (.+)$/.exec(s))) {
    const codes = splitOutside(m[1], '、');
    if (codes.every(codeOf(r))) return { kind: 'merged', text: s, versions: [], merged: codes.map(c => scopeId(r.project, c)) };
  }
  return undefined;
}

/**
 * A part of `parseLanding` read: its items, notes (ids, ranges expanded by `instantiationIds`, 前提：) and attached
 * entries; undefined when an item, an id note or an attached entry reads as none (the gate's judgement and this reading
 * write the shapes each, see `readLanding`: the whole cell is not read then, rather than read in part).
 */
function readPart(part: LandingPart, r: CellReading): LandingRead | undefined {
  const items: LandingItem[] = [];
  for (const x of part.items) {
    const item = readLandingItem(x, r);
    if (!item) return undefined;
    items.push(item);
  }
  const ids: EntityId[] = [], prerequisites: CellRef[] = [];
  for (const note of part.notes) {
    const pre = /^前提：(.+)$/.exec(note);
    if (!pre) {
      const xs = instantiationIds(note, r.words.projects);
      if (!xs) return undefined;
      ids.push(...xs);
      continue;
    }
    const x = pre[1].trim();
    const code = ownCode(x, r);
    const entry = code ? undefined : readEntryRef(x, r.words.projects);
    prerequisites.push({ text: x, ids: code ? [scopeId(code, x)] : (entry?.ids ?? []) });
  }
  const entries: EntryRef[] = [];
  for (const e of part.entries) {
    const entry = readEntryRef(e, r.words.projects, r.words.relative);
    if (!entry) return undefined;
    entries.push(entry);
  }
  return {
    ...(part.line ? { line: part.line } : {}), items, ...(part.name !== undefined ? { name: part.name } : {}),
    versions: uniqIds(items.flatMap(i => i.versions)),
    ...(ids.length > 0 ? { instantiatedAs: uniqIds(ids) } : {}), ...(prerequisites.length > 0 ? { prerequisites } : {}),
    ...(entries.length > 0 ? { entries } : {}), ...(part.outside ? { outside: true as const } : {}),
  };
}

/**
 * A landing cell (落点, 各部分的落点) read by parts (`entryNotes`: krepi's split codes); undefined when it is
 * not written as the grammar says (landingProblems), or when any piece of it reads as none: whether to read is
 * the gate's judgement, the values are read here by the same shapes written once more (each checked against
 * the gate's), so a piece the two came to judge apart leaves the whole cell unread.
 */
export function readLanding(cell: string, r: CellReading, opts: LandingOptions = {}): LandingRead[] | undefined {
  if (landingProblems(cell, r.words, codeOf(r), opts).length > 0) return undefined;
  const out: LandingRead[] = [];
  for (const p of parseLanding(cell, r.words, codeOf(r), opts)) {
    const part = readPart(p, r);
    if (!part) return undefined;
    out.push(part);
  }
  return out;
}

/** The versions of landing parts: the union of theirs, in the version table's order. */
export function partVersions(parts: readonly LandingRead[], r: CellReading): EntityId[] {
  const all = new Set(parts.flatMap(p => p.versions));
  return r.versions.filter(v => all.has(v));
}

/**
 * kyto's entry table 落点 cell (L11) by line: each segment starts at a part that starts with a line name and
 * runs up to the next; undefined when the cell is not written as the grammar says or its first part names no line.
 */
export function readLines(cell: string, r: CellReading): { line: string; parts: LandingRead[] }[] | undefined {
  const parts = readLanding(cell, r);
  if (!parts || parts[0]?.line === undefined) return undefined;
  const out: { line: string; parts: LandingRead[] }[] = [];
  for (const p of parts) {
    if (p.line !== undefined) out.push({ line: p.line, parts: [] });
    out.at(-1)!.parts.push(p);
  }
  return out;
}

/**
 * The instantiation ids of a bracket after a code of krepi's entry table that starts as an id (三格的文法 实例化编号;
 * the gate's `isIdNote` and `codeNote`), ranges expanded (`instantiationIds`); undefined when a piece of it is no id,
 * which the gate reports: the cell is then not read (as `readLanding`), rather than the bracket read as a part name
 * (0.3's DD-274).
 */
function codeNoteIds(inner: string, r: CellReading): EntityId[] | undefined {
  const ids: EntityId[] = [];
  for (const x of splitOutside(inner, '、')) {
    const xs = instantiationIds(x, r.words.projects);
    if (!xs) return undefined;
    ids.push(...xs);
  }
  return uniqIds(ids);
}

/**
 * A code list of krepi's entry table read (`parseCodeItem`): codes, each maybe with its part name, its instantiation ids
 * or both (OD-D363) and 〔表外〕; undefined when such ids read as none (codeNoteIds) or the part name holds a piece that
 * starts as an id (`idPiecesOfPart`), both of which the gate reports.
 */
function readCodeList(s: string, r: CellReading): CodeSegment['parts'][number]['codes'] | undefined {
  const out: CodeSegment['parts'][number]['codes'] = [];
  for (const raw of splitOutside(s, '、')) {
    const c = parseCodeItem(raw);
    const ids = c.ids !== undefined ? codeNoteIds(c.ids, r) : undefined;
    if (c.ids !== undefined && !ids) return undefined;
    if (c.part !== undefined && idPiecesOfPart(c.part).length > 0) return undefined;
    out.push({
      code: scopeId(r.project, c.code), ...(c.part !== undefined ? { part: c.part } : {}), ...(ids ? { instantiatedAs: ids } : {}),
      ...(c.outside ? { outside: true as const } : {}),
    });
  }
  return out;
}

/**
 * krepi's entry table 代码 cell (L10) by segment (see the head of this module); `home` is the page's version
 * (本版). [] for “—”; undefined when the cell is not written as the grammar says (entryCodeProblems), or when a
 * landing item or a code's instantiation ids or part name of it read as none (as `readLanding`).
 */
export function readCodeSegments(cell: string, r: CellReading, home?: EntityId): CodeSegment[] | undefined {
  const text = cell.replace(/`/g, '').trim();
  if (entryCodeProblems(text, r.words, codeOf(r)).length > 0) return undefined;
  if (text === '—') return [];
  const out: CodeSegment[] = [];
  for (const seg of splitOutside(text, '。').filter(s => s !== '')) {
    const colon = indexOutside(seg, '：');
    const head = seg.slice(0, colon).trim();
    const parts: CodeSegment['parts'] = [];
    for (const part of splitOutside(seg.slice(colon + 1).trim(), '；')) {
      const b = trailingBracket(part);
      const lead = b ? b.before : part;
      if (/^\d+\.\d+/.test(lead) || !landingItem(lead, r.words, codeOf(r))) {
        const item = readLandingItem(lead, r);
        const codes = b ? readCodeList(b.inner, r) : [];
        if (!item || !codes) return undefined;
        parts.push({ item, versions: item.versions, codes });
      } else {
        const codes = readCodeList(part, r);
        if (!codes) return undefined;
        parts.push({ versions: head === '本版' && home ? [home] : [], codes });
      }
    }
    out.push({ head, parts });
  }
  return out;
}

/** The instantiation state of a 状态 cell (the value type 实例化状态's `values`), or undefined. */
export function readState(cell: string, values: readonly string[]): string | undefined {
  const v = unticked(cell);
  return values.includes(v) ? v : undefined;
}

/** The former names of an entry cell's “（原名「X」）”, or []. */
export function readAliases(cell: string): string[] {
  const m = /（原名((?:「[^「」]+」)+)）\s*$/.exec(unticked(cell));
  return m ? [...m[1].matchAll(/「([^「」]+)」/g)].map(x => x[1].trim()) : [];
}

/** The entities a reference after a relation word names: a work id or criterion reference, a tag, a code, an ADR (decision), a decision number or an entry reference. */
function refIds(ref: string, r: CellReading): EntityId[] {
  const x = unticked(ref);
  if (isWorkRef(x, r.keys)) return [x];
  const code = ownCode(x, r);
  if (code) return [scopeId(code, x)];
  const adr = /^(ADR-\d{4})(?: ?决策 ?(\d+)(?:–(\d+))?)?$/.exec(x);
  if (adr) {
    if (!adr[2]) return [adr[1]];
    const out: EntityId[] = [];
    for (let n = Number(adr[2]); n <= Number(adr[3] ?? adr[2]); n++) out.push(`${adr[1]}#${n}`);
    return out;
  }
  if (/^OD-[A-Z]?\d{2,4}$/.test(x)) return [x];
  return readEntryRef(x, r.words.projects)?.ids ?? [];
}

/**
 * A prerequisite cell (前提, krepi's 前提与待决定 with `pending`) read by clause; [] for “—”, undefined when the
 * cell is not written as the grammar says (prerequisiteProblems). In each clause the references after 前提：
 * and 见 (as the gate reads them) are the relations; every other entry reference and work id is a mention,
 * or a reverse prerequisite where 以本条目为前提 follows it in the clause. A pending clause (krepi) names no
 * relation: its references are mentions.
 */
export function readPrerequisites(cell: string, r: CellReading, opts: { pending?: boolean } = {}): PrerequisiteClause[] | undefined {
  const text = cell.replace(/<br\s*\/?>/gi, ' ').trim();
  const isRef = (s: string, relation: Relation) => isPrerequisiteRef(s, relation, r.keys);
  if (prerequisiteProblems(text, isRef, r.words.projects, opts).length > 0) return undefined;
  if (text === '—') return [];
  return splitOutside(text, '；').map(clause => {
    const lab = /^([^「」：，。（）`]{1,12})：/.exec(clause);
    const label = lab && lab[1].trim() !== '前提' ? lab[1].trim() : undefined;
    const pending = opts.pending === true && PENDING.test(clause);
    const refs: PrerequisiteClause['refs'] = [];
    const taken: [number, number][] = [];
    if (!pending) {
      for (const m of clause.matchAll(/前提：|(?<![\p{L}\p{N}])见 ?/gu)) {
        if (inNameOrCode(clause, m.index!)) continue;
        const relation: Relation = m[0].startsWith('见') ? '见' : '前提';
        const start = m.index! + m[0].length;
        const rest = clause.slice(start);
        const end = Math.min(...['，', '。'].map(sep => indexOutside(rest, sep)).filter(i => i !== -1), closingBracket(rest), rest.length);
        taken.push([m.index!, start + end]);
        for (const ref of splitOutside(rest.slice(0, end), '、').filter(Boolean)) refs.push({ relation, text: unticked(ref), ids: refIds(ref, r) });
      }
    }
    // Mentions: entry references and work ids outside the relations' spans.
    const free = (at: number) => !taken.some(([a, b]) => at >= a && at < b);
    const mentions: { at: number; end: number; text: string; ids: EntityId[] }[] = [];
    for (const x of entryRefsAt(clause, r.words.projects)) {
      if (free(x.start)) mentions.push({ at: x.start, end: x.end, text: clause.slice(x.start, x.end), ids: x.ref.ids });
    }
    for (const w of scanRefs(clause)) {
      if (w.kind !== 'work' || !free(w.start)) continue;
      mentions.push({ at: w.start, end: w.end, text: w.id, ids: [w.id] });
    }
    for (const x of mentions.sort((a, b) => a.at - b.at)) {
      const reverse = /^[^，。；]*?以本条目为前提/.test(clause.slice(x.end).replace(/`/g, ''));
      refs.push({ relation: reverse ? '反向' : '提及', text: x.text, ids: x.ids });
    }
    return { ...(label ? { label } : {}), text: clause, refs, ...(pending ? { pending: true as const } : {}) };
  });
}
