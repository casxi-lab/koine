// Entity page for kind 'task' (任务). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function TaskView({ entity }: EntityViewProps<'task'>) {
  return <GenericEntityView entity={entity} />;
}
