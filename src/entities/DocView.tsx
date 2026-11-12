// Entity page for kind 'doc' (文档): the rendered document with its table of contents, metadata,
// the entities it defines, the PRs that changed it and its backlinks (src/views/entity/DocPage.tsx).

import { DocPage } from '@/views/entity/DocPage';
import type { EntityViewProps } from './types';

export default function DocView({ entity }: EntityViewProps<'doc'>) {
  return <DocPage doc={entity} />;
}
