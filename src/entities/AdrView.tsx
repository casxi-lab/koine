// Entity page for kind 'adr' (ADR). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function AdrView({ entity }: EntityViewProps<'adr'>) {
  return <GenericEntityView entity={entity} />;
}
