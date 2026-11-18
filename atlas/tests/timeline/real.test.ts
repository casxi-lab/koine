// buildTimeline on the real casxi-build history, pinned to c7bdb98 (the commit docs/design.md §5
// gives the checker counts for), so the assertions hold while origin/main moves on. Skipped when
// the repository is not present.
//
// The first build uses the shared parse cache (.cache/parsed, as `npm run sync` does), so it is
// warm in the steady state and does not load the machine while other suites run. Set
// CASXI_ATLAS_TEST_COLD=1 to start from an empty cache and measure the cold build (≈8 s).

import { rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { PullRequest } from '../../shared/model.ts';
import { createContext, Snapshot, sourceRef, type ExtractCtx } from '../../extractor/lib/context.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import { buildTimeline, type TimelineResult } from '../../extractor/timeline.ts';

const C7 = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';
const COLD = process.env.CASXI_ATLAS_TEST_COLD === '1';
const CACHE = fileURLToPath(new URL(`../../.cache/test-timeline-${process.pid}/`, import.meta.url));

describe.skipIf(!isRepo(repoDir('casxi-build')))('buildTimeline on casxi-build c7bdb98', () => {
  let r: TimelineResult;
  let ctx: ExtractCtx;
  let close = () => {};
  let coldMs = 0, warmMs = 0, warm: TimelineResult;
  const before = process.env.CASXI_ATLAS_CACHE;

  beforeAll(async () => {
    const opened = await createContext({ keys: ['casxi-build'] });
    close = opened.close;
    const base = opened.ctx!;
    ctx = { ...base, buildHead: C7, snap: new Snapshot(base.build, C7), src: (p, l, e, a) => sourceRef('casxi-build', C7, p, l, e, a) };
    // First build (cold with CASXI_ATLAS_TEST_COLD=1), then a warm one: targets < 30 s and a few seconds.
    if (COLD) process.env.CASXI_ATLAS_CACHE = CACHE;
    let t = performance.now();
    r = await buildTimeline(ctx);
    coldMs = performance.now() - t;
    t = performance.now();
    warm = await buildTimeline(ctx);
    warmMs = performance.now() - t;
  }, 120_000);

  afterAll(async () => {
    close();
    if (!COLD) return;
    if (before === undefined) delete process.env.CASXI_ATLAS_CACHE;
    else process.env.CASXI_ATLAS_CACHE = before;
    await rm(CACHE, { recursive: true, force: true });
  });

  it('is fast (cold < 30 s, warm < 5 s), and the cache changes nothing', () => {
    expect(coldMs).toBeLessThan(30_000);
    expect(warmMs).toBeLessThan(5_000);
    expect(warm).toEqual(r);
  });

  it('lists the first-parent commits oldest first and produces no error diagnostics', () => {
    const { commits } = r.timeline;
    expect(commits.length).toBe(434);
    expect(commits[0].sha.startsWith('0164816')).toBe(true);
    expect(commits[commits.length - 1].sha).toBe(C7);
    expect(r.part.diagnostics.filter(d => d.level === 'error')).toEqual([]);
    const ts = r.timeline.events.map(e => Date.parse(e.t));
    for (let i = 1; i < ts.length; i++) expect(ts[i]).toBeGreaterThanOrEqual(ts[i - 1]);
    expect(new Set(r.timeline.events.map(e => e.id)).size).toBe(r.timeline.events.length);
  });

  it('reconstructs the sample transitions of survey git.md §3', () => {
    const at = (id: string) => r.statusHistory[id].map(c => [c.commit.slice(0, 7), c.work, c.result]);
    expect(at('krepi/0.1/F00/T03')).toEqual([
      ['115108a', 'PLANNED', 'NOT RUN'], ['eabe4f6', 'IN PROGRESS', 'NOT RUN'], ['43882c0', 'COMPLETE', 'PASS'],
    ]);
    expect(r.statusHistory['krepi/0.1/F00/T03'][1].t).toBe('2026-11-05T23:25:13-08:00');   // 11-06T07:25Z
    expect(r.statusHistory['krepi/0.1/F00/T03'][2].t).toBe('2026-11-06T04:09:42-08:00');   // 11-06T12:09Z
    expect(at('krepi/0.1/F00/T04').at(-1)).toEqual(['0afa9fa', 'BLOCKED', 'NOT RUN']);
    expect(r.statusHistory['krepi/0.1/F00/T04'].at(-1)!.t).toBe('2026-11-11T00:18:34-08:00');   // 11-11T08:18Z
    const blocked = r.timeline.events.find(e => e.kind === 'task-status' && e.entity === 'krepi/0.1/F00/T04' && e.to === 'BLOCKED / NOT RUN')!;
    expect(blocked).toMatchObject({ commit: expect.stringMatching(/^0afa9fa/), pr: 'casxi-build#314', project: 'krepi', from: 'PLANNED / NOT RUN', day: '2026-11-11' });
  });

  it('marks renumbered rows as task-removed with a note (krepi V00/T01–T03, kyto F00)', () => {
    const removed = r.timeline.events.filter(e => e.kind === 'task-removed' && !e.entity.startsWith('cas/'));
    expect(removed.map(e => `${e.commit.slice(0, 7)} ${e.entity}`)).toEqual([
      '2544a88 krepi/0.1/V00/T01', '2544a88 krepi/0.1/V00/T02', '2544a88 krepi/0.1/V00/T03',
      'f74825c kyto/0.1/F00', 'f74825c kyto/0.1/F00/T00', 'f74825c kyto/0.1/F00/T01',
    ]);
    expect(removed[0].note).toBe('从 progress/projects/krepi-0.1.md 删去；同一提交新增 59 个 krepi/0.1 编号，可能为重新编号；编号对照见 plans/krepi-id-migration.md');
    expect(removed[3].note).toMatch(/^从 progress\/projects\/kyto-0\.1\.md 删去；同一提交新增 \d+ 个 kyto\/0\.1 编号，可能为重新编号$/);
    expect(r.statusHistory['kyto/0.1/F00/T00'].at(-1)).toMatchObject({ removed: true, commit: expect.stringMatching(/^f74825c/) });
    // Archiving a page (system.md → progress/archive at #162) removes nothing.
    expect(r.timeline.events.filter(e => e.kind === 'task-removed' && e.entity.startsWith('system/'))).toEqual([]);
  });

  it('ends with the checker counts (check-docs.py at c7bdb98)', () => {
    const last = (v: string) => r.timeline.burnup[v].at(-1)!;
    expect(last('krepi@0.1')).toEqual({ day: '2026-11-11', total: 84, complete: 20, inProgress: 1, blocked: 1 });
    expect(last('kalyx@0.1')).toEqual({ day: '2026-11-11', total: 15, complete: 15, inProgress: 0, blocked: 0 });
    expect(last('kalyx@0.2')).toEqual({ day: '2026-11-11', total: 40, complete: 8, inProgress: 0, blocked: 0 });
    expect(last('kosmo@0.1')).toEqual({ day: '2026-11-11', total: 36, complete: 1, inProgress: 0, blocked: 0 });
    expect(last('kyto@0.1')).toEqual({ day: '2026-11-11', total: 14, complete: 0, inProgress: 0, blocked: 0 });
    expect(Object.keys(r.timeline.burnup).sort()).toEqual(['cas@0.5', 'kalyx@0.1', 'kalyx@0.2', 'kosmo@0.1', 'krepi@0.1', 'kyma@0.1', 'kyto@0.1']);
  });

  it('keeps day-by-day counts of the frozen versions, without cancelled tasks (data-timeline-3)', () => {
    const at = (v: string, day: string) => r.timeline.burnup[v].find(p => p.day === day);
    // progress/projects/cas-0.5.md at 8a909e3, the last commit of 11-04: 94 rows, 81 COMPLETE,
    // 12 IN PROGRESS, 1 BLOCKED. 6494d74 (11-06) cancelled 13 of them and added 47 CANCELLED rows.
    expect(at('cas@0.5', '2026-11-04')).toEqual({ day: '2026-11-04', total: 94, complete: 81, inProgress: 12, blocked: 1 });
    expect(r.timeline.burnup['cas@0.5'].at(-1)).toEqual({ day: '2026-11-11', total: 81, complete: 81, inProgress: 0, blocked: 0 });
    // kyma-0.1.md lists 3 PLANNED tasks from 11-08 (founding) until it was archived.
    expect(r.timeline.burnup['kyma@0.1'][0]).toEqual({ day: '2026-11-08', total: 3, complete: 0, inProgress: 0, blocked: 0 });
    expect(at('kyma@0.1', '2026-11-09')).toEqual({ day: '2026-11-09', total: 3, complete: 0, inProgress: 0, blocked: 0 });
  });

  it('keeps the last open row of decided owner decisions (data-registers-6)', () => {
    // OD-K04 left the open table in casxi-build#273 (bf2106d); the row before read
    // "| OD-K04 | 0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc | krepi/0.1/F01/T02、krepi/0.1/F05/T00 | …".
    const row = r.registerTimes['OD-K04'].lastRow!;
    expect(row).toMatchObject({ question: '0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc', page: 'progress/projects/krepi-0.1.md' });
    expect(row.concerns).toContain('`krepi/0.1/F01/T02`');
    expect(row.concerns).toContain('`krepi/0.1/F05/T00`');
    expect(row.recommendation).toMatch(/^`krepi\/0\.1\/F05\/T00` 按 newlib 搬运/);
    expect(row.title).toBe('0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc');
    // Open at c7bdb98: the row is the current one.
    expect(r.registerTimes['OD-K05'].lastRow?.title).toBe('Linear：恢复同步，还是在跟踪约定里明确停用');
  });

  it('has sane burn-up series: daily, contiguous, monotonic completion, parts within the total', () => {
    for (const [v, series] of Object.entries(r.timeline.burnup)) {
      expect(series.length, v).toBeGreaterThan(0);
      for (let i = 0; i < series.length; i++) {
        const p = series[i];
        expect(p.complete + p.inProgress + p.blocked, `${v} ${p.day}`).toBeLessThanOrEqual(p.total);
        if (i > 0) {
          const d = (Date.parse(`${p.day}T00:00:00Z`) - Date.parse(`${series[i - 1].day}T00:00:00Z`)) / 86_400_000;
          expect(d, `${v} ${p.day}`).toBe(1);
          expect(p.complete, `${v} ${p.day}`).toBeGreaterThanOrEqual(series[i - 1].complete);
        }
      }
    }
    expect(r.timeline.burnup['krepi@0.1'][0].day).toBe('2026-11-03');
    expect(r.timeline.burnup['kalyx@0.2'][0].day).toBe('2026-11-08');
  });

  it('builds PullRequest #336', () => {
    const pr = r.part.entities.find(e => e.id === 'casxi-build#336') as PullRequest;
    expect(pr).toMatchObject({
      kind: 'pr', repo: 'casxi-build', number: 336, branch: 'docs/kalyx-f03-t00-close',
      title: 'docs(kalyx): close kalyx/0.2/F03/T00', mergedAt: '2026-11-11T20:07:51-08:00', mergeCommit: C7,
      tasks: ['kalyx/0.2/F03/T00'], records: ['progress/history/kalyx/2026-11-11-f03-t00-close.md'],
      url: 'https://github.com/erthoaers/casxi-build/pull/336', project: 'kalyx',
    });
    expect(pr.files).toEqual([
      'progress/history/kalyx/2026-11-11-f03-t00-batch1.md', 'progress/history/kalyx/2026-11-11-f03-t00-close.md',
      'progress/history/kalyx/2026-11-11-f03-t01-close.md', 'progress/projects/kalyx-0.2.md',
    ]);
    const prs = r.part.entities.filter(e => e.kind === 'pr');
    // 335 merged PRs on first-parent main, minus #3, #5 and #50 whose merge subjects carry no number.
    expect(prs.length).toBe(332);
    expect(r.part.entities.filter(e => e.kind === 'commit').length).toBe(434 - 332);
    // Same branch name, different versions: the touched status page decides.
    expect((r.part.entities.find(e => e.id === 'casxi-build#194') as PullRequest).tasks).toEqual(['kalyx/0.1/F00/T00']);
    expect((r.part.entities.find(e => e.id === 'casxi-build#313') as PullRequest).tasks).toEqual(['kalyx/0.2/F00/T00']);
    // Empty merge body (krepi merges of 2026-11-08): the oldest branch commit stands in.
    expect(r.part.entities.find(e => e.id === 'casxi-build#240')).toMatchObject({ titleFrom: 'branch-commit', tasks: ['krepi/0.1/V00/T09'] });
    const c240 = r.timeline.commits.find(c => c.pr === 'casxi-build#240')!;
    expect(c240.title).toBe((r.part.entities.find(e => e.id === 'casxi-build#240') as PullRequest).title);
    expect(c240.title.startsWith('Merge pull request')).toBe(false);
  });

  it('records registers, documents and checkpoints', () => {
    const ev = r.timeline.events;
    const count = (kind: string, prefix: string) => ev.filter(e => e.kind === kind && e.entity.startsWith(prefix)).length;
    // Survey status.md §6: krepi-0.1.md shows 162 KD additions and 40 deletions; CD-04 deleted once.
    expect(count('finding-added', 'KD-')).toBe(162);
    expect(count('finding-removed', 'KD-')).toBe(40);
    expect(ev.filter(e => e.kind === 'finding-removed' && e.entity.startsWith('CD-')).map(e => e.entity)).toEqual(['CD-04']);
    expect(r.registerTimes['KD-82']).toBeUndefined();   // registered and deleted inside one PR
    // No false delete/re-add (non-first-parent traversal produced them for KD-27, KD-67, KD-68).
    for (const id of ['KD-27', 'KD-67', 'KD-68']) expect(r.registerTimes[id].removedIn, id).toBeUndefined();
    const openK = Object.entries(r.registerTimes).filter(([id, t]) => id.startsWith('OD-K') && !t.removedIn).map(([id]) => id).sort();
    expect(openK).toEqual(['OD-K02', 'OD-K05', 'OD-K08', 'OD-K11']);
    expect(ev.filter(e => e.kind === 'version-instantiated').map(e => e.entity)).toEqual(
      ['cas@0.5', 'krepi@0.1', 'kalyx@0.1', 'kalyx@0.2', 'kosmo@0.1', 'kyma@0.1', 'kyto@0.1']);
    expect(ev.filter(e => e.kind === 'checkpoint-tagged').map(e => `${e.entity} ${e.from} → ${e.to}`)).toEqual([
      'kalyx@v0.1.0 未打 → b07e0c5', 'kalyx@v0.1.0 b07e0c5 → f9ca441',
    ]);
    expect(count('adr-added', 'ADR-')).toBe(40);   // 41 files; 0008-native-runtime-providers.md is the alias stub
    expect(ev.filter(e => e.kind === 'record-added').length).toBe(514);
    expect(ev.find(e => e.kind === 'adr-added' && e.entity === 'ADR-0036')).toMatchObject({ title: '新增 ADR-0036：kyma 并入 kyto，HIL 归入 kyto' });
  });

  it('gives created/lastChanged for every Markdown file at the head', async () => {
    const md = await ctx.snap.listMarkdown();
    expect(Object.keys(r.pathTimes).sort()).toEqual(md);
    expect(md.length).toBe(699);
    expect(r.pathTimes['progress/archive/system.md']).toMatchObject({
      created: { commit: expect.stringMatching(/^4c36768/) },
      renamedFrom: ['progress/projects/system.md'],
    });
    expect(r.pathTimes['progress/history/kalyx/2026-11-11-f03-t00-close.md']).toMatchObject({
      created: { commit: C7, pr: 'casxi-build#336', t: '2026-11-11T20:07:51-08:00' }, changes: 1,
    });
    expect(r.part.diagnostics.filter(d => d.code === 'timeline-path-unknown')).toEqual([]);
  });
});
