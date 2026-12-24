// The owner decisions and the findings of a stage of a switched project, from the ledger (koine/0.3/A02/T01 D3; its
// inference list, nos 17 and 18; koine's docs/governance/metadata.md, T12–T14, T57, T61 and 事件). The one function for the
// current stage, the stage read beside it and the stages the project left (sources/status.ts extractStatus): no wording is read.
//
// - The rows are the ones the export renders (ledger/import/render.ts registerLines, which writes the rendered page from
//   them): the imported rows, with what the ledger took, changed, asked and answered. Their cells are read as a table row
//   of a page is (a link, the plain text), and the texts are the cells as such a row has them.
// - A decision: 状态 by its table; the question, the tasks' text and the options of a decided one from `decision.open` or
//   the open row the import had; its tasks from `decision.open` (T57's `tasks`; an imported row has none, T12: the cell is
//   text); 决定日期 and 结论 from the decided row, else from `decision.answer`; who decided it from T57's `recorded_in` and
//   the 记入 cell (the join adds the ADRs whose head `concludes` it).
// - A finding: state, assignees and transfers from the projection (T61), the tasks that declined it from the confirmed
//   claims' `rejects`; 建议归属 is text. Its source is the `origin` of T61: the task and the PR it names, and the record by
//   the links of `origin` and the text (sourceRecordOf, as for a page's row). The batch is the join's, from the records.
// - `src` is where it can be read on the `ledger` branch: its row on the stage's rendered page, as the export writes it
//   (what a slice quotes), else the event that registered it, the `finding.open` or `decision.open` in force or the
//   `genesis` of the imported row. `ledger` is its seq (T57, T61; none without a row there, the
//   projection's when the export has no such file), and a disposition not yet confirmed; a decision's has the stage of the
//   register, as a finding's `version` has it. The links of the cells are written from the place of the stage's status page
//   (statusPagePath), as those of its rows were, not of `src`: the site resolves them from there (src/lib/ledger.ts cellSrc).

import { scanRefs } from '../../shared/ids.ts';
import type { EntityId, ProjectId, SourceRef } from '../../shared/model.ts';
import { PENDING_JOIN } from '../../shared/ledger/findings.ts';
import { factOf, genesisFacts } from '../../shared/ledger/genesis.ts';
import { groupOfEvent } from '../../shared/ledger/projection.ts';
import { seqLine } from '../../shared/ledger-refs.ts';
import { escapeCell } from '../../ledger/cells.ts';
import { registerLines, type DecisionLine, type FindingLine } from '../../ledger/import/render.ts';
import { parseMd, type MdRow } from '../../parse/md.ts';
import { ledgerSrc, statusPagePath, type LedgerStage, type LedgerView } from '../lib/ledger-view.ts';
import { remember } from '../lib/memory.ts';
import { vocab } from '../lib/vocab.ts';
import { DAY, odTitle, resolveLink, sourceRecordOf, targetId, truncate, uniq, type FindingX, type OwnerDecisionX } from './status.ts';

const DASH = '—';
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The cells of a row as a page's table has them (their column breaks escaped), read by the one reader of a table. Nobody changes it (lib/memory.ts). */
const rowOf = (cells: readonly string[]): MdRow => remember('ledger-row', cells, () => readRow(cells));

function readRow(cells: readonly string[]): MdRow {
  const line = (xs: readonly string[]) => `| ${xs.join(' | ')} |`;
  const own = cells.map(c => escapeCell(c).trim());
  const read = parseMd([line(own.map((_, i) => String(i))), line(own.map(() => '---')), line(own), ''].join('\n')).tables()[0]?.rows[0];
  return { line: 0, cells: own, plain: own.map((c, i) => read?.plain[i] ?? c), links: read?.links ?? [] };
}

