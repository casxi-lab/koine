// Entity page for kinds 'capability' and 'interface' (能力与接口): the row, scope items covering it,
// its group, the source row and mentions (src/views/entity/RowKinds.tsx).

import { CapabilityPage } from '@/views/entity/RowKinds';
import type { EntityViewProps } from './types';

export default function CapabilityView({ entity }: EntityViewProps<'capability' | 'interface'>) {
  return <CapabilityPage cap={entity} />;
}
