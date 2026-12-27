// The progress board (/board, koine/0.4/A01/T02 D1): for each project the tasks in hand and those that can begin, each in
// one of five columns, and which session works on it. Pure functions of the bundle and the live channel. A task in progress
// is its row of the overview (./board.ts), what waits for the owner is on the list of 待你决定 (./todo.ts), what can begin is
// the step nextSteps gives (./steps.ts), the sessions are those of the page of sessions (./sessions.ts): nothing is worked out
// a second time, and what no source says is left out.

import type { Day, EntityId, Md, ProjectId, Task, Time } from '../../shared/model.ts';
import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import { READING } from '../../shared/ledger/next.ts';
import type { TaskState } from '../../shared/ledger/projection.ts';
import type { Atlas } from '../data/atlas.ts';
import { dayOf } from '../lib/format.ts';
import { board, inOrder, whomNow, type Row } from './board.ts';
import { budgetOf, budgetText } from './budget.ts';
import { closingRecord } from './gate.ts';
import { promptsOn } from './prompts.ts';
import { sessionOn, sessionsOf, type SessionLine } from './sessions.ts';
import { lastEvent, stagesOf, timeOf, type BoardLive, type StageSteps } from './steps.ts';
import { todosOf } from './todo.ts';

/** The columns as the page has them, from left to right. */
export const COLUMNS = ['start', 'active', 'yours', 'blocked', 'done'] as const;
export type Column = (typeof COLUMNS)[number];

export interface Card extends Partial<Pick<Row, 'batch' | 'batches' | 'phase' | 'pulls' | 'unread' | 'waits' | 'on'>> {
  task: EntityId;
  number: string;
  title: Md;
  /** What of its budget is used, `PR 2/≤3`; of one that has not begun what there is. */
  budget?: string;
  /** Of a task that is done. */
  closedAt?: Time;
  session?: SessionLine;
}

export interface Lane {
  project: ProjectId;
  /** The stage it is at. */
  stage?: string;
  /** Whether the project is switched to the ledger. */
  switched: boolean;
  columns: Record<Column, Card[]>;
  /**
   * The tasks that have not begun and cannot begin yet: how many, and how many of those wait for an answer of the owner's.
   * Absent where the ledger is not read, which alone tells them from those that can.
   */
  later?: { count: number; asked: number; versions: EntityId[] };
}

/** A task and what is known of it. */
interface Reading { card: Card; is: Record<Column, boolean> }
/** What the tasks of a project are read for. `near`: the stage it is at, `koine/0.4/`. */
interface Place { project: ProjectId; near: string; today: Day }
/** The place of each task on the list of what waits for the owner, the longest first. */
type Turns = ReadonlyMap<EntityId, number>;

/**
 * The order the columns are tried in, by the table of D1 in the start record of the task
 * (progress/history/koine/2026-12-26-a01-t02-start.md): a task stands in the first that holds and in no other.
 */
const FIRST: readonly Column[] = ['done', 'yours', 'blocked', 'active', 'start'];
const columnOf = ({ is }: Reading): Column | undefined => FIRST.find(c => is[c]);

