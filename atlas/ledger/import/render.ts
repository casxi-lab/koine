// The status page rendered from the ledger (koine/0.3/A05/T02 D1, inventory no 18; koine's
// docs/governance/metadata.md, 导出、对账与重建: 同格式渲染的状态页，页首写“由台账生成，非权威”), which
// the export writes as `snapshot/<project>-<stage>/status.md` through its `render` (snapshot.ts).
//
// The seven tables of OD-D285 question 2, in the page's order and format: 里程碑, 任务 (krepi: one
// table per milestone page, under its milestone's id), 活动位数, 待负责人决定 with 已决定, 发现登记 with
// 已处置; headers from the table spec of main's metadata.md. The rows are the imported facts
// (shared/ledger/genesis.ts) in the page's order (`after`), their links written relative to the
// rendered page, with what the ledger holds over what the page said:
// - once the project is switched and the caller gives the stage's tasks (`tasks`; koine/0.3/A05/T06 D3, 0.3's DD-408),
//   the milestone table derived from them as T08 has it (事实的家: 由台账中任务的状态推出), the work state, result and note
//   as the extractor derives them on a page (extractor/sources/stage-pages.ts derivedMilestone, milestoneCounts), the name
//   the plan's (T01; koine/0.4/A05/T01, 0.3's DD-418), else as the imported row's note writes it; and the task table
//   listing them (T09, from the claims and the events): each task's work state and result as given, its note the criteria checked, the batch and its phase (not
//   for a COMPLETE task: T56 keeps the last phase of a closed task), and a link to the last merged record a claim of the
//   task names (`record.merged`; TS-19: checks, batches and links); the head then carries DERIVED_MARK
//   (ledger/export/snapshot.ts). The export gives the T56 it wrote beside the page
//   (`tasks.tsv`; t56Lines), cancelled tasks with events among them; the rollback the plan at --rev (ledger/rollback/);
//   without them, or before the cutover, the imported rows below;
// - a task's work state as the active-slot function gives it where the caller gives that (`work`; the
//   export's renderer: T56's work_state from the tasks.tsv the export wrote beside the page, snapshot.ts,
//   the reading of atlas/shared/ledger/next.ts: an idle reserved row PLANNED, a started task out of the
//   slots BLOCKED; 0.3's DD-227, DD-352; the rollback, ledger/rollback/main.ts, from the function on the
//   plan; DD-356), else from the projection; its verification result from the
//   projection (the replayed records, the importer's close, the imported stops and pauses; inventory
//   no 11), PLANNED and NOT RUN for a task the ledger has no event of;
// - the active slots from the projection (T60's value, OD-D285 question 2);
// - a finding's state as imported (RESOLVED only where a record resolves it, ADR-0082 decision 18),
//   in the table its state belongs to;
// - once the project is switched (its cutover in main reads `cutover`: the ledger is authoritative), the
//   findings and the decisions from the projection (DD-240): an imported finding's cells the ledger
//   holds otherwise (its state, date, source, grade and text, suggestion with its notes, and
//   assignees; the cells it agrees on stay as written), and a finding the ledger registered on this
//   stage; an imported open decision the ledger answered, in 已决定, and a decision the ledger asked,
//   in its table; their texts from the events (question, options, answer; the answer's day in
//   America/Los_Angeles) and 记入 from `recordedIn` (T57's recorded_in). The rows the ledger added
//   or moved come after the imported ones, or before them in a table written newest first. Before
//   the cutover and after a rollback (已回退 reads as 影子) the page is authoritative and the
//   rendered page is the page as imported: the replayed records may already hold a finding
//   otherwise than the page (a record's `absorbs` the page has not followed), which T61 shows and
//   the page's comparison does not take as the page's.
// Each section's intro is the imported one (`section.intro`), as written, between its heading and its
// table (DD-241): what the extractor reads in an intro (the sources of kosmo's findings, the decisions
// kyto and krepi wrote in prose) reads the same here as on the page, so the shadow comparison finds no
// difference there. Nothing else is read from the page: the head, 下一步 and the exception sections are
// not rendered (OD-D285 question 2; 指向页的例外节). Rows of other pages (the closed stages' findings:
// koine's, and those of a project in 影子 or 已回退, as closedStageReading reads them) are in the ledger,
// not on this page. Every cell is written with the pipes GFM would read as a column break escaped
// (`\|`, ledger/cells.ts escapeCell; koine/0.3/A05/T06 D4, 0.3's DD-407, as KD-239's page writes them):
// a text the ledger took from a session may hold one; an imported cell's are escaped already and stay
// as written. An answer the owner signed is written as plain text (plainText; koine/0.4/A02/T00).

