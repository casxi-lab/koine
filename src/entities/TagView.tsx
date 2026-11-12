// Entity page for kind 'tag' (标签): the commit it points at, what it releases, the records naming
// it, other tags of the repository and mentions (src/views/entity/GitKinds.tsx).
// Under a past as-of day, a page for something that did not exist yet says so (src/views/asof-ui.tsx).

import { TagPage } from '@/views/entity/GitKinds';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function TagView({ entity }: EntityViewProps<'tag'>) {
  return <AsOfPage entity={entity}>{e => <TagPage tag={e} />}</AsOfPage>;
}
