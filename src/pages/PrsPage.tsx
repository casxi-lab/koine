// /prs — placeholder list of pull requests (casxi-build and component repositories).

import type { Entity } from '@shared/model';
import { dayOf } from '@/lib/format';
import { ListPage } from './ListPage';

const merged = (e: Entity) => (e.kind === 'pr' ? e.mergedAt ?? '' : '');
const byMergedDesc = (a: Entity, b: Entity) => merged(b).localeCompare(merged(a));
const meta = (e: Entity) => (e.kind === 'pr' && e.mergedAt ? dayOf(e.mergedAt) : null);

export default function PrsPage() {
  return (
    <ListPage
      view="prs"
      title="PR"
      description="已合并的拉取请求，按合并时间倒序。"
      kinds={['pr']}
      sort={byMergedDesc}
      meta={meta}
    />
  );
}
