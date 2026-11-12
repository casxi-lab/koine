// Entity page for kind 'version' (版本). Placeholder: the generic view (header, fields,
// relations, backlinks, source excerpt). Replace with a kind-specific layout.

import { GenericEntityView } from './GenericEntityView';
import type { EntityViewProps } from './types';

export default function VersionView({ entity }: EntityViewProps<'version'>) {
  return <GenericEntityView entity={entity} />;
}
