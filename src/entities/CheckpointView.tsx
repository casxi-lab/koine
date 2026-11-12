// Entity page for kind 'checkpoint' (检查点). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function CheckpointView({ entity }: EntityViewProps<'checkpoint'>) {
  return <GenericEntityView entity={entity} />;
}
