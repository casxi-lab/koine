// Entity page for kind 'tag' (标签). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function TagView({ entity }: EntityViewProps<'tag'>) {
  return <GenericEntityView entity={entity} />;
}
