// Entity page for kind 'project' (项目). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function ProjectView({ entity }: EntityViewProps<'project'>) {
  return <GenericEntityView entity={entity} />;
}
