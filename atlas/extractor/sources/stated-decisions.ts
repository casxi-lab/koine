// The owner decisions of the switched projects that no register holds and the ledger holds nothing of (koine/0.3/A02/T01
// D3; its change classes 21, 22 and 26, OD-D663 and OD-D667). Their numbers are used and their answers are recorded, so
// the documents and records that name one name an entity; each is read from the structured place that says so:
//
// - koine's operational answers, taken out of the stage pages' registers by OD-D532 and OD-D534: the rows of CLEARED for
//   the stages that are the ledger's (the pages of the stages closed before the switch still list theirs, and are read);
// - the ones a project decided before its switch, whose open row was deleted when they were: the front matter of the record
//   that `resolves` it (its day is the record's), else of the ADR that `concludes` it. Only a number the import found in
//   use (`id.floor`): a later one is the ledger's, and has its events;
// - a project's own that its founding record `resolves` (and its ADR `concludes`): a project founded on the ledger decides
//   them before the ledger can hold them, and its session registers them under the same numbers after the merge (OD-D676).
//
// They are not in T57, so they carry no ledger mark; what else is known of one (its question, from its last open row in
// the history of the page) the join adds as for any decision, and one of neither place is the history's
// (extractor/main.ts readHistoricalRegisters).

import type { Adr, Entity, EntityId, HistoryRecord, ProjectId } from '../../shared/model.ts';
import type { ExtractCtx } from '../lib/context.ts';
import { isLedgerStage, type LedgerView } from '../lib/ledger-view.ts';
import { readTsv, tsvList } from '../lib/tsv.ts';
import { vocab } from '../lib/vocab.ts';
import { DAY, targetId, type OwnerDecisionX } from './status.ts';

/** The numbers OD-D532 and OD-D534 took out of koine's registers: `od`, `page`, `date`, `answer_file`, `sha256`, `row_sha256`, `recorded_in`. */
export const CLEARED = 'progress/data/koine-0.3/od-d532-cleared.tsv';

/** The decisions of `view`'s switched projects that `present` lacks, from CLEARED and the front matter of `records` and `adrs`. */
export async function statedDecisions(ctx: Pick<ExtractCtx, 'snap' | 'src'>, view: LedgerView, present: ReadonlySet<EntityId>, records: readonly Entity[], adrs: readonly Entity[]): Promise<OwnerDecisionX[]> {
  if (view.switched.size === 0) return [];
  const out = new Map<EntityId, OwnerDecisionX>();
  const base = (id: EntityId, project: ProjectId) =>
    ({ id, kind: 'owner-decision' as const, title: id, project, number: id, question: '', concerns: '', tasks: [], state: 'decided' as const, present: false, stateSource: 'stated' as const });
  const { table } = readTsv(await ctx.snap.readText(CLEARED) ?? '');
  for (const r of table.rows) {
    const [id, page, day, recorded] = ['od', 'page', 'date', 'recorded_in'].map(c => r.fields[table.header.indexOf(c)] ?? '-');
    const at = /^([a-z]+)-(\d+\.\d+)/.exec(page);
    if (!at || !isLedgerStage(view, at[1], at[2]) || present.has(id) || out.has(id)) continue;
    out.set(id, { ...base(id, at[1] as ProjectId), ...(DAY.test(day) ? { decidedDay: day } : {}), decidedBy: tsvList(recorded).map(p => targetId(p.split('#')[0])), src: ctx.src(CLEARED, r.line) });
  }

  const floor = (id: EntityId): number => {
    const letter = /^OD-([A-Z]?)/.exec(id)?.[1];
    return letter === undefined ? 0 : view.group?.leases[`OD-${letter}`]?.floor ?? 0;
  };
  const named = (e: Entity): readonly EntityId[] => (e.kind === 'record' ? (e as HistoryRecord).resolves : (e as Adr).concludes);
  const heads = [...records.filter(e => e.kind === 'record' && (e as HistoryRecord).fromFrontMatter), ...adrs.filter(e => e.kind === 'adr' && (e as Adr).fromFrontMatter)] as (HistoryRecord | Adr)[];
  const cleared = new Set(out.keys());
  const projectOf = (id: EntityId) => (vocab().decisionId.test(id) ? vocab().decisionProjects.get(/^OD-([A-Z]?)/.exec(id)![1]) : undefined);
  // of the project founded only: another project's number in `resolves` is a reference, dangling when nothing holds it
  const founding = new Set(heads.flatMap(e => (e.kind === 'record' && e.recordKind === 'founding' ? e.resolves.filter(id => e.project && projectOf(id) === e.project) : [])));
  const used = (id: EntityId) => Number(/(\d+)$/.exec(id)?.[1] ?? Infinity) <= floor(id) || founding.has(id);
  for (const e of heads) {
    for (const id of named(e)) {
      const project = projectOf(id);
      if (!project || !view.switched.has(project) || present.has(id) || cleared.has(id) || !used(id)) continue;
      const od = out.get(id) ?? { ...base(id, project), ...(e.day ? { decidedDay: e.day } : {}), decidedBy: [], ...(e.src ? { src: e.src } : {}) };
      if (e.kind === 'record') od.resolvedBy = [...(od.resolvedBy ?? []), e.id];
      out.set(id, od);
    }
  }
  return [...out.values()];
}
