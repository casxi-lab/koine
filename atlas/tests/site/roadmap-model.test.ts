// Roadmap rank model (src/views/roadmap/model.ts): prose-only criterion prerequisites never rank
// and are drawn as 引用 (data-plans-3, coverage-8); timing clauses are drawn but do not rank;
// supply rows point at the consumer; a checkpoint-less version caught in a cycle is split by
// milestone so each part sits where its prerequisites put it (data-plans-3: kyto H00 above krepi
// dev.1, kyto E00 below krepi v0.1.0).

import { describe, expect, it } from 'vitest';
import type { Edge } from '../../shared/model.ts';
import { atlasModule, fixtureCore, modelModule, type FixtureOptions } from './roadmap-fixture.ts';

const OPTIONS = { future: true, frozen: true, repos: false, segments: true };

async function build(o: FixtureOptions = {}, options = OPTIONS) {
  const { buildAtlas } = await atlasModule();
  const m = await modelModule();
  const atlas = buildAtlas(fixtureCore(o));
  const model = m.buildRoadmap(atlas, options);
  const rank = (unit: string) => {
    const u = model.units.get(unit);
    if (!u) throw new Error(`no unit ${unit} (units: ${[...model.units.keys()].join(', ')})`);
    return u.rank;
  };
  return { model, rank, m, atlas };
}

describe('roadmap ranks', () => {
  it('a structured criterion prerequisite ranks the waiting side below its prerequisite', async () => {
    const { model, rank } = await build();
    expect(model.cardById.get('kyto@0.1')!.units).toEqual(['kyto@0.1']);
    expect(rank('kyto@0.1')).toBeGreaterThan(rank('krepi@v0.1.0'));
    expect(rank('krepi@v0.1.0')).toBeGreaterThan(rank('krepi@v0.1.0-dev.1'));
    expect(rank('kyto@0.2')).toBeGreaterThan(rank('kyto@0.1'));
    expect(model.dropped).toEqual([]);
  });

  it('a prose-only criterion prerequisite is drawn as 引用 and does not rank', async () => {
    const { model, rank } = await build({ h00: false });
    const e = model.edges.find(x => x.items.some(i => i.to === 'kyto/0.1/H00'))!;
    expect(e.group).toBe('ref');
    expect(e.prose).toBe(true);
    expect(e.constrains).toBe(false);
    expect(e.label).toContain('正文提及的判据级前提');
    // Nothing changes in the ranks, no cycle, no split.
    expect(model.dropped).toEqual([]);
    expect(model.cardById.get('kyto@0.1')!.units).toEqual(['kyto@0.1']);
    expect(rank('kyto@0.1')).toBeGreaterThan(rank('krepi@v0.1.0'));
  });

  it('splits a checkpoint-less version by milestone when it sits in a cycle (kyto H00 above krepi dev.1)', async () => {
    const { model, rank, m, atlas } = await build({ h00: true });
    // Both relations hold: krepi dev.1 waits on kyto H00, kyto E00 waits on krepi v0.1.0.
    expect(model.dropped).toEqual([]);
    const card = model.cardById.get('kyto@0.1')!;
    // E00 and M00 wait on each other inside kyto 0.1, so they share a segment.
    expect(card.units).toEqual(['kyto/0.1/H00', 'kyto/0.1/E00+kyto/0.1/M00']);
    expect(rank('kyto/0.1/H00')).toBeLessThan(rank('krepi@v0.1.0-dev.1'));
    expect(rank('kyto/0.1/E00+kyto/0.1/M00')).toBeGreaterThan(rank('krepi@v0.1.0'));
    expect(rank('kyto@0.2')).toBeGreaterThan(rank('kyto/0.1/E00+kyto/0.1/M00'));
    expect(model.unitOfEntity.get('kyto/0.1/M00')).toBe('kyto/0.1/E00+kyto/0.1/M00');
    // The edges attach to the segments; names and entities of the segments.
    const h00 = model.edges.find(x => x.items.some(i => i.to === 'kyto/0.1/H00'))!;
    expect([h00.from, h00.to, h00.constrains]).toEqual(['kyto/0.1/H00', 'krepi@v0.1.0-dev.1', true]);
    expect(m.unitName(model, 'kyto/0.1/E00+kyto/0.1/M00', atlas)).toBe('kyto 0.1 · E00、M00');
    expect(m.unitEntity(model, 'kyto/0.1/H00')).toBe('kyto/0.1/H00');
    expect(m.unitEntity(model, 'kyto/0.1/E00+kyto/0.1/M00')).toBe('kyto@0.1');
  });

  it('does not split when checkpoint segments are off', async () => {
    const { model } = await build({ h00: true }, { ...OPTIONS, segments: false });
    expect(model.cardById.get('kyto@0.1')!.units).toEqual(['kyto@0.1']);
    expect(model.dropped.length).toBeGreaterThan(0);
  });

  it('draws a timing clause (后段) at the last segment without ranking it', async () => {
    const late: Edge = { from: 'kyto@0.2', to: 'krepi@0.1', kind: 'version-prereq', structured: true, timing: 'late', label: 'krepi 0.1 后段' };
    const { model } = await build({ extraEdges: [late] });
    const e = model.edges.find(x => x.items.includes(late))!;
    expect(e.group).toBe('prereq');
    expect(e.timing).toBe('late');
    expect(e.constrains).toBe(false);
    expect(e.from).toBe('krepi@v0.1.0');
  });

  it('points a supply row from the supplier to the consumer', async () => {
    const supply: Edge = { from: 'krepi/0.1/F00/T04', to: 'kyto/0.1/H00/T00', kind: 'cross-ref', structured: true, supplies: true };
    const { model } = await build({ extraEdges: [supply] });
    const e = model.edges.find(x => x.items.includes(supply))!;
    expect(e.group).toBe('ref');
    expect([e.fromCard, e.toCard]).toEqual(['krepi@0.1', 'kyto@0.1']);
    expect(e.constrains).toBe(false);
  });
});
