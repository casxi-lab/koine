// Entity page for kinds 'capability' and 'interface' (能力与接口). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function CapabilityView({ entity }: EntityViewProps<'capability' | 'interface'>) {
  return <GenericEntityView entity={entity} />;
}
