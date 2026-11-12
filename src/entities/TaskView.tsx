// Entity page for kind 'task' (任务): criteria matrix, batches, outputs, findings, dependencies,
// status history and the source rows (src/views/task/TaskPage.tsx).
// Under a past as-of day the page shows the entity as it was then (src/views/asof-ui.tsx).

import { TaskPage } from '@/views/task/TaskPage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function TaskView({ entity }: EntityViewProps<'task'>) {
  return <AsOfPage entity={entity}>{e => <TaskPage task={e} />}</AsOfPage>;
}
