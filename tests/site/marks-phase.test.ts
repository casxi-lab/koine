// Timeline starts and closes, and frozen versions as of a past day:
// - the timeline's 开工 / 关闭 metrics count the extractor's ChangeEvent.marks, so a row first listed
//   already started together with its start record counts, and a reopen or history import does not;
// - the compare view counts a row listed already closed between A and B as 关闭, not 新增;
// - a frozen or archived version's phase on a past day comes from Version.phaseHistory: cas 0.5 on
//   2026-11-04 is 进行中 with 81 of 94 tasks done, not 已冻结 0/0; kyma 0.1 before 2026-11-08 did
//   not exist yet ('future').

import { describe, expect, it } from 'vitest';
import type { ChangeEvent, Core, Entity, Version } from '../../shared/model.ts';

interface AtlasLike { get(id: string | undefined): Entity | undefined }
const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...a: any[]) => any;
const events = () => import(/* @vite-ignore */ site('views/timeline/events.ts')) as Promise<Record<string, Fn> & { METRICS: Record<string, { test: Fn }> }>;
const asof = () => import(/* @vite-ignore */ site('data/asof.ts')) as Promise<Record<string, Fn>>;
const atlasModule = () => import(/* @vite-ignore */ site('data/atlas.ts')) as Promise<{ buildAtlas(core: Core): AtlasLike }>;
const atlasAtModule = () => import(/* @vite-ignore */ site('views/atlasAt.ts')) as Promise<{ atlasAt(a: AtlasLike, day?: string): AtlasLike }>;

const ev = (x: Partial<ChangeEvent> & { id: string }): ChangeEvent => ({ t: '2026-11-07T10:00:00-08:00', day: '2026-11-07', commit: 'c', kind: 'task-status', entity: 'krepi/0.1/F00/T01', title: '', ...x });

describe('task starts and closes', () => {
  it('follow the marks, not the from/to states', async () => {
    const m = await events();
    const start = m.METRICS['task-started'].test;
    const close = m.METRICS['task-closed'].test;
    // First listed already IN PROGRESS with its start record (同日补登): a start.
    const added = { ...ev({ id: 'a', kind: 'task-added', to: 'IN PROGRESS / NOT RUN', marks: ['task-started'] }), kind: 'task-added' };
    // PLANNED → IN PROGRESS again after a reopen: no mark, not a start.
    const reopen = { ...ev({ id: 'b', from: 'PLANNED / NOT RUN', to: 'IN PROGRESS / NOT RUN' }), fromWork: 'PLANNED', toWork: 'IN PROGRESS' };
    // PLANNED → COMPLETE in one commit: both.
    const both = ev({ id: 'c', from: 'PLANNED / NOT RUN', to: 'COMPLETE / PASS', marks: ['task-started', 'task-closed'] });
    expect([start(added), close(added)]).toEqual([true, false]);
    expect([start(reopen), close(reopen)]).toEqual([false, false]);
    expect([start(both), close(both)]).toEqual([true, true]);
  });

  it('the compare view counts rows listed already closed between A and B as 关闭', async () => {
    const m = await events();
    const feed = [
      ev({ id: 'x', kind: 'task-added', entity: 'krepi', subject: 'krepi/0.1/F00/T02', day: '2026-11-06', to: 'COMPLETE / PASS', marks: ['task-started', 'task-closed'] }),
      ev({ id: 'y', kind: 'task-added', entity: 'krepi/0.1/F00/T03', day: '2026-11-06', to: 'COMPLETE / PASS' }),
      ev({ id: 'z', entity: 'krepi/0.1/F00/T04', day: '2026-11-09', marks: ['task-started'] }),
    ];
    const marks = m.taskMarksBetween(feed, '2026-11-05', '2026-11-07');
    expect([...marks.closed]).toEqual(['krepi/0.1/F00/T02']);
    expect([...marks.started]).toEqual(['krepi/0.1/F00/T02']);
    const absent = { exists: false };
    const done = { exists: true, work: 'COMPLETE', result: 'PASS' };
    expect(m.compareChange(absent, done, { started: true, closed: true })).toBe('closed');
    // A history import (no record with it) stays 新增.
    expect(m.compareChange(absent, done, { started: false, closed: false })).toBe('added');
    expect(m.compareChange(absent, { exists: true, work: 'IN PROGRESS' }, { started: true, closed: false })).toBe('started');
    expect(m.compareChange({ exists: true, work: 'PLANNED' }, { exists: true, work: 'IN PROGRESS' })).toBe('started');
  });
});

