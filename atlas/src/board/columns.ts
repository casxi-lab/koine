// The progress board (/board, koine/0.4/A01/T02 D1): for each project the tasks in hand and those that can begin, each in
// one of five columns, and which session works on it. Pure functions of the bundle and the live channel. A task in progress
// is its row of the overview (./board.ts), what can begin is the step nextSteps gives (./steps.ts), the sessions are those
// of the page of sessions (./sessions.ts): nothing is worked out a second time, and what no source says is left out.

import type { Day, EntityId, Md, ProjectId, Task, Time } from '../../shared/model.ts';
import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import { READING, type TaskNext } from '../../shared/ledger/next.ts';
import type { TaskState } from '../../shared/ledger/projection.ts';
import { readSessionName } from '../../shared/session-names.ts';
import type { Atlas } from '../data/atlas.ts';
import { dayOf } from '../lib/format.ts';
import { board, inOrder, type Row } from './board.ts';
import { closingRecord } from './gate.ts';
import { sessionsOf, type SessionRow, type SessionsView } from './sessions.ts';
import { decisionsNaming, lastEvent, stagesOf, timeOf, type BoardLive, type StageSteps } from './steps.ts';

/** The columns as the page has them, from left to right. */
export const COLUMNS = ['start', 'active', 'yours', 'blocked', 'done'] as const;
export type Column = (typeof COLUMNS)[number];

/** Who works on a task, by the names of the sessions the Mac reports; an event of the ledger does not say it. */
export interface SessionLine {
  /** `own`: a session whose name has the task. `none`: all were read, and none has. `unread`: it is not known. */
  kind: 'own' | 'none' | 'unread';
  /** Of `none` the session that leads the project's stage, where there is one. */
  session?: { name: string; account: string; status: SessionRow['status']; href?: string };
  /** How many more have the task in their name. */
  more: number;
  /** When the Mac reported last, once it no longer does. */
  last?: Time;
}

