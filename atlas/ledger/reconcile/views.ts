// The views the reconciler, the import and the mirror judge a commit with, as one wiring: the plan
// view of koine/0.3/A03/T01 at each commit (ledger/plan.ts over atlas/shared/ledger/next.ts, on the
// ledger's projection then and its events) and the findings view (atlas/shared/ledger/findings.ts:
// the assignees the findings projection holds then; koine/0.3/A03/T01 batch 3, no 32). The ledger agent (ledger/agent/main.ts) and the
// periodic review (ledger/review/, koine/0.3/A05/T01 D4) both take them from here, so the review
// computes the claims again with what the agent computed them with.
//
// The plan is read for the stages the overview at the commit links and, with the effectivity table the
// commit is reconciled on (its first parent's, H1), for the stage of each of the table's rows
// (koine/0.3/A05/T10 D4, DD-381): the merge of an instantiation moves the overview to the new stage, and the
// records it carries of the old one, which the table still gives, are judged on the old one's plan.

import type { TableSpec } from '../../extractor/lib/spec.ts';
import type { IndexSource } from '../../shared/ledger/facts.ts';
import { findingView } from '../../shared/ledger/findings.ts';
import type { FindingView } from '../../shared/ledger/guards.ts';
import type { Projection } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { PlanSource } from '../plan.ts';
import type { CommitTable, ReconcilePlan } from './decide.ts';

export interface ReconcileViews {
  /** The plan view at a commit, on the ledger's projection then (after `planReady` read the commit). */
  planAt(commit: string, state: Projection, events?: IndexSource): ReconcilePlan;
  /** Read the plan at a commit (git, asynchronous); `table`: the effectivity table the commit is reconciled on, whose rows' stages are read too. */
  planReady(commit: string, table?: CommitTable): Promise<unknown>;
  /** The findings view on the ledger's projection then. */
  findingsAt(state: Projection): FindingView;
}

/** The project and stage of each row of an effectivity table. */
const rowStages = (table: CommitTable | undefined): [string, string][] => (table?.projects?.() ?? []).flatMap(p => {
  const stage = table!.stage(p);
  return stage === undefined ? [] : [[p, stage] as [string, string]];
});

/**
 * The views on a koine clone: `spec` is the ledger spec the events are judged in, `fallback` the
 * table spec a commit without one is read with (main's).
 */
export function reconcileViews(repo: string, spec: () => LedgerSpec, fallback: () => TableSpec | undefined): ReconcileViews {
  const plans = new PlanSource(repo, { fallback });
  return {
    planAt: (commit, state, events) => plans.view(spec(), commit, state, events),
    planReady: (commit, table) => plans.load(commit, rowStages(table)),
    findingsAt: state => findingView(state.groups.main),
  };
}
