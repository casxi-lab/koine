// Entity page for kind 'adr' (ADR): decisions, relation graph and lists, deliveries and basis,
// later changes, file history, citations and the document (src/views/entity/adr/AdrPage.tsx).
// A bare Doc (no parsed ADR fields) falls back to the document page.
// Under a past as-of day, a page for something that did not exist yet says so (src/views/asof-ui.tsx).

import type { Adr } from '@shared/model';
import { AdrPage } from '@/views/entity/adr/AdrPage';
import { DocPage } from '@/views/entity/DocPage';
import { AsOfPage } from '@/views/asof-ui';
import type { EntityViewProps } from './types';

export default function AdrView({ entity }: EntityViewProps<'adr'>) {
  if (!('decisions' in entity) || !Array.isArray((entity as Adr).decisions)) return <AsOfPage entity={entity}>{e => <DocPage doc={e as never} />}</AsOfPage>;
  return <AsOfPage entity={entity as Adr}>{e => <AdrPage adr={e} />}</AsOfPage>;
}
