// Roadmap "as of" state (src/views/roadmap/stateView.ts): frozen and archived predecessors show
// the state of the chosen day (data-timeline-2, data-timeline-3): absent before any source names
// them, their own task counts and phase until the freeze day, frozen from then on.

import { describe, expect, it } from 'vitest';
import { atlasModule, fixtureCore, stateViewModule } from './roadmap-fixture.ts';

async function view(day?: string) {
  const { buildAtlas } = await atlasModule();
  const { buildStateView } = await stateViewModule();
  const atlas = buildAtlas(fixtureCore());
  const v = buildStateView(atlas, day);
  const p = (id: string) => atlas.getAs(id, 'project')!;
  return { v, p };
}

describe('roadmap as-of: frozen and archived predecessors', () => {
  it('kyma: absent before it existed, planned while live, frozen from its archive day', async () => {
    for (const [day, phase] of [['2026-11-05', 'absent'], ['2026-11-08', 'planned'], ['2026-11-09', 'planned'], ['2026-11-10', 'frozen']] as const) {
      const { v, p } = await view(day);
      expect(v.projectPhase(p('kyma')), day).toBe(phase);
    }
    const { v, p } = await view('2026-11-09');
    expect(v.projectCounts(p('kyma'))).toMatchObject({ total: 1, complete: 0, planned: 1 });
    expect(v.projectFirstDay(p('kyma'))).toBe('2026-11-08');
  });

  it('casxi-cas: live counts and 进行中 on the day before its freeze, not 0/0 and 已冻结', async () => {
    const { v, p } = await view('2026-11-04');
    expect(v.projectPhase(p('cas'))).toBe('active');
    expect(v.projectCounts(p('cas'))).toMatchObject({ total: 2, complete: 1, inProgress: 1 });
    const after = await view('2026-11-05');
    expect(after.v.projectPhase(after.p('cas'))).toBe('frozen');
  });

  it('without a day: predecessors are frozen; active projects are not predecessors', async () => {
    const { v, p } = await view();
    expect(v.projectPhase(p('cas'))).toBe('frozen');
    expect(v.projectPhase(p('kyma'))).toBe('frozen');
    expect(v.projectPhase(p('krepi'))).toBe('future');
  });
});
