// The overview's 总计完成 tile (totalProgress in src/views/overview/model.ts): the tasks of every
// version of the active projects, cancelled rows left out, frozen projects left out, closed
// versions included, and on a past day the counts of that day, read as 当前版本完成 reads them
// (versionState: the burn-up series, or the tasks' status histories for a version without one).
// And predecessorAt, which the cards of the frozen projects and the project page read: whether such a
// project existed on a past day, was frozen by then, and its phase before.

import { describe, expect, it } from 'vitest';
import type { Core, Entity, StatusCounts, Timeline } from '../../shared/model.ts';

interface AtlasLike { get(id: string | undefined): Entity | undefined }
interface TotalLike { counts: StatusCounts; versions: { id: string }[]; projects: { id: string }[] }
const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
const atlasModule = () => import(/* @vite-ignore */ site('data/atlas.ts')) as Promise<{ buildAtlas(core: Core): AtlasLike }>;
const modelModule = () =>
  import(/* @vite-ignore */ site('views/overview/model.ts')) as Promise<{
    totalProgress(atlas: AtlasLike, asOf: string | undefined, burnup: Timeline['burnup'] | undefined): TotalLike;
    predecessorAt(atlas: AtlasLike, p: Entity, asOf: string | undefined, burnup: Timeline['burnup'] | undefined): { exists: boolean; frozen: boolean; phase?: string };
  }>;

const T = (day: string) => `${day}T12:00:00-08:00`;
const counts = (total: number, complete: number, inProgress = 0, blocked = 0): StatusCounts =>
  ({ total, complete, inProgress, blocked, planned: total - complete - inProgress - blocked });

function task(id: string, history: [day: string, work: string][]) {
  const [project, ver, ms] = id.split('/');
  return {
    id, kind: 'task', project, title: id, version: `${project}@${ver}`, milestone: `${project}/${ver}/${ms}`, stream: ms[0],
    deliverable: '', deps: [], depsRaw: '', criteria: [], excludes: '', budget: { raw: '' }, work: history[history.length - 1][1],
    result: 'NOT RUN', statusHistory: history.map(([d, w], i) => ({ t: T(d), commit: `c${i}`, work: w })),
    records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [],
  };
}

function version(id: string, phase: string, c: StatusCounts | undefined, milestones: string[], extra: Record<string, unknown> = {}) {
  const [project, v] = id.split('@');
  return {
    id, kind: 'version', project, title: `${project} ${v}`, version: v, order: 0, phase, instantiated: !!c,
    checkpoints: [], milestones, scopeItems: [], stages: [], counts: c, ...extra,
  };
}

const milestone = (id: string, tasks: string[]) => {
  const [project, ver, ms] = id.split('/');
  return {
    id, kind: 'milestone', project, title: ms, version: `${project}@${ver}`, stream: ms[0], number: ms.slice(1), outcome: '',
    closeCondition: '', tasks, work: 'PLANNED', result: 'NOT RUN', statusHistory: [],
  };
};

const project = (id: string, state: string, versions: string[], currentVersion?: string) =>
  ({ id, kind: 'project', project: id, title: id, displayName: id, role: '', state, versions, currentVersion });

// krepi: 0.1 current, without a burn-up series (counted from its tasks on a past day), one row
// cancelled on 11-10; 0.2 not instantiated. kalyx: 0.1 closed (done), 0.2 current, both with
// series; 0.3 has only a cancelled row. casxi-cas: frozen, its rows never counted.
const krepiTasks = [
  task('krepi/0.1/F00/T00', [['2026-11-03', 'PLANNED'], ['2026-11-05', 'IN PROGRESS'], ['2026-11-09', 'COMPLETE']]),
  task('krepi/0.1/F00/T01', [['2026-11-03', 'PLANNED']]),
  task('krepi/0.1/F00/T02', [['2026-11-03', 'PLANNED'], ['2026-11-10', 'CANCELLED']]),
  task('krepi/0.1/F01/T00', [['2026-11-08', 'PLANNED'], ['2026-11-08', 'BLOCKED']]),
];
const kalyx1 = [
  task('kalyx/0.1/M00/T00', [['2026-11-06', 'IN PROGRESS'], ['2026-11-07', 'COMPLETE']]),
  task('kalyx/0.1/M00/T01', [['2026-11-06', 'PLANNED'], ['2026-11-12', 'COMPLETE']]),
];
const kalyx2 = [
  task('kalyx/0.2/A00/T00', [['2026-11-08', 'IN PROGRESS'], ['2026-11-20', 'COMPLETE']]),
  task('kalyx/0.2/A00/T01', [['2026-11-08', 'PLANNED']]),
  task('kalyx/0.2/A00/T02', [['2026-11-08', 'PLANNED'], ['2026-11-15', 'CANCELLED']]),
];
const kalyx3 = [task('kalyx/0.3/B00/T00', [['2026-11-20', 'CANCELLED']])];
const casTasks = [
  task('cas/0.5/M01/T01', [['2026-10-14', 'COMPLETE']]),
  task('cas/0.5/M01/T02', [['2026-10-14', 'IN PROGRESS'], ['2026-11-05', 'COMPLETE']]),
];

