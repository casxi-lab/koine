// Entity page for kind 'scope-item' (目标全集条目): text, prerequisites, instantiating milestones and
// tasks, landing versions, the source row and mentions (src/views/entity/RowKinds.tsx).

import { ScopeItemPage } from '@/views/entity/RowKinds';
import type { EntityViewProps } from './types';

export default function ScopeItemView({ entity }: EntityViewProps<'scope-item'>) {
  return <ScopeItemPage item={entity} />;
}
