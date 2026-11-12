// /docs — placeholder list of casxi-build documents.

import type { Entity } from '@shared/model';
import { isDoc } from '@/data';
import { DOC_KIND_LABEL } from '@/lib/labels';
import { ListPage } from './ListPage';

const byPath = (a: Entity, b: Entity) => (isDoc(a) && isDoc(b) ? a.path.localeCompare(b.path) : 0);
const meta = (e: Entity) => (isDoc(e) ? DOC_KIND_LABEL[e.docKind] : null);

export default function DocsPage() {
  return (
    <ListPage
      view="docs"
      title="文档"
      description="casxi-build 中的 Markdown 文档（计划、状态页、调研、治理等），可在站内阅读。"
      kinds={['doc']}
      where={isDoc}
      sort={byPath}
      meta={meta}
      placeholder="筛选路径或标题"
    />
  );
}
