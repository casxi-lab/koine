// "As of" state view hook for the roadmap; the evaluation itself is in stateView.ts (pure).

import { useMemo } from 'react';
import { useAtlas, useUi } from '@/data';
import { buildStateView, type StateView } from './stateView';

export * from './stateView';

/** State view for the global "截至" day (latest bundle state when unset). */
export function useStateView(): StateView {
  const atlas = useAtlas();
  const asOf = useUi(s => s.asOf);
  return useMemo(() => buildStateView(atlas, asOf), [atlas, asOf]);
}
