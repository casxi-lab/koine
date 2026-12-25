// What of the ledger as it is now the whole task page follows (koine/0.4/A01/T01): the task's work state, its active slot
// and the states of its criteria. The page draws long lists, so it gets the same object back until one of these changes,
// whatever else happens in the ledger; 进度 and 下一步 follow the channel by themselves (./LiveTask.tsx).

import { useDeferredValue, useMemo } from 'react';
import type { Task } from '@shared/model';
import { taskBoard, type TaskBoard } from '@/board/task';
import { useAsOf, useAtlas, useLive } from '@/data';

/** `off`: the page is as the bundle has it. `loading`: the ledger has not been read yet and will most likely have the task. */
export type PageLive = 'off' | 'loading' | Pick<TaskBoard, 'work' | 'result' | 'start' | 'seq' | 'active' | 'states'>;

export function usePageLive(task: Task): PageLive {
  const atlas = useAtlas();
  const live = useDeferredValue(useLive());
  const past = useAsOf().active;
  // Compared as text: the board is made anew with every event.
  const now = useMemo((): string => {
    let held: PageLive = 'off';
    if (!past && live.phase === 'connecting') {
      if (atlas.core.ledger?.switched.some(s => `${s.project}@${s.stage}` === task.version)) held = 'loading';
    } else if (!past) {
      const b = taskBoard(atlas, live, task.id);
      if (b) held = { work: b.work, result: b.result, start: b.start, seq: b.seq, active: b.active, states: b.states };
    }
    return JSON.stringify(held);
  }, [atlas, live, past, task.id, task.version]);
  return useMemo(() => JSON.parse(now) as PageLive, [now]);
}
