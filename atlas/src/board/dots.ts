// The tasks of a milestone as dots (koine/0.4/A01/T00 D3): one state each, and how far the batch in flight has come. A task
// in progress is as its row says (./board.ts), any other as the ledger's state laid over the bundle (./live-atlas.ts), so
// that the dots agree with the rows and the counts beside them. Of a project that is not switched, without a projection and
// on a past day the states are the atlas's own. The cancelled ones have no dot.

import type { EntityId, Md, Work } from '../../shared/model.ts';
import { WORK_STYLE } from '../../shared/config.ts';
import { PHASES } from '../../shared/ledger/kinds.ts';
import type { Atlas } from '../data/atlas.ts';
import { board } from './board.ts';
import { liveAtlas } from './live-atlas.ts';
import { stagesOf, type BoardLive } from './steps.ts';

export type DotState = 'done' | 'going' | 'you' | 'held' | 'planned';

export interface Dot {
  id: EntityId;
  /** The last part of its number: `T03`. */
  short: string;
  title: Md;
  state: DotState;
  /** The phase of the batch in flight, and its place among the eight (1/8 opened … 1 recording). */
  phase?: string;
  fill?: number;
  /** The state in words: the phase, the next step or the work state. */
  text: string;
}

const STATE: Record<Exclude<Work, 'CANCELLED'>, DotState> = { COMPLETE: 'done', 'IN PROGRESS': 'going', BLOCKED: 'held', PLANNED: 'planned' };

/** The dots of `ids`, in their order. `live` null: as `atlas` has them (a past day's, ../views/atlasAt.ts). */
export function dotsOf(atlas: Atlas, live: BoardLive | null, ids: readonly EntityId[]): Dot[] {
  const at = live ? liveAtlas(atlas, live) : atlas;
  const stages = live ? stagesOf(atlas, live) : [];
  const projects = live?.projection ? board(atlas, live).projects : undefined;
  return ids.flatMap((id): Dot[] => {
    const t = at.getAs(id, 'task');
    if (!t || t.work === 'CANCELLED') return [];
    const base = { id, short: id.slice(id.lastIndexOf('/') + 1), title: t.title };
    const next = stages.find(s => id.startsWith(`${s.project}/${s.stage}/`))?.next.tasks.get(id);
    const row = projects?.get(t.project)?.rows?.find(r => r.task === id);
    if (row) {
      const waits = next ? next.slot.wait : live?.projection?.groups.main.tasks[id].wait;
      const place = (PHASES as readonly string[]).indexOf(row.at ?? '') + 1;
      return [{
        ...base, state: row.you ? 'you' : waits && row.at === undefined ? 'held' : 'going', text: row.phase,
        ...(place > 0 ? { phase: row.at, fill: place / PHASES.length } : {}),
      }];
    }
    const starts = next?.step.kind === 'start' || next?.step.kind === 'start-reserved';
    return [{ ...base, state: STATE[t.work], text: starts ? '可以开工' : WORK_STYLE[t.work].label }];
  });
}
