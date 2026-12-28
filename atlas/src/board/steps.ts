// The next steps of the switched projects' stages: the bundle's plan and the ledger's projection given to nextSteps
// (shared/ledger/next.ts), whose rules are the only ones; and what the last events (LiveState.recent) add, which is
// when something happened and which claims are pending. Pure; kept per projection, for one answer of the server gives
// several readers (the cards, the rows, the project's figures) the same.

import { scanRefs } from '../../shared/ids.ts';
import type { EntityId, ProjectId } from '../../shared/model.ts';
import { ledgerFacts } from '../../shared/ledger/facts.ts';
import { nextSteps, type LedgerFacts, type NextResult, type PlanStage, type TaskFacts } from '../../shared/ledger/next.ts';
import { groupOf, type Group, type LedgerEvent, type Projection, type TaskState } from '../../shared/ledger/projection.ts';
import type { Atlas } from '../data/atlas.ts';
import type { LiveState } from '../data/live.ts';
import { planOf } from './plan.ts';

/** What of the live channel the board reads. */
export type BoardLive = Pick<LiveState, 'phase' | 'heard' | 'projection' | 'spec' | 'recent' | 'topics'>;

export interface StageSteps {
  project: ProjectId;
  stage: string;
  /** The stage the project is at, not an earlier one that still has a task in progress. */
  current: boolean;
  plan: PlanStage;
  /** What `next` was worked out from, the claims the last events tell included. */
  facts: LedgerFacts;
  next: NextResult;
}

/**
 * A task in progress, whatever holds it up: started and not closed. The start of a task with a single record stays
 * pending until that record closes it, and its batch is opened meanwhile (ADR-0083 decision 4): there the open batch
 * says that it has begun.
 */
export const inProgress = (x: TaskState): boolean => !x.closed && (x.start === 'effective' || (x.start === 'pending' && x.batch !== null));

const stageOf = (task: string) => task.split('/').slice(0, 2).join('/');

const cache = new WeakMap<Projection, { atlas: Atlas; recent: LiveState['recent']; steps: StageSteps[] }>();

/** The stages of the switched projects that have something to do, each with its next steps; none without a projection. */
export function stagesOf(atlas: Atlas, live: BoardLive): StageSteps[] {
  const { projection, spec, recent } = live;
  if (!projection || !spec) return [];
  const held = cache.get(projection);
  if (held && held.atlas === atlas && held.recent === recent) return held.steps;
  const g = projection.groups.main;
  const begun = new Set(Object.keys(g.tasks).filter(id => inProgress(g.tasks[id])).map(stageOf));
  const closing = pendingCloses(eventsOf(recent));
  const naming = decisionsNaming(atlas, g);
  const steps = (atlas.core.ledger?.switched ?? []).flatMap(({ project, stage }) => {
    const stages = new Set([stage, ...[...begun].filter(s => s.startsWith(`${project}/`)).map(s => s.slice(project.length + 1))]);
    return [...stages].map((s): StageSteps => {
      const plan = planOf(atlas, project, s);
      const facts = ledgerFacts(spec, g, project, undefined, s);
      const task = (id: string): TaskFacts | undefined => {
        const x = facts.task(id);
        return x && closing.has(id) ? { ...x, claims: ['close'] } : x;
      };
      // Read once at most: the facts work it out each time, over every finding, and the rules ask for each reserved row.
      let findings: LedgerFacts['findings'] | undefined;
      const { slots, notices, merged } = facts;
      // The tasks of an open decision are those every page has it hold up: where it was opened without them, its row of the bundle names them.
      const decisions = facts.decisions?.map(d => (d.open ? { ...d, tasks: [...naming.keys()].filter(t => naming.get(t)!.includes(d.id)) } : d));
      const read: LedgerFacts = { task, slots, decisions, notices, merged, get findings() { return (findings ??= facts.findings); } };
      const next = nextSteps(plan, read, spec);
      // Whether the close is claimed already only the last events tell: without them no task is said to be one to close.
      if (!recent) for (const [id, n] of next.tasks) if (n.step.kind === 'close') next.tasks.set(id, { ...n, step: { kind: 'none' } });
      return { project, stage: s, current: s === stage, plan, facts: read, next };
    });
  });
  cache.set(projection, { atlas, recent, steps });
  return steps;
}

