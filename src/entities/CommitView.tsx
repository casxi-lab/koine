// Entity page for kind 'commit' (提交). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function CommitView({ entity }: EntityViewProps<'commit'>) {
  return <GenericEntityView entity={entity} />;
}
