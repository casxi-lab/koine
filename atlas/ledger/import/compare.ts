// The rendered page against the page it was imported from (koine/0.3/A05/T02 D1, inventory no 19;
// OD-D285 question 2): the seven tables (里程碑, 任务, 活动位数, 待负责人决定, 已决定, 发现登记, 已处置),
// their headers and rows line by line; the head, the section intros, 下一步 and the exception sections
// are not compared. Three differences of writing are taken out first, and only these: white space at
// the ends of a cell and the alignment of the columns, a relative link's target after it is rebased
// to the page's place (both sides resolved to the repository root), and the backticks of inline code.
//
// Every difference left gets where it goes (去向): the candidate row the importer wrote for that value
// (等补记录, a start or close no record carries, a BLOCKED row without a stop record, …), or
// `unexplained`, which fails the comparison. A known difference of T57 is listed too: where the
// reconciler found a decision recorded (`recorded_in`) against the first link of its 记入 cell
// (koine/0.3/A05/T01 batch 1 record, 设计定 second paragraph), which goes to the shadow comparison (D4).

import { TABLE_KINDS, readPage, withSpec, type PageRead, type Row, type TableKind } from './read.ts';
import type { TableSpec } from '../../extractor/lib/spec.ts';
import type { Candidate } from './importer.ts';
import { rootOf, toRoot } from './links.ts';

export interface Difference {
  project: string;
  table: TableKind;
  id: string;
  /** `header`, `missing` (on the page, not rendered), `extra` (rendered, not on the page), `cells`, `order` or `recorded_in`. */
  kind: string;
  /** The page's side and the rendered side, normalised. */
  page: string;
  rendered: string;
  /** Where the difference goes: a candidate's reason, the known T57 difference's task, or `unexplained`. */
  destination: string;
  location: string;
}

export const UNEXPLAINED = 'unexplained';
export const T57_DESTINATION = 'koine/0.3/A05/T02 D4（影子对照）：T57 的 recorded_in 与“已决定”的“记入”（koine/0.3/A05/T01 批 1 记录“设计定”第 2 段）';

