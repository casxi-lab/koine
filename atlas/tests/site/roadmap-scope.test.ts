// Roadmap model and geometry (src/views/roadmap/model.ts, geometry.ts), integration fixes:
// - target-scope prerequisites (Edge.targetScope, coverage-3) are drawn in their own group
//   (目标全集前提), resolve scope items to the milestones that instantiate them or to their versions
//   (waiting item at its last version, prerequisite at its first), never rank unless the
//   目标全集前提参与排序 option is on (then they are the weakest constraints), and are flagged when
//   they run against the ranks;
// - target-scope mentions and supply rows are 引用 with their own labels and never rank;
// - the two-way wait of kyto 0.1 and krepi 0.1 (data-plans-3) is marked on both cards, each
//   milestone segment knows what holds it on its rank, and the wait text names the task waited on
//   (krepi/0.1/F01/T04), not the whole checkpoint;
// - a segmented card is never stretched over rows it does not occupy (ux-desktop-6): the last band
//   ends below its content, and segments that skip ranks become separate blocks with a gap;
// - a frozen card under as-of before its freeze day reads Version.phaseHistory first
//   (data-timeline-2), then the task histories.

import { describe, expect, it } from 'vitest';
import type { Edge, Entity } from '../../shared/model.ts';
import { atlasModule, fixtureCore, modelModule, stateViewModule, type FixtureOptions, type RoadmapModelLike } from './roadmap-fixture.ts';

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;

interface BoxLike { y: number; h: number; segments: { unit: string; top: number; bottom: number; gap?: { top: number; bottom: number } }[]; blocks: { top: number; bottom: number }[] }
interface LayoutLike { cards: Map<string, BoxLike>; rows: { rank: number; top: number; height: number }[] }
const geometryModule = () =>
  import(/* @vite-ignore */ site('views/roadmap/geometry.ts')) as Promise<{
    layoutRoadmap(model: RoadmapModelLike, opts: { stages: boolean; groups: Set<string> }): LayoutLike;
    G: { H_SEG: number; H_HEAD: number; ROW_GAP: number };
  }>;

const OPTIONS = { future: true, frozen: true, repos: false, segments: true };
const e = (x: Record<string, unknown>) => x as unknown as Entity;

/** krepi 0.2 (future) after krepi 0.1, and target-scope items in krepi 0.2 and kyto 0.1 / 0.2. */
const SCOPE: Entity[] = [
  e({ id: 'krepi@0.2', kind: 'version', project: 'krepi', version: '0.2', title: 'krepi 0.2', order: 20, instantiated: false, checkpoints: [], milestones: [], stages: [], scopeItems: [], phase: 'future' }),
  e({ id: 'scope:krepi:CM5 板级支持', kind: 'scope-item', project: 'krepi', name: 'CM5 板级支持', title: 'CM5 板级支持', text: '', prerequisites: [], version: 'krepi@0.2', versions: ['krepi@0.2'] }),
  e({ id: 'scope:kyto:HIL 的 CM5 板型', kind: 'scope-item', project: 'kyto', name: 'HIL 的 CM5 板型', title: 'HIL 的 CM5 板型', text: '', prerequisites: [], versions: ['kyto@0.1', 'kyto@0.2'] }),
  e({ id: 'scope:kyto:HIL 首版', kind: 'scope-item', project: 'kyto', name: 'HIL 首版', title: 'HIL 首版', text: '', prerequisites: [], versions: ['kyto@0.1'], instantiatedAs: ['kyto/0.1/H00'] }),
  e({ id: 'scope:kyto:整机', kind: 'scope-item', project: 'kyto', name: '整机', title: '整机', text: '', prerequisites: [], versions: ['kyto@0.2'] }),
];
const SEQ: Edge = { from: 'krepi@0.1', to: 'krepi@0.2', kind: 'sequence', structured: true };
const scopeEdge = (from: string, to: string, label = `${to} 前提`): Edge => ({ from, to, kind: 'version-prereq', structured: true, targetScope: true, label });

async function build(o: FixtureOptions = {}, options: typeof OPTIONS & { scopeRank?: boolean } = OPTIONS) {
  const { buildAtlas } = await atlasModule();
  const m = await modelModule();
  const atlas = buildAtlas(fixtureCore({ ...o, extraEntities: [...SCOPE, ...(o.extraEntities ?? [])], extraEdges: [SEQ, ...(o.extraEdges ?? [])] }));
  const model = m.buildRoadmap(atlas, options);
  const rank = (unit: string) => {
    const u = model.units.get(unit);
    if (!u) throw new Error(`no unit ${unit} (units: ${[...model.units.keys()].join(', ')})`);
    return u.rank;
  };
  const edgeOf = (item: Edge) => model.edges.find(x => x.items.includes(item));
  return { model, rank, m, atlas, edgeOf };
}

