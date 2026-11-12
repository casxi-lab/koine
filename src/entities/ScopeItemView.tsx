// Entity page for kind 'scope-item' (目标全集条目). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function ScopeItemView({ entity }: EntityViewProps<'scope-item'>) {
  return <GenericEntityView entity={entity} />;
}