/** The tasks whose close is claimed and not yet judged. The projection does not keep it, so without this a task whose closing record waits for its merge would read as one to close. */
export function pendingCloses(events: readonly LedgerEvent[]): Set<string> {
  const out = new Set<string>();
  for (const e of events) {
    if (e.payload.claim !== 'close') continue;
    if (e.type === 'claim.propose') out.add(e.subject);
    else out.delete(e.subject);
  }
  return out;
}

const mains = new WeakMap<object, readonly LedgerEvent[]>();

/** The recent events of the group whose tasks the board shows; what a project in shadow mode tries is none of them. */
export function eventsOf(recent: LiveState['recent']): readonly LedgerEvent[] {
  if (!recent) return [];
  let events = mains.get(recent);
  if (!events) mains.set(recent, (events = recent.events.filter(e => groupOf(e.mode) === 'main')));
  return events;
}

const bySubject = new WeakMap<object, Map<string, LedgerEvent[]>>();

/** The last of the recent events of `subject` that `test` accepts. */
export function lastEvent(recent: LiveState['recent'], subject: string, test: (e: LedgerEvent) => boolean = () => true): LedgerEvent | undefined {
  if (!recent) return undefined;
  let all = bySubject.get(recent);
  if (!all) {
    bySubject.set(recent, (all = new Map()));
    for (const e of eventsOf(recent)) all.set(e.subject, [...(all.get(e.subject) ?? []), e]);
  }
  return all.get(subject)?.findLast(test);
}

/** When the event `seq` happened, where it is one of the recent ones. */
export function timeOf(recent: LiveState['recent'], seq: number | undefined): string | undefined {
  const at = recent && seq !== undefined ? recent.events[seq - recent.after - 1]?.at : undefined;
  return typeof at === 'string' ? at : undefined;
}

/** The project whose prefix a decision's number has. */
export const projectOf = (live: Pick<BoardLive, 'spec'>, decision: string): string | undefined => live.spec?.prefixes[decision.replace(/\d+$/, '')];

/** Whether this site takes the owner's commands: the server of one that does not has no such topic (deploy/atlas_server/commands.py), and the page 命令 can sign nothing. */
export const takesCommands = (live: Pick<BoardLive, 'topics'>): boolean => live.topics.commands !== undefined;

/** The decisions the `on` of a wait names. */
export const decisionsOn = ({ wait }: TaskState): string[] => (wait?.on ? scanRefs(wait.on).filter(r => r.kind === 'owner-decision').map(r => r.id) : []);

/** The tasks a decision names: in the ledger, or where it names none there, in the bundle. */
export const namedBy = (atlas: Atlas, g: Group, id: string): EntityId[] =>
  (g.decisions[id].tasks.length > 0 ? g.decisions[id].tasks : atlas.getAs(id, 'owner-decision')?.tasks ?? []);

/**
 * The open decisions that hold up each task: those that name it, and those its own wait for the owner names. Whom a task,
 * its session and its pull request wait for, and which tasks a question holds up, are all read from this one map.
 */
export function decisionsNaming(atlas: Atlas, g: Group): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const waiting = Object.entries(g.tasks).filter(([, x]) => x.wait?.reason === 'owner-decision').map(([t, x]) => [t, decisionsOn(x)] as const);
  for (const [id, d] of Object.entries(g.decisions)) {
    if (d.state !== 'open') continue;
    const held = new Set([...namedBy(atlas, g, id), ...waiting.filter(([, on]) => on.includes(id)).map(([t]) => t)]);
    for (const t of held) out.set(t, [...(out.get(t) ?? []), id]);
  }
  return out;
}
