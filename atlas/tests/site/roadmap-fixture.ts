// A small synthetic bundle for the roadmap unit tests (tests/site/roadmap-*.test.ts): krepi 0.1 in
// two checkpoint segments, kyto 0.1 without checkpoints (milestones H00, E00, M00), kyto 0.2 not
// instantiated, and the frozen predecessors casxi-cas and kyma.
//
// The site modules are loaded by computed paths (their own imports use the site's path aliases,
// which this config does not resolve); only modules without runtime alias imports are loaded.

import type { Core, Edge, Entity, EntityId, StatusChange, StatusCounts, Work } from '../../shared/model.ts';

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;

export interface AtlasLike {
  core: Core;
  get(id: EntityId | undefined): Entity | undefined;
  getAs(id: EntityId | undefined, kind: string): Entity | undefined;
  ofKind(kind: string): Entity[];
  byProject: Map<string, Entity[]>;
  docs: Map<EntityId, Entity>;
}

// The parts of the site modules' types the tests use.
export interface RoadEdgeLike {
  id: string; group: string; from: string; to: string; fromCard: string; toCard: string; items: Edge[];
  constrains: boolean; prose?: boolean; timing?: string; label: string; scope?: boolean; supplies?: boolean;
  against?: boolean; dropped?: string; cross: boolean; number?: number;
}
export interface RoadmapModelLike {
  units: Map<string, { rank: number; card: string; heldBy?: RoadEdgeLike[]; milestones?: string[] }>;
  cardById: Map<string, { units: string[]; twoWay?: string[]; firstRank: number; lastRank: number }>;
  edges: RoadEdgeLike[];
  dropped: { key: string }[];
  unitOfEntity: Map<string, string>;
}
export interface RoadmapOptionsLike { future: boolean; frozen: boolean; repos: boolean; segments: boolean; scopeRank?: boolean }
export interface CardChangeLike {
  count: number; byKind: Record<string, number>; units: Map<string, number>; isNew: boolean; events: { e: { day: string } }[];
}
export interface StateViewLike {
  projectPhase(p: Entity): string;
  projectCounts(p: Entity): StatusCounts | undefined;
  projectFirstDay(p: Entity): string | undefined;
}

export const atlasModule = () => import(/* @vite-ignore */ site('data/atlas.ts')) as Promise<{ buildAtlas(core: Core): AtlasLike }>;
export const modelModule = () =>
  import(/* @vite-ignore */ site('views/roadmap/model.ts')) as Promise<{
    buildRoadmap(atlas: AtlasLike, options: RoadmapOptionsLike): RoadmapModelLike;
    unitName(model: RoadmapModelLike, unit: string, atlas: AtlasLike): string;
    unitEntity(model: RoadmapModelLike, unit: string): string;
    prerequisiteEnds(atlas: AtlasLike, e: RoadEdgeLike): string[];
    waitText(model: RoadmapModelLike, atlas: AtlasLike, e: RoadEdgeLike): string;
  }>;
export const changesModule = () =>
  import(/* @vite-ignore */ site('views/roadmap/changes.ts')) as Promise<{
    roadmapChanges<E>(atlas: AtlasLike, model: RoadmapModelLike, events: E[], inPeriod: (e: E) => boolean): { cards: Map<string, CardChangeLike>; total: number };
    hasChange(c: CardChangeLike | undefined): boolean;
  }>;
export const stateViewModule = () =>
  import(/* @vite-ignore */ site('views/roadmap/stateView.ts')) as Promise<{ buildStateView(atlas: AtlasLike, day: string | undefined): StateViewLike }>;

const e = (x: Record<string, unknown>) => x as unknown as Entity;

export const T = (day: string, hm = '12:00') => `${day}T${hm}:00-08:00`;
export const hist = (...h: [day: string, work: Work][]): StatusChange[] => h.map(([d, w]) => ({ t: T(d), commit: `c${d}`, work: w }));