const core = {
  schema: 1, generatedAt: T('2026-11-30'), repos: [], diagnostics: [], edges: [],
  entities: [
    project('krepi', 'active', ['krepi@0.1', 'krepi@0.2'], 'krepi@0.1'),
    project('kalyx', 'active', ['kalyx@0.1', 'kalyx@0.2', 'kalyx@0.3'], 'kalyx@0.2'),
    { ...project('cas', 'frozen', ['cas@0.5']), frozenAt: { day: '2026-11-05' } },
    project('kamp', 'repo-only', []),
    version('krepi@0.1', 'active', counts(3, 1, 0, 1), ['krepi/0.1/F00', 'krepi/0.1/F01'], { cancelled: 1 }),
    version('krepi@0.2', 'future', undefined, []),
    version('kalyx@0.1', 'done', counts(2, 2), ['kalyx/0.1/M00']),
    version('kalyx@0.2', 'active', counts(2, 1), ['kalyx/0.2/A00'], { cancelled: 1 }),
    version('kalyx@0.3', 'planned', counts(0, 0), ['kalyx/0.3/B00'], { cancelled: 1 }),
    version('cas@0.5', 'frozen', counts(2, 2), ['cas/0.5/M01'], { phaseHistory: [{ day: '2026-10-14', phase: 'active' }, { day: '2026-11-05', phase: 'frozen' }] }),
    milestone('krepi/0.1/F00', krepiTasks.slice(0, 3).map(t => t.id)),
    milestone('krepi/0.1/F01', [krepiTasks[3].id]),
    milestone('kalyx/0.1/M00', kalyx1.map(t => t.id)),
    milestone('kalyx/0.2/A00', kalyx2.map(t => t.id)),
    milestone('kalyx/0.3/B00', kalyx3.map(t => t.id)),
    milestone('cas/0.5/M01', casTasks.map(t => t.id)),
    ...krepiTasks, ...kalyx1, ...kalyx2, ...kalyx3, ...casTasks,
  ],
} as unknown as Core;

// The extractor's daily series (cancelled rows left out), for the versions that have one.
const point = (day: string, total: number, complete: number, inProgress = 0, blocked = 0) => ({ day, total, complete, inProgress, blocked });
const burnup = {
  'kalyx@0.1': [point('2026-11-06', 2, 0, 1), point('2026-11-07', 2, 1), point('2026-11-12', 2, 2)],
  'kalyx@0.2': [point('2026-11-08', 3, 0, 1), point('2026-11-15', 2, 0, 1), point('2026-11-20', 2, 1)],
  'cas@0.5': [point('2026-10-14', 2, 1, 1), point('2026-11-05', 2, 2)],
} as unknown as Timeline['burnup'];

const ids = (xs: { id: string }[]) => xs.map(x => x.id);