/** A cell with the three differences of writing taken out (links resolved from `page`). */
export function normalCell(cell: string, page: string): string {
  return toRoot(cell.trim(), page).replace(/`/g, '');
}

const normalRow = (r: Row) => r.cells.map(c => normalCell(c, r.page));
const show = (cells: readonly string[]) => cells.join(' | ');

/** The columns of a task row the ledger gives (work state, result), and of a finding row (state), by name for the candidates. */
const FIELDS: Partial<Record<TableKind, Record<number, string[]>>> = {
  // a COMPLETE row whose close is not imported differs in both (its candidate is the result's)
  tasks: { 1: ['work', 'start', 'result', 'wait', 'stop.until', 'pause.decision'], 2: ['result', 'work'] },
  'open-findings': { 2: ['state'] },
  'disposed-findings': { 2: ['state'] },
};

export interface CompareInput {
  ts: TableSpec;
  project: string;
  commit: string;
  /** The page and (krepi) its milestone pages, path → text, as imported. */
  pages: ReadonlyMap<string, string>;
  /** The index page's path (the others are milestone pages). */
  index: string;
  rendered: string;
  renderedPath: string;
  candidates: readonly Candidate[];
  /** Where each decision is recorded (the reconciler's T57 `recorded_in`); absent: not compared. */
  recorded?: Readonly<Record<string, string>>;
}

/** The differences of the seven tables, each with where it goes. */
export function compareRendered(c: CompareInput): Difference[] {
  const reads = withSpec(c.ts, () => {
    const out: PageRead[] = [];
    for (const [path, text] of c.pages) out.push(readPage(path, text, c.commit, { milestonePage: path !== c.index, registers: false }));
    return { pages: out, rendered: readPage(c.renderedPath, c.rendered, c.commit, { registers: false }) };
  });
  const out: Difference[] = [];
  const candidates = c.candidates.filter(x => x.project === c.project);
  // The candidate of the first field in `fields` that has one (the work state's own before a wait's).
  const reasonFor = (id: string, fields: readonly string[]): string | undefined => {
    for (const f of fields) {
      const c = candidates.find(x => x.subject === id && x.field === f);
      if (c) return c.reason;
    }
    return undefined;
  };

  for (const kind of TABLE_KINDS) {
    const orig = reads.pages.flatMap(p => p.rows.filter(r => r.kind === kind));
    const rend = reads.rendered.rows.filter(r => r.kind === kind);
    const header = reads.pages.map(p => p.headers[kind]).find(h => h !== undefined);
    const rheader = reads.rendered.headers[kind];
    if (header && rheader && show(header) !== show(rheader)) {
      out.push({ project: c.project, table: kind, id: '-', kind: 'header', page: show(header), rendered: show(rheader), destination: UNEXPLAINED, location: '-' });
    }
    const byId = new Map(rend.map(r => [r.id, r]));
    const origIds = new Set(orig.map(r => r.id));
    for (const r of orig) {
      const loc = `koine@${c.commit.slice(0, 8)}:${r.page}:${r.line}`;
      const x = byId.get(r.id);
      const a = normalRow(r);
      if (!x) {
        // A finding whose state the import changed is in the other table: its candidate says why.
        const reason = kind.endsWith('findings') ? reasonFor(r.id, ['state']) : undefined;
        out.push({ project: c.project, table: kind, id: r.id, kind: 'missing', page: show(a), rendered: '-', destination: reason ?? UNEXPLAINED, location: loc });
        continue;
      }
      const b = normalRow(x);
      if (show(a) === show(b)) continue;
      const cols = a.map((v, i) => (v === b[i] ? -1 : i)).filter(i => i !== -1);
      const reasons = cols.map(i => reasonFor(r.id, FIELDS[kind]?.[i] ?? []));
      const destination = reasons.every(Boolean) ? [...new Set(reasons)].join('；') : UNEXPLAINED;
      out.push({ project: c.project, table: kind, id: r.id, kind: 'cells', page: show(a), rendered: show(b), destination, location: loc });
    }
    for (const x of rend) {
      if (origIds.has(x.id)) continue;
      const reason = kind.endsWith('findings') ? reasonFor(x.id, ['state']) : undefined;
      out.push({ project: c.project, table: kind, id: x.id, kind: 'extra', page: '-', rendered: show(normalRow(x)), destination: reason ?? UNEXPLAINED, location: '-' });
    }
    // The order of the rows both sides hold.
    const both = orig.map(r => r.id).filter(id => byId.has(id));
    const rboth = rend.map(r => r.id).filter(id => origIds.has(id));
    if (both.join('\n') !== rboth.join('\n')) {
      out.push({ project: c.project, table: kind, id: '-', kind: 'order', page: both.join(' '), rendered: rboth.join(' '), destination: UNEXPLAINED, location: '-' });
    }
  }

  // The known difference of T57 (recorded_in) against 记入: listed with where it goes, never unexplained.
  if (c.recorded) {
    for (const p of reads.pages) {
      for (const r of p.rows.filter(x => x.kind === 'decided')) {
        // The 记入 cell's link targets (T13: 链接), against where the reconciler finds the decision recorded.
        const targets = [...(r.cells[3] ?? '').matchAll(/\]\(([^()\s]+)/g)].map(m => (rootOf(r.page, m[1]) ?? m[1]).replace(/^\//, '').replace(/#.*$/, ''));
        const recorded = Object.hasOwn(c.recorded, r.id) ? c.recorded[r.id] : '-';
        if (!targets.includes(recorded)) {
          out.push({ project: c.project, table: 'decided', id: r.id, kind: 'recorded_in', page: targets.join(';') || '-', rendered: recorded, destination: T57_DESTINATION, location: `koine@${c.commit.slice(0, 8)}:${r.page}:${r.line}` });
        }
      }
    }
  }
  return out;
}

/** The differences with no destination. */
export const unexplained = (ds: readonly Difference[]): Difference[] => ds.filter(d => d.destination === UNEXPLAINED);
