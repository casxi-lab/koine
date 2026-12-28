// The figures of the overview's 合计 (koine/0.4/A01/T03 D1, D2). What is in hand, held up or could begin is counted off the
// columns of the progress board (./columns.ts), and what waits for the owner is the list of 待你决定 (./todo.ts): a figure
// here, the rows below it and the board are one count. What nothing says is left out, never 0. Pure.

import type { EntityId, ProjectId, StatusCounts, Version } from '../../shared/model.ts';
import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import type { Atlas } from '../data/atlas.ts';
import type { Card, Lane } from './columns.ts';
import { liveAtlas } from './live-atlas.ts';
import type { Since } from './sessions.ts';
import { eventsOf, pendingCloses, type BoardLive } from './steps.ts';
import { todosOf } from './todo.ts';

/** Task counts, and the versions they are of. */
export interface Counted { counts: StatusCounts; versions: EntityId[] }

export interface Totals {
  /** 当前版本完成: the tasks of the projects' current versions. */
  current: Counted;
  /** 总计完成: those of all their versions that have tasks; undefined where the file a phone begins with does not say it. */
  all?: Counted;
  /** 在做 is the two together: what goes on, whomever else it waits for, and what waits for the owner. */
  going: number;
  yours: number;
  /** 可开工. */
  start?: number;
  blocked: number;
  /** The projects that have blocked tasks, and how many each. */
  held: [ProjectId, number][];
  /** 待你决定: how many, and since when the one that has waited longest does, where that is known. */
  todos?: { count: number; since?: Since };
  /** 等核对的完成: the tasks with a tick or a close that is claimed and not judged. `cut`: the closes are not read, only the ticks are. */
  unchecked?: { count: number; cut?: boolean };
  /** 未处置的发现. */
  findings?: number;
}

/** What of a project is in hand: 在做. */
export const inHand = ({ columns }: Pick<Lane, 'columns'>): Card[] => [...columns.yours, ...columns.active];

/** Sum of task counts; missing ones (versions without tasks) add nothing. */
export const sumCounts = (all: readonly (StatusCounts | undefined)[]): StatusCounts =>
  all.reduce<StatusCounts>(
    (a, c) => (c ? {
      total: a.total + c.total, complete: a.complete + c.complete, inProgress: a.inProgress + c.inProgress,
      blocked: a.blocked + c.blocked, planned: a.planned + c.planned,
    } : a),
    { total: 0, complete: 0, inProgress: 0, blocked: 0, planned: 0 },
  );

/** The tasks of a version, by their numbers: one the bundle's plan does not have yet is one of them too. */
export const ofVersion = (version: Version, tasks: readonly EntityId[]): number => tasks.filter(t => t.startsWith(`${version.project}/${version.version}/`)).length;

/**
 * The counts of a version with its open tasks as the board has them: one that stopped waits for the owner there and is not
 * blocked, whatever its work state says, so that the bar of a card says no other number than the words beside it.
 */
export function countsNow(version: Version, lane: Lane | undefined): StatusCounts | undefined {
  const { counts } = version;
  if (!counts || !lane) return counts;
  const own = (cards: Card[]) => ofVersion(version, cards.map(c => c.task));
  const inProgress = own(inHand(lane)), blocked = own(lane.columns.blocked);
  return { total: counts.total, complete: counts.complete, inProgress, blocked, planned: Math.max(0, counts.total - counts.complete - inProgress - blocked) };
}

/**
 * What the card of a project says of its current version, in the words of the board, `[key, word, how many]`: with the ledger
 * together all its tasks. What can begin and what cannot yet the ledger alone tells. What the project has in hand or blocked of
 * another version stands apart. `counts`: `countsNow` of the same.
 */
export function cardCounts(version: Version, counts: StatusCounts, lane: Lane | undefined): [key: string, word: string, n: number][] {
  const own = (cards: Card[]) => ofVersion(version, cards.map(c => c.task)), others = (cards: Card[]) => cards.length - own(cards);
  const some = (key: string, word: string, n: number): [string, string, number][] => (n > 0 ? [[key, word, n]] : []);
  const start = lane ? own(lane.columns.start) : 0, idle = ofVersion(version, lane?.idle ?? []);
  return [
    ['done', '完成', counts.complete], ['progress', '在做', counts.inProgress], ['blocked', '阻塞', counts.blocked],
    ...(lane?.later ? [['start', '可开工', start], ['later', '还不能开工', Math.max(0, counts.planned - start - idle)]] as [string, string, number][] : []),
    ...some('idle', '等发现', idle),
    ...(lane ? [...some('other-progress', '别的版本在做', others(inHand(lane))), ...some('other-blocked', '别的版本阻塞', others(lane.columns.blocked))] : []),
  ];
}

/** `lanes`: columnsOf the same. `whole`: the atlas is the whole bundle, not what a phone begins with. */
export function totalsOf(atlas: Atlas, live: BoardLive, lanes: readonly Lane[], whole: boolean): Totals {
  const at = liveAtlas(atlas, live);
  const projects = ACTIVE_PROJECTS.flatMap(id => at.getAs(id, 'project') ?? []);
  const countsOf = (version: EntityId) => {
    const v = at.getAs(version, 'version');
    return v && countsNow(v, lanes.find(l => l.project === v.project));
  };
  const current = projects.flatMap(p => p.currentVersion ?? []);
  const sum = (versions: EntityId[]) => sumCounts(versions.map(countsOf));
  // Of a version that is not in that file only `others` tells, and not whether it has tasks.
  const all = projects.flatMap(p => p.versions).filter(v => !at.getAs(v, 'version') || !!at.getAs(v, 'version')!.counts?.total);
  const { others } = atlas.core;
  const of = (count: (l: Lane) => number) => lanes.reduce((n, l) => n + count(l), 0);
  const g = live.projection?.groups.main;
  const { mine } = todosOf(atlas, live);
  return {
    current: { counts: sum(current), versions: current },
    ...(whole || others ? { all: { counts: sumCounts([sum(all), whole ? undefined : others]), versions: all } } : {}),
    going: of(l => l.columns.active.length), yours: of(l => l.columns.yours.length), blocked: of(l => l.columns.blocked.length),
    held: lanes.flatMap((l): [ProjectId, number][] => (l.columns.blocked.length > 0 ? [[l.project, l.columns.blocked.length]] : [])),
    // Only the ledger tells what can begin, what the owner is to do, and what is claimed.
    ...(g ? {
      start: of(l => l.columns.start.length), todos: { count: mine.length, ...(mine[0]?.since ? { since: mine[0].since } : {}) },
      unchecked: uncheckedOf(live, g.tasks), findings: Object.values(g.findings).filter(f => f.state === 'OPEN').length,
    } : {}),
  };
}

type Tasks = NonNullable<BoardLive['projection']>['groups']['main']['tasks'];

/** A task counts once, whatever of it is claimed. A close stands in the last events alone, a tick in the projection. */
function uncheckedOf({ recent, projection }: BoardLive, tasks: Tasks): NonNullable<Totals['unchecked']> {
  const ticks = Object.keys(tasks).filter(id => !tasks[id].closed && tasks[id].pending.some(k => !tasks[id].checked.includes(k)));
  const count = new Set([...ticks, ...pendingCloses(eventsOf(recent))]).size;
  return { count, ...(!recent && projection!.seq > 0 ? { cut: true } : {}) };
}
