// The input of the active-slot function (atlas/shared/ledger/next.ts, activeSlots) for the extractor's
// check (koine/0.3/A03/T01 D2, inventory no 77 and 79; OD-D289 question 4: every project calls the
// function), from the ledger's events, for a switched project's stage. A project not switched gives the facts of its
// status page instead, which is the old reading of the page (old-reading/slots.ts pageSlots).

import { factsIndex, ledgerFacts, type FactsIndex } from '../shared/ledger/facts.ts';
import { activeSlots, type PlanStage, type Slots } from '../shared/ledger/next.ts';
import type { Group, LedgerEvent } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import { replayExport } from '../ledger/spec-json.ts';

/** The main group's projection of a run's events and the facts beside it: the same for every stage asked for, none of which changes them. */
const readings = new WeakMap<readonly LedgerEvent[], { spec: LedgerSpec; group: Group; index: FactsIndex }>();

/**
 * The active slots of a stage of a switched project, from the ledger's exported events (the main group's
 * projection and the facts beside it) and the plan's stage (its tasks and merged records).
 */
export function ledgerSlots(spec: LedgerSpec, plan: PlanStage, events: readonly LedgerEvent[]): Slots {
  let read = readings.get(events);
  if (read?.spec !== spec) readings.set(events, read = { spec, group: replayExport(spec, events).groups.main, index: factsIndex(spec, events) });
  return activeSlots(plan, ledgerFacts(spec, read.group, plan.project, read.index, plan.stage), spec);
}
