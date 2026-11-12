// Entity page for kind 'adr' (ADR): decisions, relation graph and lists, deliveries and basis,
// later changes, file history, citations and the document (src/views/entity/adr/AdrPage.tsx).
// A bare Doc (no parsed ADR fields) falls back to the document page.

import type { Adr } from '@shared/model';
import { AdrPage } from '@/views/entity/adr/AdrPage';
import { DocPage } from '@/views/entity/DocPage';
import type { EntityViewProps } from './types';

export default function AdrView({ entity }: EntityViewProps<'adr'>) {
  if (!('decisions' in entity) || !Array.isArray((entity as Adr).decisions)) return <DocPage doc={entity as never} />;
  return <AdrPage adr={entity as Adr} />;
}
