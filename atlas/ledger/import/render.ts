// The status page rendered from the ledger (koine/0.3/A05/T02 D1, inventory no 18; koine's
// docs/governance/metadata.md, 导出、对账与重建: 同格式渲染的状态页，页首写“由台账生成，非权威”), which
// the export writes as `snapshot/<project>-<stage>/status.md` through its `render` (snapshot.ts).
//
// The seven tables of OD-D285 question 2, in the page's order and format: 里程碑, 任务 (krepi: one
// table per milestone page, under its milestone's id), 活动位数, 待负责人决定 with 已决定, 发现登记 with
// 已处置; headers from the table spec of main's metadata.md. The rows are the imported facts
// (shared/ledger/genesis.ts) in the page's order (`after`), their links written relative to the
// rendered page, with what the ledger holds over what the page said:
// - a task's work state and verification result from the projection (the replayed records, the
//   importer's close, the imported stops and pauses; inventory no 11), PLANNED and NOT RUN for a task
//   the ledger has no event of;
// - the active slots from the projection (T60's value, OD-D285 question 2);
// - a finding's state as imported (RESOLVED only where a record resolves it, ADR-0082 decision 18),
//   in the table its state belongs to.
// Each section's intro is the imported one (`section.intro`), as written, between its heading and its
// table (DD-241): what the extractor reads in an intro (the sources of kosmo's findings, the decisions
// kyto and krepi wrote in prose) reads the same here as on the page, so the shadow comparison finds no
// difference there. Nothing else is read from the page: the head, 下一步 and the exception sections are
// not rendered (OD-D285 question 2; 指向页的例外节). Rows of other pages (the closed koine stages'
// findings) are in the ledger, not on this page.

import { genesisFacts, type Fact } from '../../shared/ledger/genesis.ts';
import { replay, slotsOf, type Group, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { RENDER_MARK } from '../export/snapshot.ts';
import { fromRoot } from './links.ts';
import { TABLE_HEADING, TABLE_TYPE, type TableKind } from './read.ts';

export interface RenderOptions {
  spec: LedgerSpec;
  /** The column names of a table type (the table spec of main's metadata.md). */
  names(type: string): readonly string[];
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

const line = (cells: readonly string[]) => `| ${cells.join(' | ')} |`;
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
    c[1] = t ? t.work : o.spec.work.planned;
    c[2] = t ? t.result : o.spec.work.result;
    return c;
  };
  const findingCells = (f: Fact): string[] => {
    const c = cellsOf(f);
    c[2] = typeof f.value.state === 'string' ? f.value.state : c[2];
    return c;
  };
  const isOpen = (f: Fact) => f.value.state === 'OPEN';

  const out: string[] = [
    `# ${project} ${stage} 阶段：当前状态（${RENDER_MARK}）`,
    '',
    `- ${RENDER_MARK}：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前以 git 上的状态页为准，链接指向 koine 的 main。`,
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
  section('open-decisions', ordered(of('decision.row', f => f.value.table === 'open')).map(cellsOf));
  section('decided', ordered(of('decision.row', f => f.value.table !== 'open')).map(cellsOf));
  // Each finding in the table its state belongs to, in the order of the table it was imported from, so
  // a row the import moved (等补记录) leaves the rest of its old table in the page's order.
  const findings = (table: string) => ordered(of('finding.row', f => (f.value.table === 'open') === (table === 'open')));
  const [openRows, disposedRows] = [findings('open'), findings('disposed')];
  section('open-findings', [...openRows.filter(isOpen), ...disposedRows.filter(isOpen)].map(findingCells));
  section('disposed-findings', [...disposedRows.filter(f => !isOpen(f)), ...openRows.filter(f => !isOpen(f))].map(findingCells));
  return `${out.join('\n').replace(/\n+$/, '')}\n`;
}

/** The export's `render` (ExportView.render): the rendered page, from the exported events and their main group. */
export function exportRenderer(o: () => RenderOptions): (project: string, stage: string, tables: ReadonlyMap<string, string>, input?: { group: Group; events: readonly LedgerEvent[] }) => string | undefined {
  return (project, stage, _tables, input) => {
    if (!input) return undefined;
    const hasFacts = input.events.some(e => e.type === 'genesis' && e.subject === project && isObj(e.payload) && e.payload.fact !== 'id.floor');
    return hasFacts ? renderStatus(o(), project, stage, input.events, input.group) : undefined;
  };
}
