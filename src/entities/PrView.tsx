// Entity page for kind 'pr' (PR). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function PrView({ entity }: EntityViewProps<'pr'>) {
  return <GenericEntityView entity={entity} />;
}
