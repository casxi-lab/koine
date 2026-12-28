// What the board and the overview show of a bundle and of what the live channel holds, as plain values: the same for
// docs/board.json as for core.json, and for the board's part of the ledger as for the whole (koine/0.4/A01/T02 D4).

import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import type { Core } from '../../shared/model.ts';
import { alertsOf } from '../../src/board/alerts.ts';
import { board } from '../../src/board/board.ts';
import { columnsOf } from '../../src/board/columns.ts';
import { liveAtlas } from '../../src/board/live-atlas.ts';
import { nowOf } from '../../src/board/now.ts';
import { stagesOf, type BoardLive } from '../../src/board/steps.ts';
import { detailOf } from '../../src/board/todo-detail.ts';
import { todosOf } from '../../src/board/todo.ts';
import { totalsOf } from '../../src/board/totals.ts';
import { buildAtlas } from '../../src/data/atlas.ts';

export function shown(core: Core, live: BoardLive, now: number) {
  const atlas = buildAtlas(core), then = liveAtlas(atlas, live);
  const { asks, projects } = board(atlas, live), todos = todosOf(atlas, live), columns = columnsOf(atlas, live, now);
  // Only the file a phone begins with has `others`. Which versions the total is of is not all in it, the count is.
  const { all, ...totals } = totalsOf(atlas, live, columns, core.others === undefined);
  return {
    asks, projects: [...projects], todos, behind: todos.mine.map(t => detailOf(atlas, live, t, true)), columns, alerts: alertsOf(atlas, live, null, now),
    totals: { ...totals, all: all?.counts }, now: nowOf(atlas, live, columns),
    steps: stagesOf(atlas, live).map(s => [s.project, s.stage, s.next.gate, [...s.next.tasks].sort(([a], [b]) => (a < b ? -1 : 1))]),
    progress: ACTIVE_PROJECTS.map(p => [p, then.getAs(then.getAs(p, 'project')?.currentVersion, 'version')?.counts]),
  };
}
