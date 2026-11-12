// Entity page for kind 'decision' (ADR 决策). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function DecisionView({ entity }: EntityViewProps<'decision'>) {
  return <GenericEntityView entity={entity} />;
}
