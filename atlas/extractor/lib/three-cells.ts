// The grammar of the three cells of the target scopes (落点, 实例化状态, 前提) and of entry references
// (条目引用): docs/governance/metadata.md, section 三格的文法 (ADR-0078, OD-D185 questions 6–10). The
// words it lists (the landing word table, the line table and the position words) are read from the
// page; this module only knows the shapes the section writes. Used by the gate on pages migrated out
// of its transition constant (extractor/spec-gate.ts); it says whether a cell is written as the
// grammar says, not what the cell means.

import { parseMd } from '../../parse/md.ts';

export interface ThreeCellWords {
  /** 落点词表 first column. */
  landingWords: string[];
  /** 线表 (kyto): the backticked words after **线表**. */
  lines: string[];
  /** 位置词表: the backticked words after **位置词表**. */
  positions: string[];
}

/** The word lists of the section 三格的文法 of the spec page, or undefined when it has none. */
export function readThreeCellWords(specText: string): ThreeCellWords | undefined {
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
  return { landingWords: (table?.rows ?? []).map(r => (r.plain[0] ?? '').trim()).filter(Boolean), lines: after('线表'), positions: after('位置词表') };
}

const VERSION = /^\d+\.\d+$/;
const PROJECTS = '(?:krepi|kalyx|kosmo|kyto|koine)';
/** 项目（ 目标全集）（ 版本）「名称」, names written together sharing the prefix. */
export const ENTRY_REF = new RegExp(`^${PROJECTS}(?: ?目标全集)?(?: ?\\d+\\.\\d+)?(?:「[^「」]+」)+`);
const WORK_ID = new RegExp(`^${PROJECTS}/\\d+\\.\\d+/[A-Z]\\d{2}(?:/T\\d{2}(?:–T\\d{2})?)?$`);

/** Whether `s` (trimmed) is an entry reference, with what may follow it (part and relative position). */
export function isEntryRef(s: string): boolean {
  return ENTRY_REF.test(s.trim());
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
  if (merged && merged[1].split('、').every(c => codeShape(c.trim()))) return undefined;
  return `"${s}" is no landing item (version, range, “之后”, “起”, landing word, version with a position word, 并入 codes, or —)`;
}

/** The parenthetical after a part name: instantiation ids or 前提： with a code or entry reference, 、-separated. */
function partNote(note: string, codeShape: (c: string) => boolean): string | undefined {
  for (const x of note.split('、').map(s => s.trim().replace(/`/g, ''))) {
    if (WORK_ID.test(x)) continue;
    const pre = /^前提：(.+)$/.exec(x);
    if (pre && (codeShape(pre[1].trim()) || isEntryRef(pre[1]))) continue;
    return `"${x}" in a part's parenthetical is neither an instantiation id nor 前提： with a code or entry reference`;
  }
  return undefined;
}

/**
 * The reasons a landing cell (落点) is not written as the grammar says: items separated by 、, or
 * parts separated by ；, a part being “（线 ）头：部分名（括注）” (krepi parts may end with 〔表外〕).
 */
export function landingProblems(cell: string, w: ThreeCellWords, codeShape: (c: string) => boolean): string[] {
  const out: string[] = [];
  const text = cell.replace(/`/g, '').trim();
  if (text === '') return ['the landing cell is empty'];
  for (const raw of text.split('；')) {
    let part = raw.trim().replace(/〔表外〕$/, '').trim();
    const line = w.lines.find(l => part.startsWith(`${l} `));
    if (line) part = part.slice(line.length).trim();
    const colon = part.indexOf('：');
    const head = colon === -1 ? part : part.slice(0, colon);
    // A head without a part name may itself carry the instantiation parenthetical after the version.
    const headMain = head.replace(/（([^（）]*)）$/, (_, n: string) => {
      const p = partNote(n, codeShape);
      if (p) out.push(p);
      return '';
    }).trim();
    // Items are 、-separated; the codes of a 并入 item are 、-separated too.
    const items: string[] = [];
    for (const item of headMain.split('、')) {
      const last = items.at(-1);
      if (last?.trim().startsWith('并入 ') && codeShape(item.trim())) items[items.length - 1] = `${last}、${item}`;
      else items.push(item);
    }
    for (const item of items) {
      const p = landingItem(item, w, codeShape);
      if (p) out.push(p);
    }
    if (colon !== -1) {
      const rest = part.slice(colon + 1).trim();
      if (rest === '') out.push(`part "${part}" has no part name`);
      const note = /（([^（）]*)）$/.exec(rest);
      if (note && /^(?:[A-Za-z]+\/|前提：)/.test(note[1].trim())) {
        const p = partNote(note[1], codeShape);
        if (p) out.push(p);
      }
    }
  }
  return out;
}

/**
 * The reasons a prerequisite cell (前提) is not written as the grammar says: “—” or clauses separated
 * by ；; the references after 前提： or 见 (up to the next ，。 or the clause's end), 、-separated, are
 * work ids, criterion references, tags or entry references.
 */
export function prerequisiteProblems(cell: string, isRef: (s: string) => boolean): string[] {
  const text = cell.trim();
  if (text === '—') return [];
  if (text === '') return ['the prerequisite cell is empty (write —)'];
  const out: string[] = [];
  for (const clause of text.split('；')) {
    for (const m of clause.matchAll(/(?:前提：|见 ?)([^，。；]+)/g)) {
      for (const ref of m[1].split('、').map(s => s.trim().replace(/`/g, '')).filter(Boolean)) {
        if (!isRef(ref) && !isEntryRef(ref)) out.push(`"${ref}" after ${m[0].startsWith('见') ? '见' : '前提：'} is no reference`);
      }
    }
  }
  return out;
}
