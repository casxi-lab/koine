// /tasks — placeholder list (to be replaced by the full task list: filter, sort, group, virtualized).

import type { Entity } from '@shared/model';
import { ListPage } from './ListPage';

const meta = (e: Entity) => (e.kind === 'task' && e.queue !== undefined ? `#${e.queue}` : null);

export default function TasksPage() {
  return (
    <ListPage
      view="tasks"
      title="任务"
      description="各项目阶段计划中的全部任务，状态取自状态页。"
      kinds={['task']}
      meta={meta}
    />
  );
}