function task(id: string, checkpoint?: string, history: StatusChange[] = hist(['2026-11-01', 'PLANNED'])) {
  const [project, ver, ms] = id.split('/');
  const last = history[history.length - 1];
  return e({
    id, kind: 'task', project, title: id, version: `${project}@${ver}`, milestone: `${project}/${ver}/${ms}`, checkpoint,
    deps: [], adrs: [], work: last.work, statusHistory: history, criteria: [],
  });
}
const crit = (task: string, n: number) => e({ id: `${task}#D${n}`, kind: 'criterion', task, project: task.split('/')[0], title: `D${n}` });
const milestone = (id: string, tasks: string[]) => {
  const [project, ver] = id.split('/');
  return e({ id, kind: 'milestone', project, title: `${id} 标题`, version: `${project}@${ver}`, tasks, statusHistory: [], work: 'PLANNED' });
};
const version = (id: string, x: Record<string, unknown>) => {
  const [project, v] = id.split('@');
  return e({
    id, kind: 'version', project, version: v, title: `${project} ${v}`, order: Number(v) * 10, instantiated: false, checkpoints: [],
    milestones: [], stages: [], scopeItems: [], phase: 'future', ...x,
  });
};

export interface FixtureOptions {
  /** The krepi dev.1 → kyto H00 prerequisite: from a table / labelled clause (true) or prose (false); absent when undefined. */
  h00?: boolean;
  extraEdges?: Edge[];
  extraEntities?: Entity[];
}

