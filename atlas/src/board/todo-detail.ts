// What is behind one thing of 待你决定 (./todo.ts), worked out when the reader opens it (koine/0.4/A01/T03 D3): the choices, the
// facts of the ledger it rests on, the pull requests with their review, and what has to hold before the task's next step.
// Each fact names its source, and what the last events no longer have is said to be so.

import type { EntityId } from '../../shared/model.ts';
import type { Atlas } from '../data/atlas.ts';
import { board, phaseText, type Source } from './board.ts';
import type { PullLine } from './github.ts';
import { openPulls, type Cell } from './pulls.ts';
import { lastEvent, type BoardLive } from './steps.ts';
import { taskBoard, type ConditionLine } from './task.ts';
import { stopOf, textOf, UNREAD, type Todo } from './todo.ts';

/** One fact a thing rests on. `to`: the entities it names. */
export interface Basis { label: string; text?: string; to?: EntityId[]; source?: Source }
export interface TodoPull { pull: PullLine; review: Cell[] }

export interface TodoDetail {
  /** The choices of a decision; null: the event that has them was not read. Absent for what is no decision. */
  options?: string[] | null;
  basis: Basis[];
  /** The open pull requests of its tasks; `noPulls`: why there is none. Neither for what is about no task. */
  pulls: TodoPull[];
  noPulls?: string;
  /**
   * Of a merge to approve and of a stopped task what has to hold before the next step of `of`, as its page has it; absent where
   * the page holds too little to work it out. An answer, or a click in the app, does not depend on it.
   */
  conditions?: ConditionLine[];
  of?: EntityId;
}

/** `part`: the page holds the little a phone begins with, which has not all that the conditions rest on. */
export function detailOf(atlas: Atlas, live: BoardLive, t: Todo, part: boolean): TodoDetail {
  const task = t.tasks[0] as EntityId | undefined;
  const rows = [...board(atlas, live).projects.values()].flatMap(p => p.rows ?? []).filter(r => t.tasks.includes(r.task));
  const lines = new Map(rows.flatMap(r => r.pulls).map(p => [p.href, p]));
  const reviews = lines.size > 0 ? new Map(openPulls(atlas, live).rows.map(r => [r.href, r.review])) : undefined;
  const of = t.ask && t.need !== 'answer' ? task : undefined;
  // That a stopped task stands still, and until when, its own line says.
  const conditions = part || !of ? undefined : taskBoard(atlas, live, of)?.next.conditions.filter(c => t.ask!.kind !== 'stopped' || c.key !== 'free');
  return {
    ...(t.ask?.kind === 'answer' && t.ask.id !== task ? { options: optionsOf(live, t.ask.id) } : {}),
    basis: basisOf(live, t), pulls: [...lines.values()].map(pull => ({ pull, review: reviews?.get(pull.href) ?? [] })),
    ...(lines.size === 0 && rows[0] ? { noPulls: rows[0].noPulls } : {}),
    ...(conditions && conditions.length > 0 ? { conditions } : {}), ...(of ? { of } : {}),
  };
}

const UNTIL = '到什么为止';

/** The choices are in the event that asked, not in the projection. */
function optionsOf(live: BoardLive, decision: EntityId): string[] | null {
  const all = lastEvent(live.recent, decision, e => e.type === 'decision.open')?.payload.options;
  return Array.isArray(all) ? all.filter((o): o is string => typeof o === 'string') : null;
}

function basisOf(live: BoardLive, { ask: a, tasks }: Todo): Basis[] {
  if (!a) return [];
  const g = live.projection?.groups.main;
  const line = (label: string, text: string | undefined, source: Source = a.source): Basis => ({ label, text: text ?? UNREAD, source });
  // A question about a task that stands still is the way to settle it: until when, the task's own event says.
  const stops = tasks.filter(id => g && Object.hasOwn(g.tasks, id) && g.tasks[id].stopped).flatMap((id): Basis[] => {
    const e = stopOf(live, id), source = { ledger: { seq: e?.seq ?? g!.tasks[id].seq } };
    const record = textOf(e?.payload.record);
    return [
      line('停下的规则', typeof e?.payload.rule === 'number' ? `停止条件第 ${e.payload.rule} 条` : undefined, source),
      line(UNTIL, textOf(e?.payload.until), source),
      { label: '停止记录', ...(record ? { to: [record] } : { text: UNREAD }), source },
    ];
  });
  if (a.kind === 'stopped') return stops.filter(b => b.label !== UNTIL);
  if (a.kind === 'approve') {
    const x = g?.tasks[a.id];
    const opened = lastEvent(live.recent, a.id, e => e.type === 'batch.open')?.seq;
    const claim = lastEvent(live.recent, a.id, e => e.type === 'claim.propose' && opened !== undefined && e.seq > opened);
    const record = textOf(claim?.payload.record);
    return [
      line('阶段', x && `第 ${x.batch} 批 · ${phaseText(x)}${x.round ? `（审查到第 ${x.round} 轮）` : ''}`),
      // Of code in a repository of its own the record is written after the merge.
      record ? { label: '这一批的记录', to: [record], source: { ledger: { seq: claim!.seq } } } : { label: '这一批的记录', text: opened === undefined ? UNREAD : '还没有提出' },
    ];
  }
  if (tasks.includes(a.id)) {
    const wait = g?.tasks[a.id]?.wait;
    return [line('在等什么', wait?.on ?? undefined), line(UNTIL, wait?.until ?? undefined)];
  }
  const d = g && Object.hasOwn(g.decisions, a.id) ? g.decisions[a.id] : undefined;
  return [
    ...(tasks.length > 0 ? [{ label: '在等的任务', to: tasks, source: a.source }] : []),
    ...(d && d.criteria.length > 0 ? [line('点到的判据', d.criteria.join('、'))] : []), ...stops,
  ];
}
