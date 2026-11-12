// Entity page for kind 'owner-decision' (待负责人决定). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function OwnerDecisionView({ entity }: EntityViewProps<'owner-decision'>) {
  return <GenericEntityView entity={entity} />;
}