describe('totalProgress (总计完成)', () => {
  it('sums every version of the active projects, closed versions included and cancelled rows left out', async () => {
    const atlas = (await atlasModule()).buildAtlas(core);
    const { totalProgress } = await modelModule();
    const t = totalProgress(atlas, undefined, burnup);
    // krepi 0.1 (3 rows besides the cancelled one) + kalyx 0.1 (closed) + kalyx 0.2 (one cancelled).
    expect(t.counts).toEqual({ total: 7, complete: 4, inProgress: 0, blocked: 1, planned: 2 });
    expect(ids(t.versions)).toEqual(['krepi@0.1', 'kalyx@0.1', 'kalyx@0.2']);
    expect(ids(t.projects)).toEqual(['krepi', 'kalyx']);
  });

  it('leaves frozen and repo-only projects, versions without tasks and only-cancelled versions out', async () => {
    const atlas = (await atlasModule()).buildAtlas(core);
    const { totalProgress } = await modelModule();
    const t = totalProgress(atlas, undefined, burnup);
    expect(ids(t.versions)).not.toContain('cas@0.5');
    expect(ids(t.versions)).not.toContain('krepi@0.2');
    expect(ids(t.versions)).not.toContain('kalyx@0.3');
    expect(ids(t.projects)).not.toContain('cas');
    expect(ids(t.projects)).not.toContain('kamp');
    // On 11-04 the frozen cas 0.5 was still live, and still not counted.
    expect(ids(totalProgress(atlas, '2026-11-04', burnup).versions)).toEqual(['krepi@0.1']);
  });

  it('recomputes the counts from the states of an as-of day', async () => {
    const atlas = (await atlasModule()).buildAtlas(core);
    const { totalProgress } = await modelModule();
    // 11-07: krepi 0.1 from its tasks (T00 in progress, T01 and T02 planned; F01/T00 not listed
    // yet), kalyx 0.1 from its series; kalyx 0.2 not instantiated yet.
    const d7 = totalProgress(atlas, '2026-11-07', burnup);
    expect(d7.counts).toEqual({ total: 5, complete: 1, inProgress: 1, blocked: 0, planned: 3 });
    expect(ids(d7.versions)).toEqual(['krepi@0.1', 'kalyx@0.1']);
    expect(ids(d7.projects)).toEqual(['krepi', 'kalyx']);
    // 11-10: krepi T02 cancelled that day (left out), kalyx 0.2's series has started.
    const d10 = totalProgress(atlas, '2026-11-10', burnup);
    expect(d10.counts).toEqual({ total: 3 + 2 + 3, complete: 1 + 1, inProgress: 1, blocked: 1, planned: 1 + 1 + 2 });
    expect(ids(d10.versions)).toEqual(['krepi@0.1', 'kalyx@0.1', 'kalyx@0.2']);
    // A version with a series is read from it even where its tasks' histories differ (as kyto 0.1's
    // series has 2 rows on 2026-11-08, before its tasks have any): kalyx 0.1's series completes
    // both rows on 11-07, and kalyx 0.2's starts that day with one row.
    const ahead = {
      ...burnup,
      'kalyx@0.1': [point('2026-11-06', 2, 0, 1), point('2026-11-07', 2, 2)],
      'kalyx@0.2': [point('2026-11-07', 1, 0), ...burnup['kalyx@0.2']],
    } as unknown as Timeline['burnup'];
    const a7 = totalProgress(atlas, '2026-11-07', ahead);
    expect(a7.counts).toEqual({ total: 6, complete: 2, inProgress: 1, blocked: 0, planned: 3 });
    expect(ids(a7.versions)).toEqual(['krepi@0.1', 'kalyx@0.1', 'kalyx@0.2']);
    // Before any row existed: nothing counted, no project named.
    const d1 = totalProgress(atlas, '2026-11-01', burnup);
    expect([d1.counts.total, d1.versions.length, d1.projects.length]).toEqual([0, 0, 0]);
    // The latest day of the series agrees with the bundle's counts.
    expect(totalProgress(atlas, '2026-11-30', burnup).counts).toEqual(totalProgress(atlas, undefined, burnup).counts);
  });
});

describe('predecessorAt (a frozen or archived project on a past day)', () => {
  it('says when it did not exist yet, its phase before the freeze, and frozen from that day on', async () => {
    // kyma: archived, its rows planned on 11-08. casxi-system: frozen, without versions, first named on 10-02.
    const kymaTasks = [task('kyma/0.1/S00/T00', [['2026-11-08', 'PLANNED']])];
    const old = {
      ...core,
      entities: [
        ...core.entities,
        { ...project('kyma', 'archived', ['kyma@0.1']), frozenAt: { day: '2026-11-12' } },
        version('kyma@0.1', 'frozen', counts(1, 0), ['kyma/0.1/S00']),
        milestone('kyma/0.1/S00', kymaTasks.map(t => t.id)),
        ...kymaTasks,
        { ...project('system', 'frozen', []), frozenAt: { day: '2026-10-20' } },
        { id: 'progress/history/system/2026-10-02-s.md', kind: 'record', recordKind: 'other', project: 'system', title: 's', day: '2026-10-02' },
      ],
    } as unknown as Core;
    const atlas = (await atlasModule()).buildAtlas(old);
    const { predecessorAt } = await modelModule();
    const at = (id: string, day?: string) => predecessorAt(atlas, atlas.get(id)!, day, burnup);
    const absent = { exists: false, frozen: false }, frozen = { exists: true, frozen: true };
    expect(at('kyma', '2026-11-07')).toEqual(absent);
    expect(at('kyma', '2026-11-08')).toEqual({ exists: true, frozen: false, phase: 'planned' });
    expect(at('kyma', '2026-11-11')).toEqual({ exists: true, frozen: false, phase: 'planned' });
    expect(at('kyma', '2026-11-12')).toEqual(frozen);
    // With a series and a phase history: active until the day before the freeze.
    expect(at('cas', '2026-11-04')).toEqual({ exists: true, frozen: false, phase: 'active' });
    expect(at('cas', '2026-11-05')).toEqual(frozen);
    // Without versions: from the first day any source names it, and no phase.
    expect(at('system', '2026-10-01')).toEqual(absent);
    expect(at('system', '2026-10-02')).toEqual({ exists: true, frozen: false, phase: undefined });
    expect(at('system', '2026-10-20')).toEqual(frozen);
    // Now, whatever the freeze day.
    expect(['kyma', 'cas', 'system'].map(id => at(id))).toEqual([frozen, frozen, frozen]);
  });
});
