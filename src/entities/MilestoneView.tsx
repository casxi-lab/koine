// Entity page for kind 'milestone' (里程碑). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function MilestoneView({ entity }: EntityViewProps<'milestone'>) {
  return <GenericEntityView entity={entity} />;
}