describe('target-scope prerequisites on the roadmap', () => {
  it('are drawn as 目标全集前提 between the waiting item’s last version and the prerequisite’s first, without ranking', async () => {
    const edge = scopeEdge('scope:krepi:CM5 板级支持', 'scope:kyto:HIL 的 CM5 板型');
    const base = await build();
    const { model, edgeOf, rank } = await build({ extraEdges: [edge] });
    const r = edgeOf(edge)!;
    expect(r.group).toBe('scope');
    expect(r.scope).toBe(true);
    expect(r.constrains).toBe(false);
    expect(r.label).toBe('目标全集前提 ×1');
    // HIL 的 CM5 板型 lands in kyto 0.1 and 0.2: the prerequisite attaches at its first version.
    expect([r.fromCard, r.toCard]).toEqual(['kyto@0.1', 'krepi@0.2']);
    expect(r.cross).toBe(true);
    // Ranks are those of the bundle without the edge.
    for (const u of base.model.units.keys()) expect(rank(u), u).toBe(base.rank(u));
    expect(model.dropped).toEqual([]);
  });

  it('attaches a scope item to the milestone that instantiates it', async () => {
    const edge = scopeEdge('scope:krepi:CM5 板级支持', 'scope:kyto:HIL 首版');
    const { edgeOf } = await build({ h00: true, extraEdges: [edge] });
    expect(edgeOf(edge)!.from).toBe('kyto/0.1/H00');
  });

  it('flags one that runs against the ranks, and ranks it only on request, as the weakest constraint', async () => {
    // krepi 0.2 waits on kyto 0.2 (below it), and kyto 0.2 on krepi 0.2: a two-way pair.
    const down = scopeEdge('scope:krepi:CM5 板级支持', 'scope:kyto:整机');
    const up = scopeEdge('scope:kyto:整机', 'scope:krepi:CM5 板级支持');
    const off = await build({ extraEdges: [down, up] });
    const flagged = [off.edgeOf(down)!, off.edgeOf(up)!].filter(x => x.against);
    expect(flagged.length).toBe(1);
    expect(off.model.dropped).toEqual([]);

    const on = await build({ extraEdges: [down, up] }, { ...OPTIONS, scopeRank: true });
    expect(on.edgeOf(down)!.constrains).toBe(true);
    // The cycle drops one of the two target-scope edges, never a table prerequisite.
    expect(on.model.dropped.length).toBe(1);
    expect(on.model.dropped[0].key).toContain('version-prereq~scope:');
    const kept = [on.edgeOf(down)!, on.edgeOf(up)!].find(x => !x.dropped)!;
    expect(on.rank(kept.to)).toBeGreaterThan(on.rank(kept.from));
  });

  it('keeps target-scope mentions and supply rows in 引用 with their own labels', async () => {
    const mention: Edge = { from: 'scope:krepi:CM5 板级支持', to: 'scope:kyto:整机', kind: 'cross-ref', structured: false, targetScope: true };
    const supply: Edge = { from: 'krepi/0.1/F00/T04', to: 'kyto/0.1/H00/T00', kind: 'cross-ref', structured: true, supplies: true };
    const plain: Edge = { from: 'kyto/0.1/H00/T00', to: 'krepi/0.1/F00/T04', kind: 'cross-ref', structured: false };
    const { edgeOf } = await build({ extraEdges: [mention, supply, plain] });
    const m = edgeOf(mention)!;
    expect([m.group, m.scope, m.constrains, m.label]).toEqual(['ref', true, false, '目标全集引用 ×1']);
    const s = edgeOf(supply)!;
    const p = edgeOf(plain)!;
    // Same ends (krepi dev.1 → kyto 0.1), but a supply row is not merged into ordinary mentions.
    expect([s.from, s.to]).toEqual([p.from, p.to]);
    expect(s.id).not.toBe(p.id);
    expect([s.group, s.supplies, s.constrains, s.label]).toEqual(['ref', true, false, '供给 ×1']);
    expect(p.label).toBe('引用 ×1');
  });
});

describe('timing clauses', () => {
  it('anchor 后段 and 门前后 at the other version’s last segment, 期间 at its first; none ranks', async () => {
    const mk = (timing: 'during' | 'late' | 'around'): Edge => ({ from: 'kyto@0.2', to: 'krepi@0.1', kind: 'version-prereq', structured: true, timing, label: timing });
    const [during, late, around] = [mk('during'), mk('late'), mk('around')];
    const { edgeOf } = await build({ extraEdges: [during, late, around] });
    expect(edgeOf(during)!.from).toBe('krepi@v0.1.0-dev.1');
    expect(edgeOf(late)!.from).toBe('krepi@v0.1.0');
    expect(edgeOf(around)!.from).toBe('krepi@v0.1.0');
    for (const x of [during, late, around]) expect(edgeOf(x)!.constrains, x.timing).toBe(false);
  });
});

