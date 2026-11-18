// The roadmap's change layer (src/views/roadmap/changes.ts, coverage-5): timeline events of a
// period attributed to version cards and checkpoint / milestone segments; "变 n" counts task
// transitions, new ADRs and newly registered findings; a version instantiated in the period is 新.

import { describe, expect, it } from 'vitest';
import type { ChangeEvent } from '../../shared/model.ts';
import { atlasModule, changesModule, fixtureCore, modelModule, T } from './roadmap-fixture.ts';

type Ev = ChangeEvent & { ms: number };
let n = 0;
const ev = (day: string, kind: ChangeEvent['kind'], entity: string, x: Partial<ChangeEvent> = {}): Ev => {
  const t = T(day, `1${n % 10}:00`);
  return { id: `e${n++}`, t, day, commit: 'c', kind, entity, title: entity, ms: Date.parse(t), ...x } as Ev;
};

async function changes(o: { h00?: boolean } = {}) {
  const { buildAtlas } = await atlasModule();
  const { buildRoadmap } = await modelModule();
  const { roadmapChanges, hasChange } = await changesModule();
  const atlas = buildAtlas(fixtureCore(o));
  const model = buildRoadmap(atlas, { future: true, frozen: true, repos: false, segments: true });
  const events = [
    ev('2026-11-10', 'task-status', 'krepi/0.1/F00/T04', { project: 'krepi', from: 'PLANNED', to: 'BLOCKED' }),
    ev('2026-11-10', 'task-status', 'kyto/0.1/H00/T00', { project: 'kyto', to: 'PLANNED' }),
    ev('2026-11-11', 'task-status', 'kyto/0.1/H00/T00', { project: 'kyto', from: 'PLANNED', to: 'IN PROGRESS' }),
    ev('2026-11-11', 'finding-added', 'KD-1', { project: 'krepi' }),
    ev('2026-11-11', 'finding-added', 'KD-2', { project: 'krepi' }),
    ev('2026-11-11', 'adr-added', 'ADR-0040', { project: 'kyto' }),
    ev('2026-11-11', 'plan-changed', 'krepi@0.1', { project: 'krepi' }),
    ev('2026-11-10', 'version-instantiated', 'kyto@0.1', { project: 'kyto' }),
    ev('2026-11-11', 'task-status', 'cas/0.5/F04/T01', { project: 'cas', from: 'IN PROGRESS', to: 'CANCELLED' }),
    // Outside the period.
    ev('2026-11-01', 'task-status', 'krepi/0.1/F01/T04', { project: 'krepi', from: 'PLANNED', to: 'IN PROGRESS' }),
  ];
  const r = roadmapChanges(atlas, model, events, (e: Ev) => e.day >= '2026-11-06' && e.day <= '2026-11-12');
  return { r, hasChange, model };
}

describe('roadmap change layer', () => {
  it('counts task transitions, new ADRs and new findings per card and segment', async () => {
    const { r } = await changes();
    const krepi = r.cards.get('krepi@0.1')!;
    // 1 transition + 2 findings; the plan change is listed but not counted.
    expect(krepi.count).toBe(3);
    expect(krepi.byKind.transition).toBe(1);
    expect(krepi.byKind.finding).toBe(2);
    expect(krepi.byKind.plan).toBe(1);
    expect(krepi.isNew).toBe(false);
    // Segments: the transition in dev.1, KD-1 via its source task in v0.1.0; KD-2 (no task) only on the card.
    expect(Object.fromEntries(krepi.units)).toEqual({ 'krepi@v0.1.0-dev.1': 1, 'krepi@v0.1.0': 1 });
    // Newest first.
    expect(krepi.events.map(x => x.e.day)).toEqual([...krepi.events.map(x => x.e.day)].sort().reverse());
  });

  it('marks a version instantiated in the period as 新 and does not count new tasks', async () => {
    const { r } = await changes();
    const kyto = r.cards.get('kyto@0.1')!;
    expect(kyto.isNew).toBe(true);
    // The H00 transition and ADR-0040 (no task introduces it: the ADR's only project's current version).
    expect(kyto.count).toBe(2);
    expect(kyto.byKind['task-added']).toBe(1);
    expect(kyto.byKind.adr).toBe(1);
  });

  it('attributes a frozen version’s events to its project card and leaves quiet cards out', async () => {
    const { r, hasChange } = await changes();
    expect(r.cards.get('cas')!.count).toBe(1);
    expect(hasChange(r.cards.get('kyto@0.2'))).toBe(false);
    expect(r.total).toBe(3 + 2 + 1);
  });

  it('counts per milestone segment when the version is split by milestone', async () => {
    const { r, model } = await changes({ h00: true });
    expect(model.cardById.get('kyto@0.1')!.units[0]).toBe('kyto/0.1/H00');
    expect(r.cards.get('kyto@0.1')!.units.get('kyto/0.1/H00')).toBe(1);
  });
});
