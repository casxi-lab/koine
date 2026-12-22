// The decisions and findings of the stages a switched project left (koine/0.3/A04/T07 D2, 0.3's DD-378 and DD-461;
// docs/governance/metadata.md, 旧阶段的快照). The rendered page of the current stage lists that stage's alone, and the
// directories of the earlier stages are not read (OD-D285 question 1), so the documents and records that name a decision
// or finding of an earlier stage would name none.
//
// - They are defined from the events the export holds: the page the export would render of that stage
//   (ledger/import/render.ts: the rows imported at the cutover, what the ledger registered, changed, asked and answered;
//   记入 from the T57 of the stage read, which lists the project's decisions of every stage), read as a rendered page is
//   (sources/status.ts), so the entities have the values that page gave while it was read.
// - Only its two registers are taken: its other tables, and what the reading says of the page, are left out, as the page
//   of a stage the project left is not judged.
// - A decision or finding another page defines keeps that page's entity (a decision the ledger asked is on the current
//   stage's page too), but for a decision that page names in prose alone (sources/status.ts mergeDecision).
// - An entity's source is the event that registered it on the `ledger` branch: the `finding.open` or `decision.open` in
//   force, or the imported row (a decision answered without a question on file: its answer; one an imported intro decides
//   in prose: the intro).

import { factOf, genesisFacts } from '../../shared/ledger/genesis.ts';
import { PENDING_JOIN } from '../../shared/ledger/findings.ts';
import { seqLine } from '../../shared/ledger-refs.ts';
import { groupOfEvent } from '../../shared/ledger/projection.ts';
import { renderStatus } from '../../ledger/import/render.ts';
import { closedStages, ledgerSrc, pageForm, renderedPage, statusPagePath, type LedgerView } from '../lib/ledger-view.ts';
import { tableSpec } from '../lib/spec.ts';
import { mergeDecision, parseStatusPage, type FindingX, type OwnerDecisionX, type StatusPart } from './status.ts';

/** The registers of the stages the switched projects left, from the events of `view` (closedStages); `repo` the key of koine's repository. */
export function closedStageRegisters(view: LedgerView, repo: string): (OwnerDecisionX | FindingX)[] {
  const { spec, events, group } = view;
  const ts = tableSpec();
  const stages = closedStages(view);
  if (!spec || !events || !group || !ts || stages.length === 0) return [];
  const asked = new Map<string, number>();
  for (const ev of events) if (ev.type === 'decision.open' && groupOfEvent(spec, ev) === 'main') asked.set(ev.subject, ev.seq);
  const facts = genesisFacts(spec, events);
  const at = (seq: number | undefined) => {
    const l = seq === undefined ? undefined : seqLine(view.files, seq);
    return ledgerSrc(view, repo, l?.file ?? 'HEAD.json', l?.line);
  };
  return stages.flatMap(({ project, stage }) => {
    const now = view.switched.get(project);
    const recordedIn = (d: string) => now?.recordedIn?.get(d) ?? now?.prior?.recordedIn?.get(d);
    const text = pageForm(renderStatus({ spec, names: t => ts.names(t), recordedIn }, project, stage, events, group), project, stage);
    const page = parseStatusPage(text, ledgerSrc(view, repo, renderedPage(project, stage)), { project, stage, rendered: true, base: statusPagePath(project, stage) });
    const row = (fact: string, key: string) => factOf(facts, project, fact, key)?.seq;
    return [
      ...page.ownerDecisions.map((d): OwnerDecisionX => {
        const seq = Object.hasOwn(group.decisions, d.id) ? group.decisions[d.id].seq : undefined;
        return { ...d, src: at(asked.get(d.id) ?? row('decision.row', d.id) ?? seq ?? row('section.intro', 'open-decisions')), ledger: seq !== undefined ? { seq } : {} };
      }),
      ...page.findings.map((f): FindingX => {
        const p = group.findings[f.id];
        return { ...f, src: at(p?.registered), ledger: p ? { seq: p.seq, ...(p.pending.length > 0 ? { pending: p.pending.join(PENDING_JOIN) } : {}) } : {} };
      }),
    ];
  });
}

/** `status` with the decisions and findings of the stages the switched projects left that no page of it defines. */
export function withClosedStages(status: StatusPart, view: LedgerView, repo: string): StatusPart {
  const defined = new Set(status.entities.map(e => e.id));
  for (const e of closedStageRegisters(view, repo)) {
    if (defined.has(e.id)) {
      mergeDecision(status.entities, e);
      continue;
    }
    defined.add(e.id);
    status.entities.push(e);
  }
  return status;
}
