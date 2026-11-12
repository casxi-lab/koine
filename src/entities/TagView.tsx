// Entity page for kind 'tag' (标签): the commit it points at, what it releases, the records naming
// it, other tags of the repository and mentions (src/views/entity/GitKinds.tsx).

import { TagPage } from '@/views/entity/GitKinds';
import type { EntityViewProps } from './types';

export default function TagView({ entity }: EntityViewProps<'tag'>) {
  return <TagPage tag={entity} />;
}
