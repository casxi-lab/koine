// Relations on entity and task pages (src/views/entity/related.ts):
// - relations whose other end is work of a frozen or archived version (void ids such as the kyma
//   0.1 plan renumbered into kyto 0.1) are split off, to be collapsed under 归档 (data-plans-6); a
//   frozen page keeps the relations within its own version;
// - a target-scope item lists what it waits for, what waits for it and plain references, each with
//   the clause written in the 前提 cell (Edge.targetScope), and a 前提 clause points at its targets.

import { describe, expect, it } from 'vitest';
import type { Core, Edge, Entity } from '../../shared/model.ts';

interface AtlasLike { get(id: string | undefined): Entity | undefined; edgesFrom: Map<string, Edge[]>; edgesTo: Map<string, Edge[]> }
const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
const atlasModule = () => import(/* @vite-ignore */ site('data/atlas.ts')) as Promise<{ buildAtlas(core: Core): AtlasLike }>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...a: any[]) => any;
const related = () => import(/* @vite-ignore */ site('views/entity/related.ts')) as Promise<Record<string, Fn>>;

const e = (x: Record<string, unknown>) => x as unknown as Entity;
const project = (id: string, state: string) => e({ id, kind: 'project', project: id, title: id, displayName: id, role: '', state, versions: [`${id}@0.1`] });
const version = (id: string, phase: string) => e({ id, kind: 'version', project: id.split('@')[0], title: id, version: '0.1', order: 0, phase, instantiated: true, checkpoints: [], milestones: [], scopeItems: [], stages: [] });
const task = (id: string) => e({ id, kind: 'task', project: id.split('/')[0], title: id, version: `${id.split('/')[0]}@0.1`, milestone: id.split('/').slice(0, 3).join('/'), criteria: [`${id}#D2`] });
const crit = (id: string) => e({ id, kind: 'criterion', task: id.split('#')[0], key: id.split('#')[1], title: id, text: '', progress: [] });
const scope = (p: string, name: string) => e({ id: `scope:${p}:${name}`, kind: 'scope-item', project: p, title: name, name, text: '', prerequisites: [] });

function core(): Core {
  return {
    schema: 1, generatedAt: '2026-11-12T00:00:00-08:00', repos: [], diagnostics: [],
    entities: [
      project('krepi', 'active'), project('kyma', 'archived'), project('kyto', 'planned'),
      version('krepi@0.1', 'active'), version('kyma@0.1', 'frozen'), version('kyto@0.1', 'planned'),
      task('krepi/0.1/F01/T04'), task('kyma/0.1/F00/T00'), task('kyma/0.1/F00/T01'), task('kyto/0.1/E00/T00'),
      crit('krepi/0.1/F01/T04#D4'), crit('kyma/0.1/F00/T00#D2'), crit('kyto/0.1/E00/T00#D5'),
      scope('kyto', 'HIL 的 CM5 板型'), scope('kyto', 'HIL 首版'), scope('krepi', 'CM5 板级支持'), scope('kyto', 'HIL 输入注入与显示采集'),
    ],
    edges: [
      { from: 'kyma/0.1/F00/T00#D2', to: 'krepi/0.1/F01/T04#D4', kind: 'criterion-prereq', structured: true },
      { from: 'kyto/0.1/E00/T00#D5', to: 'krepi/0.1/F01/T04#D4', kind: 'criterion-prereq', structured: true },
      { from: 'kyma/0.1/F00/T01', to: 'kyma/0.1/F00/T00', kind: 'depends', structured: true },
      { from: 'scope:kyto:HIL 的 CM5 板型', to: 'scope:kyto:HIL 首版', kind: 'version-prereq', structured: true, targetScope: true, label: '「HIL 首版」' },
      { from: 'scope:krepi:CM5 板级支持', to: 'scope:kyto:HIL 的 CM5 板型', kind: 'version-prereq', structured: true, targetScope: true, label: 'kyto 目标全集「HIL 的 CM5 板型」（kyto 0.2）' },
      { from: 'scope:kyto:HIL 输入注入与显示采集', to: 'scope:kyto:HIL 的 CM5 板型', kind: 'cross-ref', structured: false, targetScope: true, label: '与「HIL 的 CM5 板型」同期' },
      { from: 'krepi@0.2', to: 'kyto@0.2', kind: 'version-prereq', structured: true, targetScope: true, aggregate: { count: 5, structured: 5 }, label: '目标全集前提 ×5' },
    ],
  } as unknown as Core;
}

describe('relations into archived work', () => {
  it('the other end’s frozen version, unless it is the page’s own', async () => {
    const { buildAtlas } = await atlasModule();
    const r = await related();
    const atlas = buildAtlas(core());
    expect(r.archivedVersionOf(atlas, 'kyma/0.1/F00/T00#D2', 'krepi@0.1')).toBe('kyma@0.1');
    expect(r.archivedVersionOf(atlas, 'kyma/0.1/F00/T00', 'krepi@0.1')).toBe('kyma@0.1');
    expect(r.archivedVersionOf(atlas, 'kyto/0.1/E00/T00#D5', 'krepi@0.1')).toBeUndefined();
    // On the frozen kyma page, its own version's relations stay.
    expect(r.archivedVersionOf(atlas, 'kyma/0.1/F00/T00', 'kyma@0.1')).toBeUndefined();
    // Non-work ends (ADRs, versions) are never archived.
    expect(r.archivedVersionOf(atlas, 'kyma@0.1', 'krepi@0.1')).toBeUndefined();
  });

  it('splits rows into live and archived', async () => {
    const { buildAtlas } = await atlasModule();
    const r = await related();
    const atlas = buildAtlas(core());
    const rows = atlas.edgesTo.get('krepi/0.1/F01/T04#D4')!;
    const sp = r.splitArchived(atlas, rows, (x: Edge) => x.from, 'krepi@0.1');
    expect(sp.live.map((x: Edge) => x.from)).toEqual(['kyto/0.1/E00/T00#D5']);
    expect(sp.archived.map((x: Edge) => x.from)).toEqual(['kyma/0.1/F00/T00#D2']);
    expect(sp.versions).toEqual(['kyma@0.1']);
  });
});

describe('target-scope relations of a scope item', () => {
  it('等待, 被等待 and 引用 with their clauses', async () => {
    const { buildAtlas } = await atlasModule();
    const r = await related();
    const atlas = buildAtlas(core());
    const g = r.scopeItemRelations(atlas, 'scope:kyto:HIL 的 CM5 板型') as { group: string; rows: { other: string; clause?: string }[] }[];
    expect(g.map(x => [x.group, x.rows.map(y => y.other).join(',')])).toEqual([
      ['waits', 'scope:kyto:HIL 首版'],
      ['waited', 'scope:krepi:CM5 板级支持'],
      ['referenced', 'scope:kyto:HIL 输入注入与显示采集'],
    ]);
    expect(g[1].rows[0].clause).toBe('kyto 目标全集「HIL 的 CM5 板型」（kyto 0.2）');
    expect(r.prerequisiteTargets(g[0].rows, '「HIL 首版」')).toEqual(['scope:kyto:HIL 首版']);
    expect(r.prerequisiteTargets(g[0].rows, 'kyto 0.2 实例化（ADR-0039）')).toEqual([]);
    // Version summaries (aggregates) are not an item's relations.
    expect(r.scopeItemRelations(atlas, 'krepi@0.2')).toEqual([]);
  });
});
