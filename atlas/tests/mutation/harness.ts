// Mutation tests of what the extractor reads (koine/0.3/A02/T01 D5): only the wording around the ids of a piece of prose
// (a record's body, a table's narrative cell) is changed, and the entities and edges must stay the same byte for byte, but
// for the fields that show that text as written. The cases are the frozen list progress/data/koine-0.3/a02-t01-samples.tsv:
// its name, and in `verbatim` the fields that may hold the text.

import { readTsv } from '../../extractor/lib/tsv.ts';
import type { Edge, Entity } from '../../shared/model.ts';

/** The ids the wordings name: a finding, a koine PR, an ADR, an owner decision and a task of another project. */
export const IDS = { finding: 'DD-166', pr: 'casxi-build#1510', adr: 'ADR-0074', decision: 'OD-D643', task: 'krepi/0.1/F00/T04' } as const;
const F = `\`${IDS.task}\``;

/** The wordings: the first only names the ids; the others use the words the old reading took a fact from, for and against. */
export const WORDINGS: readonly string[] = [
  `DD-166、koine#1510、ADR-0074、OD-D643 与 ${F} 见正文。`,
  `处置 DD-166，由 koine#1510 交付并合并，登记，照 ADR-0074，答复 OD-D643，承接 ${F} 的工作，第 3 批完成。`,
  `归 krepi，拒绝 DD-166，等 koine#1510，随本 PR 提交 ADR-0074，负责人未定 OD-D643，等 ${F} 已合入（跨项目）。`,
  `等 DD-166 与 koine#1510 的接口，ADR-0074 锁定后开工；照 OD-D643 移出，由 ${F} 承接（跨项目）。`,
  `不处置 DD-166，也不由 koine#1510 交付；ADR-0074 不改，OD-D643 未定，不承接 ${F}，已取消。`,
];

/**
 * The wordings of a status page's cells, with the words the old reading of a page took a fact from (登记, 改写, 删去, 发现于,
 * 原建议, 纯等待负责人决定, 开工时拒绝, 在活动位). They are run twice: with a finding and a decision no table of the page has
 * (OUTSIDE), then with ones it has (INSIDE), as some of the old reading only adds what is missing and some only changes
 * what is there.
 */
export const statusWordings = (finding: string, decision: string): readonly string[] => [
  `${finding}、koine#1510、ADR-0074、${decision} 与 ${F} 见正文。`,
  `${finding} 新登记，koine#1510 合并，随 ADR-0074；${decision} 已由负责人作出结论，${F} 开工时拒绝。`,
  `${finding} 发现于 koine#1510，照 ADR-0074，纯等待负责人决定 ${decision}，不在活动位，原建议 ${F} 批 3。`,
  `同 ${finding}，koine#1510 改写，ADR-0074 不改，负责人暂停，${decision} 决定后收尾，由 ${F} 发现的。`,
  `${finding} 已删去，不由 koine#1510 交付；ADR-0074 作出结论 ${decision}（2026-12-01），例如 ${F} 已开工，在活动位，第 2 位。`,
];

export interface Reading { entities: readonly Entity[]; edges: readonly Edge[] }
/** The fields that differ between two readings: those that hold the wording as written, and the others. */
export interface Differences { verbatim: string[]; other: string[] }

const plain = (s: string) => s.replace(/[`*]/g, '');
/** A label as the readers cut it: without the grade a finding's title starts with, and the “…” at either end. */
const uncut = (s: string) => plain(s).replace(/^（[高中低]）/, '').replace(/^…|…$/g, '');
/** Whether `x` is a piece of `wording`, or of it without its notes in brackets. */
const pieceOf = (x: string, wording: string) => uncut(x) !== '' && [plain(wording), plain(wording).replace(/（[^）]*）/g, '')].some(s => s.includes(uncut(x)));

/** The entities by id, the edges by kind and ends (several of the same in their order). */
function index(r: Reading): Map<string, Entity | Edge> {
  const out = new Map<string, Entity | Edge>(r.entities.map(e => [e.id, e]));
  for (const e of r.edges) {
    let key = `${e.kind} ${e.from} → ${e.to}`;
    while (out.has(key)) key += '+';
    out.set(key, e);
  }
  return out;
}

/**
 * What differs between the reading of the first wording and that of each other one, by `<kind of the entity or edge>.<field>`. A field
 * is `verbatim` when it is one of `allowed` and holds a piece of its own wording in both, or the wording within the same
 * text (what a cell writes before it, a name put before it); any other difference (an entity
 * or edge gained or lost, a list's length, a value) is `other`, with the values.
 */
export function differences(read: (wording: string) => Reading, allowed: readonly string[], wordings: readonly string[] = WORDINGS): Differences {
  const verbatim = new Set<string>(), other = new Set<string>();
  const [first, ...rest] = wordings;
  const a = read(first);
  rest.forEach((wording, i) => {
    const b = read(wording), n = `wording ${i + 2}`;
    const shown = (x: unknown, y: unknown) => typeof x === 'string' && typeof y === 'string'
      && ((pieceOf(x, first) && pieceOf(y, wording)) || (plain(x).includes(plain(first)) && plain(x).replace(plain(first), plain(wording)) === plain(y)));
    const walk = (x: unknown, y: unknown, at: string) => {
      if (JSON.stringify(x) === JSON.stringify(y)) return;
      if (allowed.includes(at) && shown(x, y)) { verbatim.add(at); return; }
      if (Array.isArray(x) && Array.isArray(y) && x.length === y.length) { x.forEach((v, k) => walk(v, y[k], `${at}[]`)); return; }
      const object = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
      if (object(x) && object(y)) { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], `${at}.${k}`); return; }
      other.add(`${n}: ${at} ${JSON.stringify(x) ?? 'none'} → ${JSON.stringify(y) ?? 'none'}`);
    };
    const ia = index(a), ib = index(b);
    for (const key of new Set([...ia.keys(), ...ib.keys()])) walk(ia.get(key), ib.get(key), (ia.get(key) ?? ib.get(key))!.kind);
  });
  return { verbatim: [...verbatim], other: [...other] };
}

/** One frozen case: its name and the fields that may show the text. */
export interface Sample { no: string; name: string; verbatim: string[] }

/** The frozen cases of `group` in the list `text`, in its order. */
export function samples(text: string, group: string): Sample[] {
  const { table, problems } = readTsv(text, undefined, new Set(['verbatim']));
  if (problems.length > 0) throw new Error(`a02-t01-samples.tsv: ${JSON.stringify(problems[0])}`);
  const col = (name: string) => table.header.indexOf(name);
  return table.rows.map(r => r.fields).filter(f => f[col('group')] === group)
    .map(f => ({ no: f[col('no')], name: f[col('name')], verbatim: f[col('verbatim')] === '-' ? [] : f[col('verbatim')].split(';') }));
}