/** The lanes of the projects in progress, in their order; one with no card and nothing left to do has none. `now`: milliseconds. */
export function columnsOf(atlas: Atlas, live: BoardLive, now: number): Lane[] {
  const today = dayOf(new Date(now));
  const sessions = sessionsOf(atlas, live);
  const stages = stagesOf(atlas, live);
  const turns = new Map(todosOf(atlas, live).mine.flatMap((t, i) => t.tasks.map((id): [EntityId, number] => [id, i])).reverse());
  return ACTIVE_PROJECTS.flatMap((project): Lane[] => {
    const own = stages.filter(s => s.project === project);
    const switched = atlas.core.ledger?.switched.find(s => s.project === project);
    const stage = switched?.stage ?? atlas.getAs(atlas.getAs(project, 'project')?.currentVersion, 'version')?.version;
    const at: Place = { project, near: `${project}/${stage}/`, today };
    const readings = own.length > 0 ? ofLedger(atlas, live, at, own, turns) : ofBundle(atlas, live, at, turns);
    const columns: Lane['columns'] = { start: [], active: [], yours: [], blocked: [], done: [] };
    for (const r of inTurn(readings, turns)) {
      const column = columnOf(r);
      if (!column) continue;
      const session = column === 'done' ? undefined : sessionOn(sessions, r.card.task);
      // That nobody works on a task that has not begun is no news.
      const said = session && (column !== 'start' || session.kind === 'own');
      columns[column].push(said ? { ...r.card, session } : r.card);
    }
    // A reserved row that has nothing to do stands in no column either, and has begun.
    const rest = readings.filter(r => columnOf(r) === undefined && live.projection?.groups.main.tasks[r.card.task]?.start !== 'effective');
    if (rest.length === 0 && COLUMNS.every(c => columns[c].length === 0)) return [];
    const asks = (id: EntityId) => own.some(s => ['answer', 'authorize'].includes(s.next.tasks.get(id)?.step.kind ?? ''));
    const later = { count: rest.length, asked: rest.filter(r => asks(r.card.task)).length, versions: own.map(s => `${project}@${s.stage}`) };
    return [{ project, stage, switched: switched !== undefined, columns, ...(own.length > 0 ? { later } : {}) }];
  });
}

/**
 * The order within each column, over the queue's: those that wait for the owner by how long, as on the list of 待你决定 (one
 * he has paused himself is not on it, and last), those in progress whose checks failed first, those that are done by when, the last first.
 */
function inTurn(readings: readonly Reading[], turns: Turns): Reading[] {
  const turn = ({ card }: Reading) => turns.get(card.task) ?? Number.MAX_SAFE_INTEGER;
  const failed = ({ card }: Reading) => Number(!card.pulls?.some(p => p.ci.state === 'failed'));
  const by: Partial<Record<Column, (a: Reading, b: Reading) => number>> = {
    yours: (a, b) => turn(a) - turn(b), active: (a, b) => failed(a) - failed(b), done: (a, b) => Date.parse(b.card.closedAt!) - Date.parse(a.card.closedAt!),
  };
  return COLUMNS.flatMap(c => readings.filter(r => columnOf(r) === c).sort(by[c] ?? (() => 0)));
}

/** The tasks of a switched project, closed ones of today among them, that are neither closed before nor cancelled. */
function ofLedger(atlas: Atlas, live: BoardLive, at: Place, stages: readonly StageSteps[], turns: Turns): Reading[] {
  const { tasks } = live.projection!.groups.main;
  const rows = new Map(board(atlas, live).projects.get(at.project)?.rows?.map(r => [r.task, r]));
  const prompts = promptsOn(live);
  const reading = (id: EntityId, x: TaskState | undefined, s?: StageSteps, closedAt?: Time): Reading => {
    const row = rows.get(id), next = s?.next.tasks.get(id), asked = prompts.get(id)?.whom;
    const pending = !row && x?.start === 'pending';
    const budget = s && budgetOf(s, id);
    // Of one that has not begun there is nothing used to speak of, only what there is.
    const has = budget && (row || pending || budget.limit === undefined ? budget : { ...budget, used: undefined });
    return {
      card: {
        task: id, number: numberOf(id, at), title: atlas.getAs(id, 'task')?.title ?? id, ...(row ? ofRow(row) : !closedAt && asked ? { waits: asked } : {}),
        ...(pending ? { phase: '等开工记录合并' } : {}), ...(has ? { budget: budgetText(has) } : {}), closedAt,
      },
      is: {
        done: closedAt !== undefined, yours: (!!row && whomNow(row).you) || turns.has(id), blocked: !!row && (next?.slot.work ?? x?.work) === READING.work.blocked,
        active: !!row || pending, start: next?.step.kind === 'start' || next?.step.kind === 'start-reserved',
      },
    };
  };
  // Of every stage: the one before may have closed its last task today.
  const closed = Object.keys(tasks).filter(id => tasks[id].closed && id.startsWith(`${at.project}/`)).flatMap(id => {
    const when = closedAt(atlas, live, id);
    return when && dayOf(when) === at.today ? [reading(id, tasks[id], undefined, when)] : [];
  });
  // One the bundle's plan does not have yet is known by its events, as soon as its start is proposed.
  const unplanned = (s: StageSteps) => Object.keys(tasks).filter(id => id.startsWith(`${s.project}/${s.stage}/`) && !s.next.tasks.has(id) && tasks[id].start === 'pending');
  const open = stages.flatMap(s => [...new Set([...inOrder(s, tasks), ...unplanned(s)])].flatMap(id => {
    const next = s.next.tasks.get(id);
    return tasks[id]?.closed || next?.step.kind === 'cancelled' ? [] : [reading(id, tasks[id], s)];
  }));
  return [...closed, ...open];
}

