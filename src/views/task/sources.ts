// Where a task is written: its plan row, its status row, its 推进队列 row and its 下一步 item.
// The plan row comes from the extractor (task.src); the others are located in the documents' text
// (loaded on demand) by the same table conventions the extractor reads.

import { useMemo } from 'react';
import type { Doc, Task } from '@shared/model';
import { useDocText } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { findIdRow, findNextItem, findQueueRow } from './model';

export interface RowRef {
  doc: Doc;
  line: number;
}

export interface TaskSources {
  plan?: RowRef;
  status?: RowRef;
  queue?: RowRef;
  next?: RowRef;
  loading: boolean;
}

export function useTaskSources(task: Task): TaskSources {
  const atlas = useAtlasAt();
  const version = atlas.getAs(task.version, 'version');
  const planDoc = atlas.docFor(task.id);
  const statusDoc = version?.statusPage ? atlas.docs.get(version.statusPage) : undefined;
  const planText = useDocText(planDoc?.id);
  const statusText = useDocText(statusDoc?.id);
  return useMemo(() => {
    const out: TaskSources = { loading: planText.status === 'loading' || statusText.status === 'loading' };
    if (planDoc && task.src?.line) out.plan = { doc: planDoc, line: task.src.line };
    if (statusDoc && statusText.value) {
      const l = findIdRow(statusText.value, task.id);
      if (l) out.status = { doc: statusDoc, line: l };
      const n = findNextItem(statusText.value, task.id);
      if (n) out.next = { doc: statusDoc, line: n };
    }
    if (task.queue !== undefined) {
      const inPlan = planDoc && planText.value ? findQueueRow(planText.value, task.id, task.queue) : undefined;
      if (inPlan && planDoc) out.queue = { doc: planDoc, line: inPlan };
      else if (statusDoc && statusText.value) {
        const l = findQueueRow(statusText.value, task.id, task.queue);
        if (l) out.queue = { doc: statusDoc, line: l };
      }
    }
    return out;
  }, [planDoc, statusDoc, planText.status, planText.value, statusText.status, statusText.value, task.id, task.queue, task.src?.line]);
}
