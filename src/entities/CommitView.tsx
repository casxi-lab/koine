// Entity page for kind 'commit' (提交): repository, SHA, PR, what a casxi-build commit changed, the
// batches and records naming it and mentions (src/views/entity/GitKinds.tsx).
// Under a past as-of day, a page for something that did not exist yet says so (src/views/asof-ui.tsx).

import { CommitPage } from '@/views/entity/GitKinds';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function CommitView({ entity }: EntityViewProps<'commit'>) {
  return <AsOfPage entity={entity}>{e => <CommitPage commit={e} />}</AsOfPage>;
}
