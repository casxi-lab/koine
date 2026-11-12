// Entity page for kind 'stage' (跨项目阶段). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function StageView({ entity }: EntityViewProps<'stage'>) {
  return <GenericEntityView entity={entity} />;
}
