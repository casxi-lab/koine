// The findings projection read (koine/0.3/A03/T01 no 32, 33; DD-213): the rows of T61 (台账快照：发现) a
// project's findings give, which the export writes as `findings.tsv` (ledger/export/snapshot.ts,
// through its `findings`), and the findings view the guard of a disposition reads (guards.ts,
// dispositionGuard; the reconciler's `findingsAt`). Both read the projection's group (projection.ts,
// `findings`), the one copy the server keeps alike (atlas/deploy/atlas_server/ledger.py), so the
// judgement is in one place (ADR-0076 decision 4).

import type { FindingView } from './guards.ts';
import { ownerOf, type Group } from './projection.ts';
import type { LedgerSpec } from './spec.ts';

/** A T61 row: column → cell (lists as arrays; `to_id` keeps `-` for a project that has not received it). */
export type FindingRow = Readonly<Record<string, string | number | null | readonly string[]>>;

/** The pending dispositions of a finding in T61's one text cell (`<key> <record>`, joined by `；`). */
export const PENDING_JOIN = '；';

/** The T61 rows of a project's findings in `g` (all its stages, ADR-0082 decision 9), in no particular order (the export sorts them). */
export function findingRows(spec: LedgerSpec, g: Group, project: string): FindingRow[] {
  const rows: FindingRow[] = [];
  for (const [id, f] of Object.entries(g.findings)) {
    if (ownerOf(spec, id) !== project) continue;
    rows.push({
      id, stage: f.stage, date: f.date, severity: f.severity, state: f.state, origin: f.origin, assignees: f.assignees,
      to_project: f.to_project, to_id: f.to_id, from_id: f.from_id, pending: f.pending.join(PENDING_JOIN), text: f.text,
      suggestion: f.suggestion, seq: f.seq,
    });
  }
  return rows;
}

/**
 * The findings view on a group (the main group of the ledger before a commit, for the reconciler):
 * a finding's assignees; null for a finding the ledger does not hold (the guard refuses its disposition,
 * `no-such-finding`: after a cutover every finding of the project is in the ledger, imported or
 * registered; koine/0.3/A05/T04 D3). Never undefined, which says a view is not wired.
 */
export function findingView(g: Group): FindingView {
  return { assignees: id => (Object.hasOwn(g.findings, id) ? g.findings[id].assignees : null) };
}
