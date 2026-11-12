// /adrs — placeholder list of architecture decision records.

import type { Entity } from '@shared/model';
import { Badge } from '@/components/ui/badge';
import { ADR_STATUS_LABEL } from '@/lib/labels';
import { ListPage } from './ListPage';

const byNumberDesc = (a: Entity, b: Entity) =>
  (b.kind === 'adr' && 'number' in b ? b.number : 0) - (a.kind === 'adr' && 'number' in a ? a.number : 0);

const badges = (e: Entity) =>
  e.kind === 'adr' && 'status' in e ? <Badge size="sm" variant={e.status === 'accepted' ? 'outline' : 'dashed'}>{ADR_STATUS_LABEL[e.status]}</Badge> : null;

const meta = (e: Entity) => (e.kind === 'adr' && 'day' in e ? e.day ?? null : null);

export default function AdrsPage() {
  return (
    <ListPage
      view="adrs"
      title="ADR"
      description="架构决策记录（docs/decisions/），按编号倒序。"
      kinds={['adr']}
      where={e => 'number' in e}
      sort={byNumberDesc}
      badges={badges}
      meta={meta}
    />
  );
}
