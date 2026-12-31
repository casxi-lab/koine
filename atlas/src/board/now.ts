// 现在在做的 on the overview (koine/0.4/A01/T03 D1, D2): a row for each task that stands in 进行中 or 等你 on the progress
// board (./columns.ts), with what the board does not say of it: the step its batch is at and since when, its place in the
// queue, what comes next, and where it stands on the page 待你决定. Pure. What no source says is left out: a step whose
// beginning is older than the last events has no time, and no other time stands in its place.

import type { EntityId, ProjectId, Time } from '../../shared/model.ts';
import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import { PHASES } from '../../shared/ledger/kinds.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { Atlas } from '../data/atlas.ts';
import { board, spaced } from './board.ts';
import type { Card, Lane } from './columns.ts';
import { pausedOn } from './launcher.ts';
import { lastEvent, stagesOf, timeOf, type BoardLive } from './steps.ts';
import { taskBoard } from './task.ts';
import { stopOf, textOf, todoHref, todosOf } from './todo.ts';

export interface NowRow {
  project: ProjectId;
  card: Card;
  /** It stands in 等你. */
  you: boolean;
  /** Which of the 8 steps its batch is at. */
  step?: number;
  /** Since when it stands where it does. */
  since?: Time;
  /** Its place in the queue of its stage. */
  queue?: number;
  /** What comes next, or until what it stands still. */
  next?: string;
  /** Where the page 待你决定 has it. */
  href?: string;
}

export interface Now {
  rows: NowRow[];
  /** The projects with nothing in hand, and how many tasks each could begin, where the ledger says it. */
  idle: { project: ProjectId; start?: number }[];
}

/** What comes after each step of a batch. Of `ready` and `recording` the words hold for a batch without code of its own too, whose record is what is merged. */
export const AFTER: Readonly<Record<(typeof PHASES)[number], string>> = {
  opened: '开始写这一批',
  implementing: '写完交审查',
  review: '审完照意见改',
  fixing: '改完交核对',
  verifying: '核对完准备合并',
  'awaiting-owner': '你批准后合并',
  ready: '合并这一批',
  recording: '记录生效后这一批做完',
};

/** `lanes`: columnsOf the same. */
export function nowOf(atlas: Atlas, live: BoardLive, lanes: readonly Lane[]): Now {
  const { mine } = todosOf(atlas, live);
  const rows = lanes.flatMap(({ project, columns }) => (['yours', 'active'] as const).flatMap(column => columns[column].map((card): NowRow => {
    const id = card.task, at = phaseOf(atlas, live, id), step = PHASES.findIndex(p => p === at) + 1;
    const since = sinceOf(live, id, at), queue = atlas.getAs(id, 'task')?.queue, next = nextText(atlas, live, id), todo = mine.find(t => t.tasks.includes(id));
    return {
      project, card, you: column === 'yours', ...(step > 0 ? { step } : {}), ...(since ? { since } : {}), ...(queue === undefined ? {} : { queue }),
      ...(next ? { next } : {}), ...(todo ? { href: todoHref(todo.ref) } : {}),
    };
  })));
  const read = (p: ProjectId) => !!live.projection && !!atlas.core.ledger?.switched.some(s => s.project === p);
  return {
    rows,
    idle: ACTIVE_PROJECTS.filter(p => !rows.some(r => r.project === p)).map(project => ({
      project, ...(read(project) ? { start: lanes.find(l => l.project === project)?.columns.start.length ?? 0 } : {}),
    })),
  };
}

/** The phase of its batch in flight, by its row on the board. */
const phaseOf = (atlas: Atlas, live: BoardLive, id: EntityId): string | undefined =>
  board(atlas, live).projects.get(id.split('/')[0])?.rows?.find(r => r.task === id)?.at;

/** When what it is at now began: its step, its stop, its pause, or the claim of its start. */
function sinceOf(live: BoardLive, id: EntityId, at: string | undefined): Time | undefined {
  const x = live.projection?.groups.main.tasks[id];
  if (!x) return undefined;
  const last = (test: (e: LedgerEvent) => boolean) => lastEvent(live.recent, id, test);
  if (x.paused || x.stopped) return timeOf(live.recent, last(e => e.type === (x.paused ? 'task.pause' : 'task.stop'))?.seq);
  if (at === undefined) return x.start === 'pending' ? timeOf(live.recent, last(e => e.type === 'claim.propose' && e.payload.claim === 'start')?.seq) : undefined;
  // One phase may have two events: the agents were sent out, and they answered. It began with the first.
  const phase = (e: LedgerEvent) => (e.type === 'batch.open' ? 'opened' : e.type === 'batch.phase' ? e.payload.phase : undefined);
  const began = last(e => phase(e) === at && e.payload.edge !== 'back'), before = last(e => phase(e) !== undefined && phase(e) !== at);
  return began && began.seq > (before?.seq ?? 0) ? timeOf(live.recent, began.seq) : undefined;
}

/**
 * What comes next for a task in hand, or until what it stands still: a stop and a wait by what they say themselves, a batch
 * in flight by its step, but for one that is to stop or whose close is claimed, else what the next step is. undefined: neither the ledger nor the plan says it.
 */
export function nextText(atlas: Atlas, live: BoardLive, id: EntityId): string | undefined {
  const x = live.projection?.groups.main.tasks[id];
  if (!x) return undefined;
  if (x.paused || pausedOn(live).includes(id)) return '等你让它继续';
  const until = x.stopped ? textOf(stopOf(live, id)?.payload.until) : x.wait?.until;
  if (until && until !== '—') return `等到${spaced(until)}`;
  if (x.stopped) return '等你处置';
  const at = phaseOf(atlas, live, id), step = stagesOf(atlas, live).flatMap(s => s.next.tasks.get(id) ?? [])[0]?.step;
  if (at !== undefined && step?.kind !== 'write-stop' && step?.kind !== 'close-pending') return AFTER[at as keyof typeof AFTER];
  return taskBoard(atlas, live, id)?.next.text;
}
