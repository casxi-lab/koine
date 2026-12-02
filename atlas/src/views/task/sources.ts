// Where a task is written: its plan row, its status row, its 推进队列 row and its 下一步 item.
// The plan row comes from the extractor (task.src); the others are located in the documents' text
// (loaded on demand) by the same table conventions the extractor reads, on the pages that hold them
// whether the stage is split by milestone or not (taskRowDocs, locateTaskRows).

import { useMemo } from 'react';
import type { Doc, Task } from '@shared/model';
import { useDocText } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { locateTaskRows, taskRowDocs } from './model';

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
  const { plan: planDoc, versionPlan, milestoneStatus, status: statusDoc } = taskRowDocs(atlas, task);
  // Unsplit, the version's plan is the page of the plan row, read once.
  const indexDoc = versionPlan === planDoc ? undefined : versionPlan;
  const planText = useDocText(planDoc?.id);
  const indexText = useDocText(indexDoc?.id);
  const milestoneText = useDocText(milestoneStatus?.id);
  const statusText = useDocText(statusDoc?.id);
  return useMemo(() => {
    const loaded = [planText, indexText, milestoneText, statusText];
    const out: TaskSources = { loading: loaded.some(t => t.status === 'loading') };
    if (planDoc && task.src?.line) out.plan = { doc: planDoc, line: task.src.line };
    const text = new Map<Doc, string | undefined>();
    for (const [doc, t] of [[planDoc, planText], [indexDoc, indexText], [milestoneStatus, milestoneText], [statusDoc, statusText]] as const) {
      if (doc) text.set(doc, t.value);
    }
    const rows = locateTaskRows({ id: task.id, queue: task.queue }, { plan: planDoc, versionPlan, milestoneStatus, status: statusDoc }, doc => text.get(doc));
    return { ...out, ...rows };
  }, [planDoc, indexDoc, versionPlan, milestoneStatus, statusDoc, planText, indexText, milestoneText, statusText, task.id, task.queue, task.src?.line]);
}
