// Entity page for kind 'doc' (文档): the rendered document with its table of contents, metadata,
// the entities it defines, the PRs that changed it and its backlinks (src/views/entity/DocPage.tsx).
// Under a past as-of day, a page for something that did not exist yet says so (src/views/asof-ui.tsx).

import { DocPage } from '@/views/entity/DocPage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function DocView({ entity }: EntityViewProps<'doc'>) {
  return <AsOfPage entity={entity}>{e => <DocPage doc={e} />}</AsOfPage>;
}
