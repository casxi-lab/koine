// Entity page for kind 'criterion' (判据). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function CriterionView({ entity }: EntityViewProps<'criterion'>) {
  return <GenericEntityView entity={entity} />;
}