const cas = {
  id: 'cas@0.5', kind: 'version', project: 'cas', title: 'cas 0.5', version: '0.5', order: 0, phase: 'frozen', instantiated: true,
  checkpoints: [], milestones: ['cas/0.5/M01'], scopeItems: [], stages: [],
  counts: { total: 2, complete: 2, inProgress: 0, blocked: 0, planned: 0 }, cancelled: 1,
  phaseHistory: [{ day: '2026-10-14', phase: 'active' }, { day: '2026-11-05', phase: 'frozen' }],
} as unknown as Version;

describe('frozen versions on a past day', () => {
  it('historyPhaseAt and phaseAt read Version.phaseHistory', async () => {
    const a = await asof();
    expect(a.historyPhaseAt(cas, '2026-10-01')).toBe('future');
    expect(a.historyPhaseAt(cas, '2026-11-04')).toBe('active');
    expect(a.historyPhaseAt(cas, '2026-11-05')).toBe('frozen');
    expect(a.phaseAt(cas, '2026-11-04', {})).toBe('active');
    expect(a.phaseAt(cas, undefined, {})).toBe('frozen');
    // A live version has no history: undefined, its phase comes from its counts.
    expect(a.historyPhaseAt({ phaseHistory: undefined }, '2026-11-04')).toBeUndefined();
  });

  it('the as-of atlas counts a frozen version’s tasks and takes its phase from the history', async () => {
    const { buildAtlas } = await atlasModule();
    const { atlasAt } = await atlasAtModule();
    const task = (n: number, hist: { t: string; work: string }[]) => ({
      id: `cas/0.5/M01/T0${n}`, kind: 'task', project: 'cas', title: `T0${n}`, version: 'cas@0.5', milestone: 'cas/0.5/M01', stream: 'M',
      deliverable: '', deps: [], depsRaw: '', criteria: [], excludes: '', budget: { raw: '' }, work: hist[hist.length - 1].work, result: 'NOT RUN',
      statusHistory: hist.map((h, i) => ({ ...h, commit: `c${i}` })), records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [],
    });
    const core = {
      schema: 1, generatedAt: '2026-11-12T00:00:00-08:00', repos: [], diagnostics: [], edges: [],
      entities: [
        { id: 'cas', kind: 'project', project: 'cas', title: 'cas', displayName: 'casxi-cas', role: '', state: 'frozen', versions: ['cas@0.5'], frozenAt: { day: '2026-11-05' } },
        cas,
        { id: 'cas/0.5/M01', kind: 'milestone', project: 'cas', title: 'M01', version: 'cas@0.5', stream: 'M', number: '01', outcome: '', closeCondition: '', tasks: ['cas/0.5/M01/T01', 'cas/0.5/M01/T02', 'cas/0.5/M01/T03'], work: 'COMPLETE', result: 'PASS', statusHistory: [] },
        task(1, [{ t: '2026-10-14T10:00:00-07:00', work: 'COMPLETE' }]),
        task(2, [{ t: '2026-10-14T10:00:00-07:00', work: 'IN PROGRESS' }, { t: '2026-11-05T10:00:00-08:00', work: 'COMPLETE' }]),
        task(3, [{ t: '2026-10-20T10:00:00-07:00', work: 'IN PROGRESS' }, { t: '2026-11-05T10:00:00-08:00', work: 'CANCELLED' }]),
      ],
    } as unknown as Core;
    const atlas = buildAtlas(core);
    const v4 = atlasAt(atlas, '2026-11-04').get('cas@0.5') as Version;
    expect([v4.phase, v4.counts?.complete, v4.counts?.total, v4.cancelled]).toEqual(['active', 1, 3, undefined]);
    const v6 = atlasAt(atlas, '2026-11-06').get('cas@0.5') as Version;
    expect([v6.phase, v6.counts?.complete, v6.counts?.total, v6.cancelled]).toEqual(['frozen', 2, 2, 1]);
    const v0 = atlasAt(atlas, '2026-10-01').get('cas@0.5') as Version;
    expect([v0.phase, v0.counts]).toEqual(['future', undefined]);
  });
});