import { genesisFacts, type Fact } from '../../shared/ledger/genesis.ts';
import { splitNumber } from '../../shared/ledger/guards.ts';
import { byCodePoint, groupOfEvent, laDay, ownerOf, replay, slotsOf, type Finding, type Group, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { readTsv, tsvList, tsvValue } from '../../extractor/lib/tsv.ts';
import { derivedMilestone, isNoteName, milestoneCounts, milestoneName, STATUS_NOTE_LIMIT } from '../../extractor/sources/stage-pages.ts';
import { escapeCell, plainText } from '../cells.ts';
import { DERIVED_MARK, RENDER_MARK } from '../export/snapshot.ts';
import { fromRoot } from './links.ts';
import { TABLE_HEADING, TABLE_TYPE, type TableKind } from './read.ts';

export interface RenderOptions {
  spec: LedgerSpec;
  /** The column names of a table type (the table spec of main's metadata.md). */
  names(type: string): readonly string[];
  /** Where a decision is recorded (T57's recorded_in: a record's or an ADR's path from the root); undefined when not known. */
  recordedIn?(decision: string): string | undefined;
  /**
   * A task's work state as the active-slot function gives it (T56's work_state; DD-352); undefined: the
   * projection's. Without it every task's is the projection's (the import's comparison).
   */
  work?(task: string): string | undefined;
  /** A milestone's name in main's plan (ledger/plan.ts, StagePlan.milestones), for the derived milestone table (DD-418); undefined when not known. */
  milestone?(id: string): string | undefined;
  /**
   * The stage's tasks (koine/0.3/A05/T06 D3): once the project is switched, the milestone table is derived from them and
   * the task table lists them, the head carrying DERIVED_MARK; undefined: the imported rows.
   */
  tasks?: readonly TaskLine[];
}

/**
 * A task as the derived tables read it (koine/0.3/A05/T06 D3): the export's T56 row (t56Lines), or the rollback's
 * reading of the plan at --rev and the ledger, as T56 would give it.
 */
export interface TaskLine {
  id: string;
  /** T56's `work_state` and `verdict`. */
  work: string;
  result: string;
  /** T56's `criteria_checked`, `batch` and `phase`. */
  checked: readonly string[];
  batch: number | null;
  phase: string | null;
}

/** Where the export writes a stage's rendered page on the ledger branch. */
export const renderedPath = (project: string, stage: string): string => `snapshot/${project}-${stage}/status.md`;

const DASH = '—';
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** Rows of one table in the page's order: the `after` chain from the first row, then the rest by id. */
function ordered(facts: Fact[]): Fact[] {
  const byPrev = new Map<string | null, Fact[]>();
  for (const f of facts) {
    const prev = typeof f.value.after === 'string' ? f.value.after : null;
    byPrev.set(prev, [...(byPrev.get(prev) ?? []), f]);
  }
  const out: Fact[] = [];
  const seen = new Set<string>();
  const walk = (prev: string | null) => {
    for (const f of (byPrev.get(prev) ?? []).sort((a, b) => (a.key < b.key ? -1 : 1))) {
      if (seen.has(f.key)) continue;
      seen.add(f.key);
      out.push(f);
      walk(f.key);
    }
  };
  walk(null);
  for (const f of [...facts].sort((a, b) => (a.key < b.key ? -1 : 1))) {
    if (seen.has(f.key)) continue;
    // a row whose predecessor is not in this table (moved here, or its predecessor went): after the chain
    seen.add(f.key);
    out.push(f);
    walk(f.key);
  }
  return out;
}

/** Order of numbered ids: by prefix, then by number. */
function byNumber(a: string, b: string): number {
  const x = splitNumber(a), y = splitNumber(b);
  if (x && y && x.prefix === y.prefix) return x.n - y.n;
  return a < b ? -1 : a > b ? 1 : 0;
}
/** Whether a table the page wrote runs newest first (its first number above its last; krepi's 已决定). */
const newestFirst = (page: readonly Fact[]) => page.length > 1 && byNumber(page[0].key, page[page.length - 1].key) > 0;
/** `rows` with the ledger's `extra` rows after them, or before them, newest first, where the page's table (`page`) ran newest first. */
const withExtra = <T>(page: readonly Fact[], rows: T[], extra: T[]): T[] => (newestFirst(page) ? [...[...extra].reverse(), ...rows] : [...rows, ...extra]);

const GRADES = new Set(['高', '中', '低']);
/** A 发现 cell: the grade prefix (T14: （高）, （中）; （低）) and the text. */
const findingText = (severity: string, text: string) => `${GRADES.has(severity) ? `（${severity}）` : ''}${text}`;
/** A cell of tasks (承接任务, 涉及的任务与判据): each in backticks, joined by 、; — for none. */
const tasksCell = (ids: readonly string[]) => (ids.length ? ids.map(t => `\`${t}\``).join('、') : DASH);
const sameList = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** The texts of the decisions the projection does not keep: each decision's last open and answer in main, with the answer's time. */
function decisionTexts(spec: LedgerSpec, events: readonly LedgerEvent[]): Map<string, { open?: Record<string, unknown>; answer?: Record<string, unknown>; at?: string }> {
  const out = new Map<string, { open?: Record<string, unknown>; answer?: Record<string, unknown>; at?: string }>();
  for (const ev of events) {
    if ((ev.type !== 'decision.open' && ev.type !== 'decision.answer') || !isObj(ev.payload) || groupOfEvent(spec, ev) !== 'main') continue;
    const d = out.get(ev.subject) ?? {};
    if (ev.type === 'decision.open') d.open = ev.payload;
    else Object.assign(d, { answer: ev.payload, at: typeof ev.at === 'string' ? ev.at : '' });
    out.set(ev.subject, d);
  }
  return out;
}

/** Criterion keys as a note writes them: D-numbers in order, runs of three or more as `Da–Db`, the rest one by one, by 、. */
export function criteriaText(keys: readonly string[]): string {
  const numbers = [...new Set(keys.flatMap(k => /^D([0-9]+)$/.exec(k)?.[1] ?? []).map(Number))].sort((a, b) => a - b);
  const runs: number[][] = [];
  for (const n of numbers) {
    const last = runs.at(-1);
    if (last && last.at(-1) === n - 1) last.push(n);
    else runs.push([n]);
  }
  const others = [...new Set(keys.filter(k => !/^D[0-9]+$/.test(k)))].sort(byCodePoint);
  return [...runs.flatMap(r => (r.length >= 3 ? [`D${r[0]}–D${r.at(-1)}`] : r.map(n => `D${n}`))), ...others].join('、');
}

/** Each task's last merged record: of the records its claims name, the one whose `record.merged` came last (main group). */
function lastRecords(spec: LedgerSpec, events: readonly LedgerEvent[]): Map<string, string> {
  const merged = new Map<string, number>();
  const named = new Map<string, Set<string>>();
  for (const ev of events) {
    if (groupOfEvent(spec, ev) !== 'main') continue;
    if (ev.type === 'record.merged' && !merged.has(ev.subject)) merged.set(ev.subject, ev.seq);
    if (ev.type.startsWith('claim.') && isObj(ev.payload) && typeof ev.payload.record === 'string') named.set(ev.subject, (named.get(ev.subject) ?? new Set()).add(ev.payload.record));
  }
  const out = new Map<string, string>();
  for (const [task, records] of named) {
    const last = [...records].filter(r => merged.has(r)).sort((a, b) => merged.get(a)! - merged.get(b)!).at(-1);
    if (last !== undefined) out.set(task, last);
  }
  return out;
}

/** A table row, each cell's column breaks escaped (escapeCell), so the extractor reads as many cells as the header has. */
const line = (cells: readonly string[]) => `| ${cells.map(escapeCell).join(' | ')} |`;
const table = (header: readonly string[], rows: readonly string[][]) => [line(header), line(header.map(() => '---')), ...rows.map(line)];

/** The pages of a stage: its index page, its milestone pages when it is split (ADR-0066), and whether a fact is of one of them. */
function stagePages(project: string, stage: string) {
  const index = `progress/projects/${project}-${stage}.md`;
  const milestonePage = (p: string) => p.startsWith(`progress/projects/${project}-${stage}-`) && /^[a-z][0-9]{2}\.md$/.test(p.slice(`progress/projects/${project}-${stage}-`.length));
  const onPage = (f: Fact) => typeof f.value.page === 'string' && (f.value.page === index || milestonePage(f.value.page));
  return { index, milestonePage, onPage };
}

/** Whether the ledger is authoritative for `project` (its last cutover in main is no rollback). */
const isSwitched = (g: Group, project: string) => Object.hasOwn(g.cutovers, project) && g.cutovers[project].state === 'cutover';

/** A link to a record or an ADR (its path from the root), relative to the page at `here`: ADR-nnnn, else the file's name. */
function linkTo(at: string, here: string): string {
  const adr = /^docs\/decisions\/([0-9]{4})-/.exec(at);
  const label = adr ? `ADR-${adr[1]}` : at.slice(at.lastIndexOf('/') + 1).replace(/\.md$/, '');
  return fromRoot(`[${label}](/${at})`, here);
}

/**
 * A row of 待负责人决定 (T12) or 已决定 (T13) as the ledger gives it: its cells. `asked`: the T12 cells of a decided one
 * the ledger holds the question of (it asked it, or the import had its open row).
 */
export interface DecisionLine { id: string; cells: string[]; asked?: string[] }
/** A row of 发现登记 (T14): its cells, and the values behind them (the state of the spec, the assignees, the numbers it was transferred to). */
export interface FindingLine { id: string; cells: string[]; state: string; assignees: string[]; to: string[] }
/** The two registers of a stage, each table in the page's order. */
export interface RegisterLines { open: DecisionLine[]; decided: DecisionLine[]; openFindings: FindingLine[]; disposed: FindingLine[] }

/**
 * The registers of a stage from the ledger (its events, their main group `g` and the imported facts), their links
 * relative to the page at `here`: the rows renderStatus writes, and the ones the extractor reads (extractor/sources/
 * ledger-registers.ts), so that the page and the bundle cannot differ.
 */
export function registerLines(o: Pick<RenderOptions, 'spec' | 'recordedIn'>, project: string, stage: string, events: readonly LedgerEvent[], g: Group, here = renderedPath(project, stage)): RegisterLines {
  const facts = [...(genesisFacts(o.spec, events).get(project)?.values() ?? [])];
  const { onPage } = stagePages(project, stage);
  const cellsOf = (f: Fact) => strList(f.value.cells).map(c => fromRoot(c, here));
  const of = (fact: string, pred: (f: Fact) => boolean = () => true) => facts.filter(f => f.fact === fact && onPage(f) && pred(f));
  const switched = isSwitched(g, project);

  // A finding's cells: as imported, but, once the project is switched, for what the ledger holds otherwise (DD-240).
  const finding = (id: string): Finding | undefined => (switched && Object.hasOwn(g.findings, id) ? g.findings[id] : undefined);
  const findingCells = (f: Fact): string[] => {
    const c = cellsOf(f);
    const v = f.value;
    c[2] = typeof v.state === 'string' ? v.state : c[2];
    const p = finding(f.key);
    if (!p) return c;
    const cells = strList(v.cells);
    if (p.state !== v.state) c[2] = p.state;
    if (p.date !== v.date) c[1] = p.date;
    if (p.origin !== v.origin) c[3] = fromRoot(p.origin, here);
    if (p.severity !== v.severity || p.text !== (cells[4] ?? '').replace(/^（[高中低]）/, '')) c[4] = fromRoot(findingText(p.severity, p.text), here);
    if (p.suggestion !== (cells[5] ?? '')) c[5] = fromRoot(p.suggestion, here);
    if (!sameList(p.assignees, strList(v.assignees))) c[6] = tasksCell(p.assignees);
    return c;
  };
  const stateOf = (f: Fact) => finding(f.key)?.state ?? f.value.state;
  const isOpen = (f: Fact) => stateOf(f) === o.spec.finding.open;
  // The findings the ledger registered on this stage (no imported row of any page), by number.
  const imported = new Set(facts.filter(f => f.fact === 'finding.row').map(f => f.key));
  const added = switched ? Object.keys(g.findings).filter(id => !imported.has(id) && ownerOf(o.spec, id) === project && g.findings[id].stage === `${project}/${stage}`).sort(byNumber) : [];
  const addedCells = (id: string): string[] => {
    const p = g.findings[id];
    return [id, p.date, p.state, fromRoot(p.origin, here), fromRoot(findingText(p.severity, p.text), here), fromRoot(p.suggestion, here), tasksCell(p.assignees)];
  };

  // The decisions: an imported open one the ledger answered goes to 已决定; the ones the ledger asked are added (DD-240).
  const texts = decisionTexts(o.spec, events);
  const answered = (id: string) => switched && Object.hasOwn(g.decisions, id) && g.decisions[id].state === 'answered';
  const recorded = (id: string): string => {
    const at = o.recordedIn?.(id);
    return at === undefined ? DASH : linkTo(at, here);
  };
  const decidedCells = (id: string): string[] => {
    const t = texts.get(id);
    const text = typeof t?.answer?.answer === 'string' ? t.answer.answer : DASH;
    return [id, laDay(t?.at) || DASH, isObj(t?.answer?.command) ? plainText(text) : text, recorded(id)];
  };
  const openCells = (id: string): string[] => {
    const q = texts.get(id)?.open ?? {};
    const d = g.decisions[id];
    return [id, typeof q.question === 'string' ? q.question : DASH, tasksCell([...d.tasks, ...d.criteria]), strList(q.options).join('；') || DASH];
  };
  const importedDecisions = new Set(facts.filter(f => f.fact === 'decision.row').map(f => f.key));
  const askedHere = switched ? Object.keys(g.decisions).filter(id => !importedDecisions.has(id) && ownerOf(o.spec, id) === project).sort(byNumber) : [];

  const openDecisions = ordered(of('decision.row', f => f.value.table === 'open'));
  const decided = ordered(of('decision.row', f => f.value.table !== 'open'));
  // Each finding in the table its state belongs to, in the order of the table it was imported from, so
  // a row the import or the ledger moved (等补记录) leaves the rest of its old table in the page's order.
  const findings = (table: string) => ordered(of('finding.row', f => (f.value.table === 'open') === (table === 'open')));
  const [openRows, disposedRows] = [findings('open'), findings('disposed')];
  const open = (id: string) => g.findings[id].state === o.spec.finding.open;
  const importedLine = (f: Fact): DecisionLine => ({ id: f.key, cells: cellsOf(f) });
  const askedOf = new Map(openDecisions.map(f => [f.key, cellsOf(f)]));
  const answeredLine = (id: string): DecisionLine => ({ id, cells: decidedCells(id), asked: askedOf.get(id) ?? openCells(id) });
  const findingLine = (f: Fact): FindingLine => {
    const p = finding(f.key);
    return { id: f.key, cells: findingCells(f), state: String(stateOf(f) ?? ''), assignees: p?.assignees ?? strList(f.value.assignees), to: p?.to_id ?? strList(f.value.to_id) };
  };
  const addedLine = (id: string): FindingLine => ({ id, cells: addedCells(id), state: g.findings[id].state, assignees: g.findings[id].assignees, to: g.findings[id].to_id });
  return {
    open: withExtra(openDecisions, openDecisions.filter(f => !answered(f.key)).map(importedLine), askedHere.filter(id => !answered(id)).map(id => ({ id, cells: openCells(id) }))),
    decided: withExtra(decided, decided.map(importedLine), [...openDecisions.filter(f => answered(f.key)).map(f => f.key), ...askedHere.filter(answered)].sort(byNumber).map(answeredLine)),
    openFindings: withExtra(openRows, [...openRows.filter(isOpen), ...disposedRows.filter(isOpen)].map(findingLine), added.filter(open).map(addedLine)),
    disposed: withExtra(disposedRows, [...disposedRows.filter(f => !isOpen(f)), ...openRows.filter(f => !isOpen(f))].map(findingLine), added.filter(id => !open(id)).map(addedLine)),
  };
}

/** The rendered page of a project's stage from the ledger's events (`group`: their main group, when the caller has it). */
export function renderStatus(o: RenderOptions, project: string, stage: string, events: readonly LedgerEvent[], group?: Group): string {
  const g = group ?? replay(o.spec, events).groups.main;
  const facts = [...(genesisFacts(o.spec, events).get(project)?.values() ?? [])];
  const here = renderedPath(project, stage);
  const { index, milestonePage, onPage } = stagePages(project, stage);
  const cellsOf = (f: Fact) => strList(f.value.cells).map(c => fromRoot(c, here));
  const of = (fact: string, pred: (f: Fact) => boolean = () => true) => facts.filter(f => f.fact === fact && onPage(f) && pred(f));
  const header = (kind: TableKind) => o.names(TABLE_TYPE[kind]);

  const taskCells = (f: Fact): string[] => {
    const c = cellsOf(f);
    const t = Object.hasOwn(g.tasks, f.key) ? g.tasks[f.key] : undefined;
    c[1] = o.work?.(f.key) ?? (t ? t.work : o.spec.work.planned);
    c[2] = t ? t.result : o.spec.work.result;
    return c;
  };
  const switched = isSwitched(g, project);
  // The stage's tasks the milestone and task tables are derived from, once the project is switched (koine/0.3/A05/T06 D3).
  const stageTasks = switched && o.tasks ? o.tasks.filter(t => t.id.startsWith(`${project}/${stage}/`)) : undefined;
  // The derived milestone and task tables (koine/0.3/A05/T06 D3): a milestone's tasks are those of `given` whose ID less
  // its last segment is the milestone's; the rows in the page's order, a milestone or task the import has no row of after
  // the imported ones (a task after the last row of its milestone, else at the end; on a split stage on its milestone's
  // page), by ID; an imported row of a task not among them (cancelled, the ledger holding no event of it) is left out.
  function derivedTables(given: readonly TaskLine[]): { milestones: string[][]; tasks: { page: string; cells: string[] }[] } {
    const parentOf = (id: string) => id.slice(0, id.lastIndexOf('/'));
    const states = new Map(given.map((t): [string, [string, string]] => [t.id, [t.work, t.result]]));
    const ids = given.map(t => t.id).sort(byCodePoint);
    // Named as the plan names it (DD-418), unless the extractor would refuse the note or not read the name back from it (a
    // name that is empty, has a task count or a queue position in it, or makes the note too long, as a 成果 without a ：
    // may): an error on this page would stop every pull request of koine until the plan is changed. Else `otherwise`.
    const milestoneRow = (id: string, otherwise: string): string[] => {
      const mine = ids.filter(t => parentOf(t) === id);
      const note = (name: string) => `${name}；${milestoneCounts(mine, states)}`;
      const name = o.milestone?.(id);
      const named = name !== undefined && isNoteName(name) && [...escapeCell(note(name))].length <= STATUS_NOTE_LIMIT;
      return [id, ...derivedMilestone(mine, states), note(named ? name : otherwise)];
    };
    const importedMilestones = ordered(of('milestone.row'));
    const named = new Set(importedMilestones.map(f => f.key));
    const milestones = [
      // else the name as the imported note writes it (its segments before the task count), read for nothing else
      ...importedMilestones.map(f => milestoneRow(f.key, milestoneName(cellsOf(f)[3] ?? '') || f.key)),
      // else, of a milestone the ledger has tasks of and the import no row of (a plan change after the cutover), its ID
      ...[...new Set(ids.map(parentOf))].filter(m => !named.has(m)).sort(byCodePoint).map(m => milestoneRow(m, m)),
    ];
    const byId = new Map(given.map(t => [t.id, t]));
    const order: { id: string; page: string }[] = [];
    for (const f of ordered(of('task.row'))) if (byId.has(f.key) && !order.some(x => x.id === f.key)) order.push({ id: f.key, page: f.value.page as string });
    const split = order.some(x => milestonePage(x.page));
    for (const id of ids) {
      if (order.some(x => x.id === id)) continue;
      const m = parentOf(id);
      const page = split ? `progress/projects/${project}-${stage}-${m.slice(m.lastIndexOf('/') + 1).toLowerCase()}.md` : index;
      const last = order.map(x => parentOf(x.id)).lastIndexOf(m);
      order.splice(last === -1 ? order.length : last + 1, 0, { id, page });
    }
    const records = lastRecords(o.spec, events);
    const linked = (at: string) => linkTo(at, here);
    const note = (t: TaskLine): string => {
      const parts: string[] = [];
      // T56 keeps a closed task's last phase (the close does not clear it): a COMPLETE task's note gives its batch alone
      const phase = t.work === o.spec.work.complete ? null : t.phase;
      if (t.checked.length > 0) parts.push(`${criteriaText(t.checked)} 勾选`);
      if (t.batch !== null) parts.push(`批 ${t.batch}${phase ? `（${phase}）` : ''}`);
      else if (phase) parts.push(`批内阶段 ${phase}`);
      const r = records.get(t.id);
      if (r !== undefined) parts.push(linked(r));
      return parts.join('；') || (t.work === o.spec.work.planned ? '未开工' : DASH);
    };
    return { milestones, tasks: order.map(({ id, page }) => { const t = byId.get(id)!; return { page, cells: [id, t.work, t.result, note(t)] }; }) };
  }
  const out: string[] = [
    `# ${project} ${stage} 阶段：当前状态（${RENDER_MARK}）`,
    '',
    `- ${RENDER_MARK}：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。`,
    ...(stageTasks ? [`- ${DERIVED_MARK}：里程碑表照 T08 由任务的状态推出，任务表由宣称与事件推出，说明一格写判据勾选、批次与批内阶段和最新合并的记录（koine/0.3/A05/T06）。`] : []),
    '',
  ];
  // a section's intro as imported, its links relative to this page, and a blank line; nothing when it has none
  const intro = (kind: TableKind): string[] => {
    const f = facts.find(x => x.fact === 'section.intro' && x.key === kind && x.value.page === index);
    const lines = f ? strList(f.value.lines).map(l => fromRoot(l, here)) : [];
    return lines.length ? [...lines, ''] : [];
  };
  const section = (kind: TableKind, rows: string[][]) => out.push(TABLE_HEADING[kind], '', ...intro(kind), ...table(header(kind), rows), '');

  const derived = stageTasks ? derivedTables(stageTasks) : undefined;
  section('milestones', derived ? derived.milestones : ordered(of('milestone.row')).map(cellsOf));
  const tasks = of('task.row');
  const rows: { page: string; cells: string[] }[] = derived ? derived.tasks : ordered(tasks).map(f => ({ page: f.value.page as string, cells: taskCells(f) }));
  const pages = [...new Set(rows.map(r => r.page))].sort();
  if (pages.some(milestonePage)) {
    // A split stage (ADR-0066): one table per milestone page, under the milestone's id.
    out.push(TABLE_HEADING.tasks, '', ...intro('tasks'));
    for (const p of pages) {
      const m = /-([a-z])([0-9]{2})\.md$/.exec(p);
      out.push(`### ${project}/${stage}/${m ? `${m[1].toUpperCase()}${m[2]}` : p}`, '', ...table(header('tasks'), rows.filter(r => r.page === p).map(r => r.cells)), '');
    }
  } else {
    section('tasks', rows.map(r => r.cells));
  }
  // Only this stage's value (DD-233): the next stage's page starts from the initial value.
  const slots = slotsOf(g, project, stage);
  if (slots) section('slots', [[String(slots.slots), slots.decision === '' ? DASH : slots.decision, slots.date]]);
  const lines = registerLines(o, project, stage, events, g);
  const cells = (rows: readonly { cells: string[] }[]) => rows.map(r => r.cells);
  section('open-decisions', cells(lines.open));
  section('decided', cells(lines.decided));
  section('open-findings', cells(lines.openFindings));
  section('disposed-findings', cells(lines.disposed));
  return `${out.join('\n').replace(/\n+$/, '')}\n`;
}

/**
 * The work state of each task of T56 (`tasks.tsv`, as the export wrote it for the stage), by task; undefined when the
 * export wrote none (its plan view or the active-slot function unwired) or it lacks the two columns.
 */
export function t56Work(tables: ReadonlyMap<string, string>): Map<string, string> | undefined {
  const text = tables.get('tasks.tsv');
  if (text === undefined) return undefined;
  const { table } = readTsv(text);
  const [task, work] = [table.header.indexOf('task'), table.header.indexOf('work_state')];
  if (task === -1 || work === -1) return undefined;
  const out = new Map<string, string>();
  for (const r of table.rows) {
    const [id, w] = [tsvValue(r.fields[task] ?? '-'), tsvValue(r.fields[work] ?? '-')];
    if (id && w) out.set(id, w);
  }
  return out;
}

/**
 * The tasks of T56 (`tasks.tsv`, as the export wrote it for the stage) as the derived tables read them (koine/0.3/A05/T06
 * D3); undefined when the export wrote none (its plan view or the active-slot function unwired) or it lacks `task`,
 * `work_state` or `verdict`. Without `batch`, `phase` or `criteria_checked` those are empty.
 */
export function t56Lines(tables: ReadonlyMap<string, string>): TaskLine[] | undefined {
  const text = tables.get('tasks.tsv');
  if (text === undefined) return undefined;
  const { table } = readTsv(text);
  const [task, work, verdict, batch, phase, checked] = ['task', 'work_state', 'verdict', 'batch', 'phase', 'criteria_checked'].map(c => table.header.indexOf(c));
  if (task === -1 || work === -1 || verdict === -1) return undefined;
  const field = (r: { fields: string[] }, i: number) => (i === -1 ? undefined : tsvValue(r.fields[i] ?? '-'));
  return table.rows.flatMap(r => {
    const id = field(r, task);
    if (!id) return [];
    const b = field(r, batch);
    return [{
      id, work: field(r, work) ?? '', result: field(r, verdict) ?? '', checked: checked === -1 ? [] : tsvList(r.fields[checked] ?? '-'),
      batch: b !== undefined && /^[0-9]+$/.test(b) ? Number(b) : null, phase: field(r, phase) ?? null,
    }];
  });
}

/**
 * The export's `render` (ExportView.render): the rendered page, from the exported events and their main group, a
 * task's work state from T56 the export wrote beside it (`tables`; t56Work), so that the page and T56 agree (DD-352);
 * once the project is switched, its milestone and task tables derived from that T56 (t56Lines; koine/0.3/A05/T06 D3).
 * Without a T56 beside it (the plan view unwired) the page is the imported rows' and carries no DERIVED_MARK.
 */
export function exportRenderer(o: () => RenderOptions): (project: string, stage: string, tables: ReadonlyMap<string, string>, input?: { group: Group; events: readonly LedgerEvent[] }) => string | undefined {
  return (project, stage, tables, input) => {
    if (!input) return undefined;
    // A project founded on the ledger has no imported row: its page is rendered from its cutover on.
    const hasFacts = input.events.some(e => e.subject === project && ((e.type === 'genesis' && isObj(e.payload) && e.payload.fact !== 'id.floor') || e.type === 'cutover'));
    if (!hasFacts) return undefined;
    const work = t56Work(tables);
    const lines = t56Lines(tables);
    return renderStatus({ ...o(), ...(work ? { work: (task: string) => work.get(task) } : {}), ...(lines ? { tasks: lines } : {}) }, project, stage, input.events, input.group);
  };
}
