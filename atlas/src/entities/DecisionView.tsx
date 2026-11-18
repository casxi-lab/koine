// Entity page for kind 'decision' (ADR 决策): the text, its place in the ADR, relations, the
// documents that cite it and the ADR lines (src/views/entity/DecisionPage.tsx).

import { DecisionPage } from '@/views/entity/DecisionPage';
import type { EntityViewProps } from './types';

export default function DecisionView({ entity }: EntityViewProps<'decision'>) {
  return <DecisionPage decision={entity} />;
}
