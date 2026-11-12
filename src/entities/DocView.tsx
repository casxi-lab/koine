// Entity page for kind 'doc' (文档). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function DocView({ entity }: EntityViewProps<'doc'>) {
  return <GenericEntityView entity={entity} />;
}
