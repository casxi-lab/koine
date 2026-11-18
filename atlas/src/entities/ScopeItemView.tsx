// Entity page for kind 'scope-item' (目标全集条目): text, codes by part (krepi items), the items,
// 验证等级 and research section of a krepi code, prerequisites, instantiating milestones and tasks,
// landing versions, the source row and mentions (src/views/entity/RowKinds.tsx).

import { ScopeItemPage } from '@/views/entity/RowKinds';
import type { EntityViewProps } from './types';

export default function ScopeItemView({ entity }: EntityViewProps<'scope-item'>) {
  return <ScopeItemPage item={entity} />;
}