export interface Card extends Partial<Pick<Row, 'batch' | 'batches' | 'phase' | 'pulls' | 'unread' | 'waits' | 'on'>> {
  task: EntityId;
  number: string;
  title: Md;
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

/** A task and what is known of it. `since`: of two that wait for the owner, the smaller has waited longer. */
interface Reading { card: Card; is: Record<Column, boolean>; since: number }
/** What the tasks of a project are read for. `near`: the stage it is at, `koine/0.4/`. */
interface Place { project: ProjectId; near: string; today: Day }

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
  return ACTIVE_PROJECTS.flatMap((project): Lane[] => {
    const own = stages.filter(s => s.project === project);
    const switched = atlas.core.ledger?.switched.find(s => s.project === project);
    const stage = switched?.stage ?? atlas.getAs(atlas.getAs(project, 'project')?.currentVersion, 'version')?.version;
    const at: Place = { project, near: `${project}/${stage}/`, today };
    const readings = own.length > 0 ? ofLedger(atlas, live, at, own) : ofBundle(atlas, at);
    const columns: Lane['columns'] = { start: [], active: [], yours: [], blocked: [], done: [] };
    for (const r of inTurn(readings)) {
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
 * The order within each column, over the queue's: those that wait for the owner by how long, those in progress whose
 * checks failed first, those that are done by when, the last first.
 */
function inTurn(readings: readonly Reading[]): Reading[] {
  const failed = ({ card }: Reading) => Number(!card.pulls?.some(p => p.ci.state === 'failed'));
  const by: Partial<Record<Column, (a: Reading, b: Reading) => number>> = {
    yours: (a, b) => a.since - b.since, active: (a, b) => failed(a) - failed(b), done: (a, b) => Date.parse(b.card.closedAt!) - Date.parse(a.card.closedAt!),
  };
  return COLUMNS.flatMap(c => readings.filter(r => columnOf(r) === c).sort(by[c] ?? (() => 0)));
}

/** The tasks of a switched project, closed ones of today among them, that are neither closed before nor cancelled. */
function ofLedger(atlas: Atlas, live: BoardLive, at: Place, stages: readonly StageSteps[]): Reading[] {
  const { tasks } = live.projection!.groups.main;
  const { asks, projects } = board(atlas, live);
  const naming = decisionsNaming(atlas, live.projection!.groups.main);
  const rows = new Map(projects.get(at.project)?.rows?.map(r => [r.task, r]));
  const reading = (id: EntityId, x: TaskState | undefined, next?: TaskNext, closedAt?: Time): Reading => {
    const row = rows.get(id);
    const waited = asks.filter(a => a.id === id || naming.get(id)?.includes(a.id)).flatMap(a => a.source.ledger?.seq ?? []);
    const pending = !row && x?.start === 'pending';
    return {
      card: { task: id, number: numberOf(id, at), title: atlas.getAs(id, 'task')?.title ?? id, ...(row ? ofRow(row) : {}), ...(pending ? { phase: '等开工记录合并' } : {}), closedAt },
      is: {
        done: closedAt !== undefined, yours: !!row?.you, blocked: !!row && (next?.slot.work ?? x?.work) === READING.work.blocked,
        active: !!row || pending, start: next?.step.kind === 'start' || next?.step.kind === 'start-reserved',
      },
      since: waited.length > 0 ? Math.min(...waited) : x?.seq ?? 0,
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
    return tasks[id]?.closed || next?.step.kind === 'cancelled' ? [] : [reading(id, tasks[id], next)];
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
const ofRow = ({ number, batch, batches, phase, pulls, unread, waits, on }: Row) => ({ number, batch, batches, phase, pulls, unread, waits, on });

/** The tasks of a project whose ledger is not read, by the work states of the bundle; which of the others can begin it does not say. */
function ofBundle(atlas: Atlas, at: Place): Reading[] {
  const asked = atlas.ofKind('owner-decision').filter(d => d.state === 'open' && d.present);
  const queue = (t: Task) => t.queue ?? Number.MAX_SAFE_INTEGER;
  return atlas.ofKind('task').filter(t => t.project === at.project).sort((a, b) => queue(a) - queue(b)).flatMap((t): Reading[] => {
    const when = closingRecord(atlas, t.id)?.addedAt;
    const done = !!when && dayOf(when) === at.today;
    if (!done && (t.work === 'COMPLETE' || t.work === 'CANCELLED')) return [];
    const blocked = t.work === 'BLOCKED' && !!t.started;
    const begun = t.work === 'IN PROGRESS' || blocked;
    const naming = begun ? asked.filter(d => d.tasks.includes(t.id)) : [];
    return [{
      card: {
        task: t.id, number: numberOf(t.id, at), title: t.title,
        ...(naming.length > 0 ? { waits: `你回答 ${naming.map(d => d.id).join('、')}` } : {}), ...(done ? { closedAt: when } : {}),
      },
      is: { done, yours: naming.length > 0, blocked, active: begun, start: false },
      since: Math.min(...naming.map(d => Date.parse(d.addedIn?.t ?? '') || Number.MAX_SAFE_INTEGER)),
    }];
  });
}

/** As the overview has it: without the project, and without the stage the project is at. */
const numberOf = (id: EntityId, { project, near }: Place): string => id.slice(id.startsWith(near) ? near.length : project.length + 1);

/** Which session works on a task. While one account could not be read, a session of the task may be there. */
export function sessionOn(view: SessionsView, task: EntityId): SessionLine {
  const all = [...view.yours, ...view.others];
  const busiest = (rows: SessionRow[]) => rows.sort((a, b) => Number(b.status === '忙') - Number(a.status === '忙'));
  const lineOf = ({ name, title, account, status, href }: SessionRow) => ({ name: name ?? title, account, status, ...(href ? { href } : {}) });
  const last = view.silent ? { last: view.silent } : {};
  const own = busiest(all.filter(r => r.task === task));
  if (own.length > 0) return { kind: 'own', session: lineOf(own[0]), more: own.length - 1, ...last };
  if (view.missing !== undefined || view.unread.length > 0) return { kind: 'unread', more: 0 };
  const [project, stage] = task.split('/');
  const lead = busiest(all.filter(r => r.leads && r.project === project && readSessionName(r.name ?? r.title, ACTIVE_PROJECTS)?.stage === stage))[0];
  return { kind: 'none', ...(lead ? { session: lineOf(lead) } : {}), more: 0, ...last };
}
