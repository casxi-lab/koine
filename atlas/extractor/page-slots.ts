// The input of the active-slot function (atlas/shared/ledger/next.ts, activeSlots) for the extractor's
// check (koine/0.3/A03/T01 D2, inventory no 77 and 79; OD-D289 question 4: every project calls the
// function). A project not switched to the ledger gives the facts of its status page, converted here;
// a switched one gives the ledger's, read from the export (ledgerSlots; koine/0.3/A05/T02 D3 wires the
// export into the extractor, samples stand for it until then).
//
// The conversion is the old reading of the status page (sealed by koine/0.3/A02/T01; it reads the
// status row's work state, and in its note koine's two wait words and TS-18, as the extractor always
// did; the function itself reads neither):
// - COMPLETE: closed; PLANNED: not started;
// - IN PROGRESS: started, and not yet yielded: its batch counts as in flight, so outside the first N it
//   stays listed until the page says BLOCKED (TS-18); in koine (PROJECT_RULES.noteWaits of
//   extractor/lib/projects.ts), a note that says 纯等待负责人决定 or
//   决定后收尾 is the wait `owner-decision` or `after-decision` (the first such task of the queue is the
//   one passed over: the page gives no time of arrival);
// - BLOCKED: started; runnable when the note says only TS-18 (not 负责人暂停, TS-07, TS-11 or 停止条件),
//   else stopped (a pause when the note says 负责人暂停);
// - a reserved row is runnable when an OPEN finding of its stage names it (`reservedRunnable`).

import { ruleHas } from './lib/projects.ts';
import { factsIndex, ledgerFacts } from '../shared/ledger/facts.ts';
import { activeSlots, type LedgerFacts, type PlanStage, type PlanTask, type Slots, type TaskFacts } from '../shared/ledger/next.ts';
import { replay, type LedgerEvent } from '../shared/ledger/projection.ts';
import type { LedgerSpec } from '../shared/ledger/spec.ts';
import type { EntityId, Work } from '../shared/model.ts';

/** A task of a stage as the status page and the plan give it. */
export interface PageTask {
  id: EntityId;
  queue?: number;
  work: Work;
  note?: string;
  deps: EntityId[];
  /** A reserved row (Task.reserved). */
  reserved?: unknown;
}

/**
 * A decision task passed over: its status note says one of these (TS-17, koine's cell, before the cutover), in the
 * projects of PROJECT_RULES.noteWaits.
 */
const NOTE_WAITS: readonly [RegExp, string][] = [[/纯等待负责人决定/, 'owner-decision'], [/决定后收尾/, 'after-decision']];

/** BLOCKED only because the task is outside the active slots (TS-18), not by a stop condition or a pause. */
function blockedOnlyBySlot(note: string | undefined): boolean {
  if (!note) return false;
  return /TS-18/.test(note) && !/(负责人暂停|TS-07|TS-11|停止条件)/.test(note);
}

const base = (o: Partial<TaskFacts>): TaskFacts => ({
  start: 'none', batch: null, phase: null, round: null, wait: null, slot: null, stopped: false, paused: false, closed: false,
  work: 'PLANNED', checked: [], pending: [], ...o,
});

/** A task's facts from its status row (work state and note). */
export function pageFacts(project: string, work: Work | undefined, note: string | undefined): TaskFacts | undefined {
  switch (work) {
    case 'COMPLETE':
      return base({ start: 'effective', closed: true, work: 'COMPLETE' });
    case 'IN PROGRESS': {
      const w = ruleHas('noteWaits', project) ? NOTE_WAITS.find(([re]) => re.test(note ?? '')) : undefined;
      return base({ start: 'effective', work: 'IN PROGRESS', inFlight: true, ...(w ? { wait: { reason: w[1], criteria: [], on: null, until: null } } : {}) });
    }
    case 'BLOCKED':
      if (blockedOnlyBySlot(note)) return base({ start: 'effective', work: 'IN PROGRESS', inFlight: false });
      return /负责人暂停/.test(note ?? '') ? base({ start: 'effective', paused: true, work: 'BLOCKED' }) : base({ start: 'effective', stopped: true, work: 'BLOCKED' });
    case 'PLANNED':
      return base({});
    default:
      return undefined;
  }
}

/**
 * The active slots of a stage of a project not switched, from its status page: the tasks of the stage
 * (cancelled ones left out) with their status rows, the work state of the other tasks (`workOf`, for
 * dependencies outside the stage), N and which reserved rows an OPEN finding names.
 */
export function pageSlots(
  project: string, stage: string, tasks: readonly PageTask[], workOf: (id: EntityId) => Work | undefined,
  opts: { slots: number; reservedRunnable?: (id: EntityId) => boolean },
): Slots {
  const own = new Map(tasks.map(t => [t.id, t]));
  const plan: PlanStage = {
    project, stage, records: [],
    tasks: tasks.map((t): PlanTask => ({ id: t.id, ...(t.queue !== undefined ? { queue: t.queue } : {}), deps: t.deps, criteria: [], ...(t.reserved !== undefined ? { reserved: true } : {}) })),
  };
  const facts: LedgerFacts = {
    task: id => (own.has(id) ? pageFacts(project, own.get(id)!.work, own.get(id)!.note) : pageFacts(project, workOf(id), undefined)),
    slots: opts.slots,
    findings: tasks.filter(t => t.reserved !== undefined && (opts.reservedRunnable?.(t.id) ?? false)).map(t => ({ id: `page:${t.id}`, open: true, assignees: [t.id] })),
  };
  return activeSlots(plan, facts);
}

/**
 * The active slots of a stage of a switched project, from the ledger's exported events (the main group's
 * projection and the facts beside it) and the plan's stage (its tasks and merged records).
 */
export function ledgerSlots(spec: LedgerSpec, plan: PlanStage, events: readonly LedgerEvent[]): Slots {
  return activeSlots(plan, ledgerFacts(spec, replay(spec, events).groups.main, plan.project, factsIndex(spec, events), plan.stage), spec);
}
