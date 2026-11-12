// Entity page for kind 'finding' (发现). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function FindingView({ entity }: EntityViewProps<'finding'>) {
  return <GenericEntityView entity={entity} />;
}
