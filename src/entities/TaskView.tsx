// Entity page for kind 'task' (任务): criteria matrix, batches, outputs, findings, dependencies,
// status history and the source rows (src/views/task/TaskPage.tsx).

import { TaskPage } from '@/views/task/TaskPage';
import type { EntityViewProps } from './types';

export default function TaskView({ entity }: EntityViewProps<'task'>) {
  return <TaskPage task={entity} />;
}