/** When a task was closed: its closing record's merge, or, while the bundle does not have that record, the event that confirmed it. */
function closedAt(atlas: Atlas, live: BoardLive, id: EntityId): Time | undefined {
  const record = closingRecord(atlas, id);
  const event = lastEvent(live.recent, id, e => e.type === 'claim.confirm' && e.payload.claim === 'close');
  // A task that was opened again has an older record as well.
  return event && event.payload.record !== record?.id ? timeOf(live.recent, event.seq) : record?.addedAt;
}

/** What of a row the card has too. Its `at` is the phase's key, and whether it is the owner's the column says. */
function ofRow(row: Row): Partial<Card> {
  const { number, batch, batches, phase, pulls, unread } = row, { waits, on } = whomNow(row);
  return { number, batch, batches, phase, pulls, unread, waits, on };
}

/** The tasks of a project whose ledger is not read, by the work states of the bundle; which of the others can begin it does not say. */
function ofBundle(atlas: Atlas, live: BoardLive, at: Place, turns: Turns): Reading[] {
  const asked = atlas.ofKind('owner-decision').filter(d => d.state === 'open' && d.present);
  const prompts = promptsOn(live);
  const queue = (t: Task) => t.queue ?? Number.MAX_SAFE_INTEGER;
  return atlas.ofKind('task').filter(t => t.project === at.project).sort((a, b) => queue(a) - queue(b)).flatMap((t): Reading[] => {
    const when = closingRecord(atlas, t.id)?.addedAt;
    const done = !!when && dayOf(when) === at.today;
    if (!done && (t.work === 'COMPLETE' || t.work === 'CANCELLED')) return [];
    const blocked = t.work === 'BLOCKED' && !!t.started;
    const begun = t.work === 'IN PROGRESS' || blocked;
    const naming = begun ? asked.filter(d => d.tasks.includes(t.id)) : [];
    const waits = naming.length > 0 ? `你回答 ${naming.map(d => d.id).join('、')}` : done ? undefined : prompts.get(t.id)?.whom;
    return [{
      card: {
        task: t.id, number: numberOf(t.id, at), title: t.title,
        ...(waits ? { waits } : {}), ...(done ? { closedAt: when } : {}),
      },
      is: { done, yours: turns.has(t.id), blocked, active: begun, start: false },
    }];
  });
}

/** How many of the cards in one place are drawn until the reader asks for the others: of more than three in a cell of the table two; on a phone all, but of more than two that can begin one. */
export const firstOf = (column: Column, cards: number, phone: boolean): number => (phone ? (column === 'start' && cards > 2 ? 1 : cards) : cards > 3 ? 2 : cards);

/** As the overview has it: without the project, and without the stage the project is at. */
const numberOf = (id: EntityId, { project, near }: Place): string => id.slice(id.startsWith(near) ? near.length : project.length + 1);
