// The status page rendered from the ledger (koine/0.3/A05/T02 D1, inventory no 18; koine's
// docs/governance/metadata.md, 导出、对账与重建: 同格式渲染的状态页，页首写“由台账生成，非权威”), which
// the export writes as `snapshot/<project>-<stage>/status.md` through its `render` (snapshot.ts).
//
// The seven tables of OD-D285 question 2, in the page's order and format: 里程碑, 任务 (krepi: one
// table per milestone page, under its milestone's id), 活动位数, 待负责人决定 with 已决定, 发现登记 with
// 已处置; headers from the table spec of main's metadata.md. The rows are the imported facts
// (shared/ledger/genesis.ts) in the page's order (`after`), their links written relative to the
// rendered page, with what the ledger holds over what the page said:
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
// as written.

import { genesisFacts, type Fact } from '../../shared/ledger/genesis.ts';
import { splitNumber } from '../../shared/ledger/guards.ts';
import { groupOfEvent, laDay, ownerOf, replay, slotsOf, type Finding, type Group, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { readTsv, tsvValue } from '../../extractor/lib/tsv.ts';
import { escapeCell } from '../cells.ts';
import { RENDER_MARK } from '../export/snapshot.ts';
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
const withExtra = (page: readonly Fact[], rows: string[][], extra: string[][]) => (newestFirst(page) ? [...[...extra].reverse(), ...rows] : [...rows, ...extra]);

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

/** A table row, each cell's column breaks escaped (escapeCell), so the extractor reads as many cells as the header has. */
const line = (cells: readonly string[]) => `| ${cells.map(escapeCell).join(' | ')} |`;
const table = (header: readonly string[], rows: readonly string[][]) => [line(header), line(header.map(() => '---')), ...rows.map(line)];

/** The rendered page of a project's stage from the ledger's events (`group`: their main group, when the caller has it). */
export function renderStatus(o: RenderOptions, project: string, stage: string, events: readonly LedgerEvent[], group?: Group): string {
  const g = group ?? replay(o.spec, events).groups.main;
  const facts = [...(genesisFacts(o.spec, events).get(project)?.values() ?? [])];
  const here = renderedPath(project, stage);
  const index = `progress/projects/${project}-${stage}.md`;
  const milestonePage = (p: string) => p.startsWith(`progress/projects/${project}-${stage}-`) && /^[a-z][0-9]{2}\.md$/.test(p.slice(`progress/projects/${project}-${stage}-`.length));
  const onPage = (f: Fact) => typeof f.value.page === 'string' && (f.value.page === index || milestonePage(f.value.page));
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
  // A finding's cells: as imported, but, once the project is switched, for what the ledger holds otherwise (DD-240).
  const switched = Object.hasOwn(g.cutovers, project) && g.cutovers[project].state === 'cutover';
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
    if (at === undefined) return DASH;
    const adr = /^docs\/decisions\/([0-9]{4})-/.exec(at);
    const label = adr ? `ADR-${adr[1]}` : at.slice(at.lastIndexOf('/') + 1).replace(/\.md$/, '');
    return fromRoot(`[${label}](/${at})`, here);
  };
  const decidedCells = (id: string): string[] => {
    const t = texts.get(id);
    return [id, laDay(t?.at) || DASH, typeof t?.answer?.answer === 'string' ? t.answer.answer : DASH, recorded(id)];
  };
  const openCells = (id: string): string[] => {
    const q = texts.get(id)?.open ?? {};
    const d = g.decisions[id];
    return [id, typeof q.question === 'string' ? q.question : DASH, tasksCell([...d.tasks, ...d.criteria]), strList(q.options).join('；') || DASH];
  };
  const importedDecisions = new Set(facts.filter(f => f.fact === 'decision.row').map(f => f.key));
  const askedHere = switched ? Object.keys(g.decisions).filter(id => !importedDecisions.has(id) && ownerOf(o.spec, id) === project).sort(byNumber) : [];

  const out: string[] = [
    `# ${project} ${stage} 阶段：当前状态（${RENDER_MARK}）`,
    '',
    `- ${RENDER_MARK}：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。`,
    '',
  ];
  // a section's intro as imported, its links relative to this page, and a blank line; nothing when it has none
  const intro = (kind: TableKind): string[] => {
    const f = facts.find(x => x.fact === 'section.intro' && x.key === kind && x.value.page === index);
    const lines = f ? strList(f.value.lines).map(l => fromRoot(l, here)) : [];
    return lines.length ? [...lines, ''] : [];
  };
  const section = (kind: TableKind, rows: string[][]) => out.push(TABLE_HEADING[kind], '', ...intro(kind), ...table(header(kind), rows), '');

  section('milestones', ordered(of('milestone.row')).map(cellsOf));
  const tasks = of('task.row');
  const pages = [...new Set(tasks.map(f => f.value.page as string))].sort();
  if (pages.some(milestonePage)) {
    // A split stage (ADR-0066): one table per milestone page, under the milestone's id.
    out.push(TABLE_HEADING.tasks, '', ...intro('tasks'));
    for (const p of pages) {
      const m = /-([a-z])([0-9]{2})\.md$/.exec(p);
      out.push(`### ${project}/${stage}/${m ? `${m[1].toUpperCase()}${m[2]}` : p}`, '', ...table(header('tasks'), ordered(tasks.filter(f => f.value.page === p)).map(taskCells)), '');
    }
  } else {
    section('tasks', ordered(tasks).map(taskCells));
  }
  // Only this stage's value (DD-233): the next stage's page starts from the initial value.
  const slots = slotsOf(g, project, stage);
  if (slots) section('slots', [[String(slots.slots), slots.decision === '' ? DASH : slots.decision, slots.date]]);
  const openDecisions = ordered(of('decision.row', f => f.value.table === 'open'));
  const decided = ordered(of('decision.row', f => f.value.table !== 'open'));
  section('open-decisions', withExtra(openDecisions, openDecisions.filter(f => !answered(f.key)).map(cellsOf), askedHere.filter(id => !answered(id)).map(openCells)));
  section('decided', withExtra(decided, decided.map(cellsOf), [...openDecisions.filter(f => answered(f.key)).map(f => f.key), ...askedHere.filter(answered)].sort(byNumber).map(decidedCells)));
  // Each finding in the table its state belongs to, in the order of the table it was imported from, so
  // a row the import or the ledger moved (等补记录) leaves the rest of its old table in the page's order.
  const findings = (table: string) => ordered(of('finding.row', f => (f.value.table === 'open') === (table === 'open')));
  const [openRows, disposedRows] = [findings('open'), findings('disposed')];
  const open = (id: string) => g.findings[id].state === o.spec.finding.open;
  section('open-findings', withExtra(openRows, [...openRows.filter(isOpen), ...disposedRows.filter(isOpen)].map(findingCells), added.filter(open).map(addedCells)));
  section('disposed-findings', withExtra(disposedRows, [...disposedRows.filter(f => !isOpen(f)), ...openRows.filter(f => !isOpen(f))].map(findingCells), added.filter(id => !open(id)).map(addedCells)));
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
 * The export's `render` (ExportView.render): the rendered page, from the exported events and their main group, a
 * task's work state from T56 the export wrote beside it (`tables`; t56Work), so that the page and T56 agree (DD-352).
 */
export function exportRenderer(o: () => RenderOptions): (project: string, stage: string, tables: ReadonlyMap<string, string>, input?: { group: Group; events: readonly LedgerEvent[] }) => string | undefined {
  return (project, stage, tables, input) => {
    if (!input) return undefined;
    const hasFacts = input.events.some(e => e.type === 'genesis' && e.subject === project && isObj(e.payload) && e.payload.fact !== 'id.floor');
    if (!hasFacts) return undefined;
    const work = t56Work(tables);
    return renderStatus(work ? { ...o(), work: task => work.get(task) } : o(), project, stage, input.events, input.group);
  };
}
