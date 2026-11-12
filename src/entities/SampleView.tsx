// Entity page for kind 'sample' (样件). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function SampleView({ entity }: EntityViewProps<'sample'>) {
  return <GenericEntityView entity={entity} />;
}