export function fixtureCore(o: FixtureOptions = {}): Core {
  const entities: Entity[] = [
    e({ id: 'krepi', kind: 'project', project: 'krepi', title: 'krepi', state: 'active', versions: ['krepi@0.1'], currentVersion: 'krepi@0.1' }),
    e({ id: 'kyto', kind: 'project', project: 'kyto', title: 'kyto', state: 'active', versions: ['kyto@0.1', 'kyto@0.2'], currentVersion: 'kyto@0.1' }),
    e({
      id: 'cas', kind: 'project', project: 'cas', title: 'casxi-cas', state: 'frozen', successor: 'kalyx', versions: ['cas@0.5'],
      frozenAt: { day: '2026-11-05', ref: 'f2d2fba', adr: 'ADR-0024' },
    }),
    e({
      id: 'kyma', kind: 'project', project: 'kyma', title: 'kyma', state: 'archived', successor: 'kyto', versions: ['kyma@0.1'],
      frozenAt: { day: '2026-11-10', ref: '3dd6dd9', adr: 'ADR-0036' },
    }),
    version('krepi@0.1', { instantiated: true, phase: 'active', checkpoints: ['krepi@v0.1.0-dev.1', 'krepi@v0.1.0'], milestones: ['krepi/0.1/F00', 'krepi/0.1/F01'] }),
    version('kyto@0.1', { instantiated: true, phase: 'active', milestones: ['kyto/0.1/H00', 'kyto/0.1/E00', 'kyto/0.1/M00'] }),
    version('kyto@0.2', {}),
    version('cas@0.5', { instantiated: true, phase: 'frozen', milestones: ['cas/0.5/F04'] }),
    version('kyma@0.1', { instantiated: true, phase: 'frozen', milestones: ['kyma/0.1/F00'] }),
    e({ id: 'krepi@v0.1.0-dev.1', kind: 'checkpoint', project: 'krepi', version: 'krepi@0.1', tag: 'v0.1.0-dev.1', title: 'dev.1', tasks: ['krepi/0.1/F00/T04'] }),
    e({ id: 'krepi@v0.1.0', kind: 'checkpoint', project: 'krepi', version: 'krepi@0.1', tag: 'v0.1.0', title: 'gate', tasks: ['krepi/0.1/F01/T04'] }),
    milestone('krepi/0.1/F00', ['krepi/0.1/F00/T04']),
    milestone('krepi/0.1/F01', ['krepi/0.1/F01/T04']),
    milestone('kyto/0.1/H00', ['kyto/0.1/H00/T00']),
    milestone('kyto/0.1/E00', ['kyto/0.1/E00/T00']),
    milestone('kyto/0.1/M00', ['kyto/0.1/M00/T01']),
    milestone('cas/0.5/F04', ['cas/0.5/F04/T00', 'cas/0.5/F04/T01']),
    milestone('kyma/0.1/F00', ['kyma/0.1/F00/T00']),
    task('krepi/0.1/F00/T04', 'krepi@v0.1.0-dev.1', hist(['2026-11-01', 'PLANNED'], ['2026-11-10', 'BLOCKED'])),
    task('krepi/0.1/F01/T04', 'krepi@v0.1.0'),
    task('kyto/0.1/H00/T00', undefined, hist(['2026-11-10', 'PLANNED'], ['2026-11-11', 'IN PROGRESS'])),
    task('kyto/0.1/E00/T00', undefined, hist(['2026-11-10', 'PLANNED'])),
    task('kyto/0.1/M00/T01', undefined, hist(['2026-11-10', 'PLANNED'])),
    // casxi-cas: live until its freeze on 11-05 (one task complete, one in progress on 11-04).
    task('cas/0.5/F04/T00', undefined, hist(['2026-10-09', 'IN PROGRESS'], ['2026-10-20', 'COMPLETE'])),
    task('cas/0.5/F04/T01', undefined, hist(['2026-10-09', 'PLANNED'], ['2026-11-02', 'IN PROGRESS'], ['2026-11-06', 'CANCELLED'])),
    // kyma: first named on 11-08, archived on 11-10, never started.
    task('kyma/0.1/F00/T00', undefined, hist(['2026-11-08', 'PLANNED'])),
    crit('krepi/0.1/F00/T04', 4),
    crit('krepi/0.1/F01/T04', 4),
    crit('kyto/0.1/E00/T00', 4),
    crit('kyto/0.1/E00/T00', 5),
    crit('kyto/0.1/M00/T01', 1),
    crit('kyto/0.1/M00/T01', 4),
    e({ id: 'KD-1', kind: 'finding', project: 'krepi', title: 'KD-1', version: 'krepi@0.1', sourceTask: 'krepi/0.1/F01/T04' }),
    e({ id: 'KD-2', kind: 'finding', project: 'krepi', title: 'KD-2', version: 'krepi@0.1' }),
    e({ id: 'ADR-0040', kind: 'adr', project: 'kyto', title: 'ADR-0040', projects: ['kyto'], delivers: [] }),
    ...(o.extraEntities ?? []),
  ];
  const edges: Edge[] = [
    { from: 'kyto@0.1', to: 'kyto@0.2', kind: 'sequence', structured: true },
    { from: 'kyma', to: 'kyto@0.1', kind: 'sequence', structured: true },
    // E00 waits on krepi's v0.1.0 (a table row).
    { from: 'kyto/0.1/E00/T00#D5', to: 'krepi/0.1/F01/T04#D4', kind: 'criterion-prereq', structured: true, label: 'krepi/0.1/F01/T04 的 ADR 已合入' },
    // E00 and M00 wait on each other (criterion level, inside kyto 0.1).
    { from: 'kyto/0.1/E00/T00#D5', to: 'kyto/0.1/M00/T01#D4', kind: 'criterion-prereq', structured: true },
    { from: 'kyto/0.1/M00/T01#D1', to: 'kyto/0.1/E00/T00#D4', kind: 'criterion-prereq', structured: true },
    ...(o.h00 === undefined
      ? []
      : [{ from: 'krepi/0.1/F00/T04#D4', to: 'kyto/0.1/H00', kind: 'criterion-prereq', structured: o.h00, ...(o.h00 ? { declared: true } : {}), label: 'HIL 首版' } as Edge]),
    ...(o.extraEdges ?? []),
  ];
  return { schema: 1, generatedAt: T('2026-11-12'), repos: [], entities, edges, diagnostics: [] };
}