describe('kyto 0.1 and krepi 0.1 wait on each other', () => {
  it('marks both cards, and each segment knows what holds it and which task it waits on', async () => {
    const { model, m, atlas } = await build({ h00: true });
    expect(model.cardById.get('kyto@0.1')!.twoWay).toEqual(['krepi@0.1']);
    expect(model.cardById.get('krepi@0.1')!.twoWay).toEqual(['kyto@0.1']);
    const e00 = model.units.get('kyto/0.1/E00+kyto/0.1/M00')!;
    const held = (e00.heldBy ?? []).filter(x => x.cross);
    expect(held.map(x => x.from)).toEqual(['krepi@v0.1.0']);
    // The wait is on krepi/0.1/F01/T04 (a task in v0.1.0), not on the checkpoint's tag.
    expect(m.prerequisiteEnds(atlas, held[0])).toEqual(['krepi/0.1/F01/T04']);
    expect(m.waitText(model, atlas, held[0])).toContain('判据等 krepi/0.1/F01/T04');
    // krepi dev.1 is held by kyto H00.
    expect((model.units.get('krepi@v0.1.0-dev.1')!.heldBy ?? []).map(x => x.from)).toContain('kyto/0.1/H00');
  });

  it('has no two-way mark when the relation is prose only', async () => {
    const { model } = await build({ h00: false });
    expect(model.cardById.get('kyto@0.1')!.twoWay).toBeUndefined();
  });
});

describe('segmented cards are not stretched', () => {
  it('ends the last band below its content and splits a card whose segments skip ranks into blocks', async () => {
    const { model, rank } = await build({ h00: true });
    const { layoutRoadmap, G } = await geometryModule();
    const layout = layoutRoadmap(model, { stages: false, groups: new Set(['seq', 'pair', 'prereq', 'lock', 'crit', 'scope']) });
    const rowTop = (r: number) => layout.rows[r].top;

    // krepi 0.1: dev.1 then v0.1.0 on the next rank; the last band holds just its content.
    const krepi = layout.cards.get('krepi@0.1')!;
    const last = krepi.segments[krepi.segments.length - 1];
    expect(last.bottom).toBe(rowTop(rank('krepi@v0.1.0')) + G.H_SEG);
    expect(krepi.y + krepi.h).toBe(last.bottom);
    expect(krepi.blocks.length).toBe(1);

    // kyto 0.1: H00 on rank 1, E00+M00 below krepi v0.1.0: two blocks with a gap in between.
    const kyto = layout.cards.get('kyto@0.1')!;
    expect(rank('kyto/0.1/E00+kyto/0.1/M00') - rank('kyto/0.1/H00')).toBeGreaterThan(1);
    expect(kyto.blocks.length).toBe(2);
    const [h00, e00] = kyto.segments;
    expect(h00.gap).toBeDefined();
    expect(h00.bottom).toBe(kyto.y + G.H_HEAD + G.H_SEG);
    expect(kyto.blocks[0].bottom).toBe(h00.bottom);
    expect(kyto.blocks[1].top).toBe(h00.gap!.bottom);
    expect(e00.top).toBe(h00.gap!.bottom);
    expect(kyto.blocks[1].bottom).toBe(rowTop(rank('kyto/0.1/E00+kyto/0.1/M00')) + G.H_SEG);
  });
});

describe('frozen cards before their freeze day', () => {
  async function phaseOn(day: string, history?: { day: string; phase: string }[]) {
    const { buildAtlas } = await atlasModule();
    const { buildStateView } = await stateViewModule();
    const core = fixtureCore();
    if (history) {
      const cas = core.entities.find(x => x.id === 'cas@0.5') as unknown as Record<string, unknown>;
      cas.phaseHistory = history;
    }
    const atlas = buildAtlas(core);
    return buildStateView(atlas, day).projectPhase(atlas.getAs('cas', 'project')!);
  }

  it('read Version.phaseHistory when the bundle has it, else the task histories', async () => {
    // Task histories alone: a task IN PROGRESS from 10-09, so 进行中 on 10-10.
    expect(await phaseOn('2026-10-10')).toBe('active');
    // The extractor's per-day phase wins: planned until 10-14 in this history.
    const history = [{ day: '2026-10-01', phase: 'planned' }, { day: '2026-10-14', phase: 'active' }, { day: '2026-11-05', phase: 'frozen' }];
    expect(await phaseOn('2026-10-10', history)).toBe('planned');
    expect(await phaseOn('2026-11-04', history)).toBe('active');
    // From the project's freeze day on, frozen.
    expect(await phaseOn('2026-11-05', history)).toBe('frozen');
  });
});

describe('site modules with runtime "@/" imports load in tests', () => {
  it('resolves the "@" alias (vitest.config.ts)', async () => {
    // period.ts imports '@/data', '@/data/asof' and '@/views/timeline/*' at runtime.
    const mod = (await import(/* @vite-ignore */ site('views/timeline/params.ts'))) as { periodText?: unknown };
    expect(typeof mod.periodText).toBe('function');
  });
});