/** The registers of the stages of `view`'s switched projects from its events; `repo` the key of koine's repository. Undefined without a ledger spec. */
export function ledgerRegisters(view: LedgerView, repo: string): ((project: string, stage: string, read?: LedgerStage, rows?: ReadonlyMap<string, SourceRef>) => { decisions: OwnerDecisionX[]; findings: FindingX[] }) | undefined {
  const { spec, events, group } = view;
  if (!spec || !events || !group) return undefined;
  const facts = genesisFacts(spec, events);
  const asked = new Map<string, number>();
  const answeredBy = new Map<string, string>();
  const declined = new Map<string, Set<EntityId>>();
  for (const ev of events) {
    if (groupOfEvent(spec, ev) !== 'main') continue;
    if (ev.type === 'decision.open') asked.set(ev.subject, ev.seq);
    if (ev.type === 'decision.answer' && isObj(ev.payload) && typeof ev.payload.answered_by === 'string') answeredBy.set(ev.subject, ev.payload.answered_by);
    const values = ev.type === 'claim.confirm' && isObj(ev.payload) && isObj(ev.payload.values) ? ev.payload.values : {};
    if (Array.isArray(values.rejects) && values.rejects.includes(ev.subject) && typeof values.task === 'string') {
      declined.set(ev.subject, (declined.get(ev.subject) ?? new Set()).add(values.task));
    }
  }
  const at = (seq: number | undefined): SourceRef => {
    const l = seq === undefined ? undefined : seqLine(view.files, seq);
    return ledgerSrc(view, repo, l?.file ?? 'HEAD.json', l?.line);
  };

  return (project, stage, read, rows) => {
    const here = statusPagePath(project, stage);
    const now = view.switched.get(project);
    const recordedIn = (d: string) => now?.recordedIn?.get(d) ?? now?.prior?.recordedIn?.get(d);
    // The rows of the stage's T57 and T61; of a stage the project left, those of the stage read, which list the project's.
    const [t57, t61] = [read ? read.decisions : now?.decisions ?? now?.prior?.decisions, read ? read.findings : now?.findings ?? now?.prior?.findings];
    const lines = registerLines({ spec, recordedIn }, project, stage, events, group, here);
    const paths = (row: MdRow, cell: number) => row.links.filter(l => l.cell === cell).flatMap(l => resolveLink(here, l.url)?.path ?? []);

    const decision = (d: DecisionLine, open: boolean): OwnerDecisionX => {
      const p = Object.hasOwn(group.decisions, d.id) ? group.decisions[d.id] : undefined;
      const row = rowOf(d.cells);
      const [seq, by] = [t57 ? t57.get(d.id) : p?.seq, answeredBy.get(d.id)];
      const base = {
        id: d.id, kind: 'owner-decision' as const, project: project as ProjectId, number: d.id, tasks: p ? [...p.tasks] : [], present: true,
        src: rows?.get(d.id) ?? at(asked.get(d.id) ?? factOf(facts, project, 'decision.row', d.id)?.seq ?? p?.seq), ledger: { ...(seq !== undefined ? { seq } : {}), ...(by !== undefined ? { answeredBy: by } : {}), stage },
      };
      if (open) return { ...base, title: odTitle(row.plain[1] || d.id), question: row.cells[1], concerns: row.cells[2], recommendation: row.cells[3], state: 'open', stateSource: 'table' };
      const q = d.asked?.map(c => escapeCell(c).trim());
      const text = (i: number) => (q === undefined || q[i] === DASH ? '' : q[i] ?? '');
      const recorded = recordedIn(d.id);
      return {
        ...base, title: odTitle(row.plain[2] || d.id), question: text(1), concerns: text(2), ...(text(3) !== '' ? { recommendation: text(3) } : {}),
        state: 'decided', stateSource: 'decided-table', decidedText: row.cells[2], ...(DAY.test(row.plain[1]) ? { decidedDay: row.plain[1] } : {}),
        decidedBy: uniq([
          ...paths(row, 3).map(targetId), ...scanRefs(row.cells[3]).filter(r => r.kind === 'adr').map(r => r.id), ...(recorded !== undefined ? [targetId(recorded)] : []),
        ]),
      };
    };

    const finding = (f: FindingLine, disposed: boolean): FindingX => {
      const p = Object.hasOwn(group.findings, f.id) ? group.findings[f.id] : undefined;
      const row = rowOf(f.cells);
      const day = DAY.test(row.plain[1]) ? row.plain[1] : undefined;
      const origin = scanRefs(row.cells[3]);
      const [sourceTask, sourcePr] = [origin.find(r => r.kind === 'work')?.id, origin.find(r => r.kind === 'pr')?.id];
      const sourceRecord = sourceRecordOf([...paths(row, 3), ...paths(row, 4)], sourceTask, day);
      const rejected = [...(declined.get(f.id) ?? [])].filter(t => !f.assignees.includes(t));
      // a project that has not taken it has "-" in place of its number
      const [to, ...also] = f.to.filter(id => id !== '-');
      const [seq, pending] = [t61 ? t61.get(f.id)?.seq : p?.seq, p?.pending ?? []];
      return {
        id: f.id, kind: 'finding', title: truncate(row.plain[4], 60) || f.id, project: project as ProjectId, version: `${project}@${stage}`, number: f.id,
        ...(day ? { day } : {}), text: row.cells[4], owner: row.cells[5], state: vocab().findingStates[f.state] ?? 'unknown', stateSource: 'column',
        ownerTasks: [...f.assignees], assignees: [...f.assignees], present: true, src: rows?.get(f.id) ?? at(p?.registered),
        ...(rejected.length > 0 ? { rejectedBy: rejected } : {}), ...(disposed ? { resolvedTable: true } : {}),
        ...(to !== undefined ? { transferredTo: to } : {}), ...(also.length > 0 ? { transferredAlso: also } : {}),
        sourceText: row.cells[3], ...(sourceTask ? { sourceTask } : {}), ...(sourcePr ? { sourcePr } : {}), ...(sourceRecord ? { sourceRecord } : {}),
        ledger: { ...(seq !== undefined ? { seq } : {}), ...(pending.length > 0 ? { pending: pending.join(PENDING_JOIN) } : {}) },
      };
    };
    return {
      decisions: [...lines.open.map(d => decision(d, true)), ...lines.decided.map(d => decision(d, false))],
      findings: [...lines.openFindings.map(f => finding(f, false)), ...lines.disposed.map(f => finding(f, true))],
    };
  };
}

/**
 * A finding of a switched project that a page of a stage closed before its switch defines, and the export holds (T61 lists
 * the project's findings of every stage): its state and assignees are T61's, and it carries the ledger's mark.
 */
export function fromExport(view: LedgerView, f: FindingX): void {
  const s = view.switched.get(f.project);
  const row = f.ledger === undefined ? (s?.findings ?? s?.prior?.findings)?.get(f.id) : undefined;
  if (!row) return;
  f.state = vocab().findingStates[row.state] ?? 'unknown';
  f.assignees = row.assignees;
  f.ownerTasks = row.assignees;
  f.ledger = { ...(row.seq !== undefined ? { seq: row.seq } : {}), ...(row.pending ? { pending: row.pending } : {}) };
}
