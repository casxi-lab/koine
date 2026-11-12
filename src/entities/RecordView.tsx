// Entity page for kind 'record' (历史记录). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function RecordView({ entity }: EntityViewProps<'record'>) {
  return <GenericEntityView entity={entity} />;
}
