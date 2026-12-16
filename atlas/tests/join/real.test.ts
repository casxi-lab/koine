// The whole pipeline (every extractor, the historical register rows and the join) on the real
// repositories, with casxi-build pinned to f0b5f3e (origin/main on 2026-11-12, after #338) so the
// spot-checked facts hold while origin/main moves on. Component repositories are read at their
// heads; the facts asserted about them (krepi#34, kalyx v0.1.0) are history and do not change.
// Skipped when casxi-build or the pinned commit is missing.
//
// Each fact below was checked by hand against the source documents at f0b5f3e.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Adr, Checkpoint, Criterion, Entity, Finding, HistoryRecord, OwnerDecision, PullRequest, Task, Version } from '../../shared/model.ts';
import { createContext, Snapshot, sourceRef, type ExtractCtx } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import type { JoinOutput } from '../../extractor/join.ts';
import { buildBundle } from '../../extractor/main.ts';
import { titleOnly } from '../../extractor/search.ts';
import { SEARCH_SHARD_LIMIT } from '../../extractor/search-shards.ts';

const F0 = 'f0b5f3e0e43f89b3c6fa115017535b06ed71307b';
const BUILD_DIR = repoDir('casxi-build');
const available = isRepo(BUILD_DIR) && (await new GitRepo(BUILD_DIR, 'casxi-build').resolveRef(F0)) === F0;

describe.skipIf(!available)('the joined bundle at casxi-build f0b5f3e', () => {
  let out: JoinOutput;
  let byId: Map<string, Entity>;
  let close = () => {};
  const get = <T extends Entity>(id: string) => byId.get(id) as T;

  beforeAll(async () => {
    const opened = await createContext();
    close = opened.close;
    const base = opened.ctx!;
    const ctx: ExtractCtx = { ...base, buildHead: F0, snap: new Snapshot(base.build, F0), src: (p, l, e, a) => sourceRef('casxi-build', F0, p, l, e, a) };
    out = await buildBundle(ctx, { generatedAt: '2026-11-12T12:00:00-08:00' });
    byId = new Map(out.core.entities.map(e => [e.id, e]));
  }, 180_000);

  afterAll(() => close());

  it('matches the checker counts per stage plan and has no error diagnostics', () => {
    const count = (v: string) => [
      out.core.entities.filter(e => e.kind === 'milestone' && e.version === v).length,
      out.core.entities.filter(e => e.kind === 'task' && e.version === v && e.work !== 'CANCELLED').length,
      out.core.entities.filter(e => e.kind === 'checkpoint' && e.version === v).length,
    ];
    expect(count('krepi@0.1')).toEqual([19, 84, 5]);
    expect(count('kalyx@0.1')).toEqual([3, 15, 1]);
    expect(count('kalyx@0.2')).toEqual([13, 40, 1]);
    expect(count('kosmo@0.1')).toEqual([10, 36, 2]);
    expect(count('kyto@0.1')).toEqual([4, 14, 0]);
    // Work states as on the status pages at f0b5f3e.
    expect(get<Version>('krepi@0.1').counts).toEqual({ total: 84, complete: 20, inProgress: 1, blocked: 1, planned: 62 });
    expect(get<Version>('kalyx@0.2').counts).toEqual({ total: 40, complete: 8, inProgress: 2, blocked: 0, planned: 30 });
    expect(out.core.diagnostics.filter(d => d.level === 'error')).toEqual([]);
    const ids = out.core.entities.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('krepi/0.1/F03/T09: batch 1 ticks D2 with krepi#34; the close ticks D1, D3, D4', () => {
    const t = get<Task>('krepi/0.1/F03/T09');
    const b1 = t.batches.find(b => b.n === 1)!;
    expect(b1).toMatchObject({ record: 'progress/history/krepi/2026-11-10-f03-t09-batch1.md', kind: 'batch', checked: ['D2'], prs: ['krepi#34'], day: '2026-11-10' });
    // "## 批 2 — 交付：krepi PR #39": the close's PR; krepi#34 (批 1) is only mentioned there (data-adrs-records-3 d).
    expect(t.batches.find(b => b.n === 2)).toMatchObject({ kind: 'close', closes: true, checked: ['D1', 'D3', 'D4'], prs: ['krepi#39'] });
    expect(get<Criterion>('krepi/0.1/F03/T09#D2').checked).toEqual({ batch: 1, record: 'progress/history/krepi/2026-11-10-f03-t09-batch1.md', day: '2026-11-10', prs: ['krepi#34'] });
    expect(get<Criterion>('krepi/0.1/F03/T09#D3').progress[0]).toMatchObject({ batch: 1, done: 8, total: 16 });
    expect(get<Criterion>('krepi/0.1/F03/T09#D3').denominator).toMatchObject({ total: 16, record: 'progress/history/krepi/2026-11-10-f03-t09-start.md' });
    expect(t).toMatchObject({ work: 'COMPLETE', result: 'PASS', started: '2026-11-10', closed: '2026-11-10' });
    expect(t.prs.filter(p => p.startsWith('krepi#'))).toEqual(['krepi#34', 'krepi#39']);
    expect(get<PullRequest>('krepi#34').tasks).toEqual(['krepi/0.1/F03/T09']);
    // KD-129 is registered in T09's status note ("KD-129、KD-130 新登记").
    expect(get<Finding>('KD-129')).toMatchObject({ sourceTask: 'krepi/0.1/F03/T09', sourceFrom: 'note' });
    expect(t.findings).toEqual(expect.arrayContaining(['KD-129', 'KD-130']));
  });

  it('krepi/0.1/F00/T03: PLANNED → IN PROGRESS → COMPLETE/PASS', () => {
    const h = get<Task>('krepi/0.1/F00/T03').statusHistory;
    expect(h.map(x => [x.commit.slice(0, 7), x.work, x.result])).toEqual([
      ['115108a', 'PLANNED', 'NOT RUN'], ['eabe4f6', 'IN PROGRESS', 'NOT RUN'], ['43882c0', 'COMPLETE', 'PASS'],
    ]);
    expect(h.map(x => x.pr)).toEqual(['casxi-build#162', 'casxi-build#186', 'casxi-build#197']);
  });

  it('active slots follow 下一步 and TS-17 agrees; krepi/0.1/F00/T04 is BLOCKED and not active', () => {
    const active = (v: string) => out.core.entities.filter((e): e is Task => e.kind === 'task' && e.version === v && !!e.active).map(t => t.id).sort();
    expect(active('krepi@0.1')).toEqual(['krepi/0.1/F01/T04', 'krepi/0.1/F04/T08', 'krepi/0.1/V00/T07']);
    expect(active('kalyx@0.2')).toEqual(['kalyx/0.2/F01/T01', 'kalyx/0.2/F01/T02', 'kalyx/0.2/F03/T02']);
    expect(active('kosmo@0.1')).toEqual(['kosmo/0.1/F00/T00', 'kosmo/0.1/F00/T01', 'kosmo/0.1/F00/T02']);
    expect(active('kyto@0.1')).toEqual(['kyto/0.1/E00/T00', 'kyto/0.1/E00/T01', 'kyto/0.1/H00/T00']);
    expect(active('kalyx@0.1')).toEqual([]);
    expect(out.core.diagnostics.filter(d => d.code === 'active-slot-mismatch')).toEqual([]);
    expect(get<Task>('krepi/0.1/F00/T04')).toMatchObject({ work: 'BLOCKED', active: false, next: { ordinal: 3 } });
    expect(get<Task>('krepi/0.1/F00/T04').activeComputed).toBeUndefined();
    expect(get<Task>('krepi/0.1/F04/T08').activeLabel).toMatch(/^`krepi\/0\.1\/F04\/T08`（第 20 位，活动/);
  });

  it('ADR-0039: relations, PR #323, one entity with the document fields', () => {
    const a = get<Adr>('ADR-0039');
    expect(a.pr).toBe('casxi-build#323');
    // ADR-0036's 后续变更 note of partially-supersedes adds no relation (koine/0.3/A01/T00 D4).
    expect(a.relations.map(r => `${r.type} ${r.to}`)).toEqual([
      'revises ADR-0004', 'revises ADR-0031', 'revises ADR-0036', 'supplements ADR-0036',
    ]);
    expect(a.path).toBe('docs/decisions/0039-kyto-form-families-and-cm5-platform.md');
    expect(out.shards[a.contentShard!]['ADR-0039']).toMatch(/^# ADR-0039/);
    expect(byId.has(a.path!)).toBe(false);
    const inbound = out.core.edges.filter(e => e.kind === 'adr' && e.to === 'ADR-0036' && e.from === 'ADR-0039').map(e => e.label).sort();
    expect(inbound).toEqual(['revises', 'supplements']);
    expect(get<Adr>('ADR-0036').inbound.some(r => r.from === 'ADR-0039')).toBe(true);
    // The alias stub keeps its path as id.
    expect(get<Adr>('docs/decisions/0008-native-runtime-providers.md')).toMatchObject({ kind: 'adr', status: 'redirect', redirectTo: 'ADR-0009' });
  });

  it('a deleted KD finding exists with addedIn and removedIn', () => {
    expect(get<Finding>('KD-64')).toMatchObject({
      present: false, stateSource: 'deleted', state: 'resolved',
      addedIn: { commit: '9a6d9e8328c011a561dbd434d9f2560ae6be8079', pr: 'casxi-build#262' },
      removedIn: { commit: 'd3f6c5a72033b12b4b31efcf9b3f71573014e0ea', pr: 'casxi-build#301' },
    });
    expect(get<Finding>('KD-64').src!.sha.startsWith('d7f5240')).toBe(true);   // the page just before the deletion
    expect(get<Finding>('KD-64').text).toMatch(/^Charon 在被提取包中运行/);
    const deleted = out.core.entities.filter((e): e is Finding => e.kind === 'finding' && !e.present);
    expect(deleted.length).toBeGreaterThanOrEqual(42);
  });

  it('kalyx@0.1 is done with tag v0.1.0 at f9ca441', () => {
    expect(get<Version>('kalyx@0.1')).toMatchObject({ phase: 'done', tag: 'tag:kalyx/v0.1.0', counts: { total: 15, complete: 15 } });
    expect(get<Checkpoint>('kalyx@v0.1.0').tagged).toMatchObject({ sha: 'f9ca44142399372822d0e9193a47b87bdd9db8ee', day: '2026-11-07', entity: 'tag:kalyx/v0.1.0' });
    expect(get<Version>('kalyx@0.2').phase).toBe('active');
    expect(get<Version>('kyto@0.1').phase).toBe('planned');
    expect(get<Version>('krepi@0.2').phase).toBe('future');
  });

  it('OD-K03 is decided by ADR-0031', () => {
    expect(get<OwnerDecision>('OD-K03')).toMatchObject({ state: 'decided', present: false, removedIn: { pr: 'casxi-build#256' } });
    expect(get<OwnerDecision>('OD-K03').decidedBy).toContain('ADR-0031');
  });

  it('every criterion of a COMPLETE task is ticked, also when a start or decision record ticks it', () => {
    const unticked = out.core.entities
      .filter((e): e is Task => e.kind === 'task' && e.work === 'COMPLETE')
      .flatMap(t => t.criteria.filter(c => !get<Criterion>(c)?.checked));
    expect(unticked).toEqual([]);
    // "本批勾选：D1、D6（D2–D5 已在开工记录中取得）": the start record's 开工时已取得的结果.
    expect(get<Criterion>('krepi/0.1/F00/T00#D3').checked).toEqual({
      record: 'progress/history/krepi/2026-11-03-f00-t00-start.md', day: '2026-11-03', prs: ['casxi-build#162'], via: 'start-results', confidence: 'medium',
    });
    // "## krepi/0.1/F01/T00 … ADR PR 勾选：D3、D4、D5" in the F01 decision record.
    expect(get<Criterion>('krepi/0.1/F01/T00#D4').checked).toMatchObject({ record: 'progress/history/krepi/2026-11-05-f01-decisions.md', prs: ['casxi-build#179'], via: 'section-line' });
    expect(get<Criterion>('krepi/0.1/F01/T06#D3').checked).toMatchObject({ record: 'progress/history/krepi/2026-11-05-f01-decisions.md', via: 'section-line' });
    // The decision record registers KD-17–KD-22 in the T01 section, KD-23 in T00's, KD-24 in T06's.
    expect(get<Finding>('KD-17')).toMatchObject({ sourceTask: 'krepi/0.1/F01/T01', sourceFrom: 'record' });
    expect(get<Finding>('KD-23')).toMatchObject({ sourceTask: 'krepi/0.1/F01/T00' });
  });

  it('PR lists hold only plausible PRs', () => {
    const lists = out.core.entities.flatMap(e => e.kind === 'task' ? [...e.prs, ...e.batches.flatMap(b => b.prs)] : e.kind === 'record' && 'prs' in e ? e.prs : []);
    expect(lists.filter(id => /#0$/.test(id))).toEqual([]);
    expect(lists.filter(id => /^casxi-build#(?:1326|1412|1538)$/.test(id))).toEqual([]);
    expect(get<Task>('krepi/0.1/F03/T09').prs).not.toContain('krepi#0');
    // "位次为 #50、#51 …" in the 2026-11-08 plan change are queue positions.
    expect((get('progress/history/krepi/2026-11-08-plan-change.md') as { prs: string[] }).prs.filter(id => /^krepi#(?:5\d|6\d)$/.test(id))).toEqual([]);
  });

  it('frozen versions for archived stage plans; no event, edge or containment field points at a missing entity', () => {
    expect(get<Version>('cas@0.5')).toMatchObject({ phase: 'frozen', plan: 'plans/archive/cas-0.5.md', statusPage: 'progress/archive/cas-0.5.md', counts: { total: 81, complete: 81 } });
    expect(get<Version>('kyma@0.1')).toMatchObject({ phase: 'frozen', plan: 'plans/archive/kyma-0.1.md', statusPage: 'progress/archive/kyma-0.1.md' });
    expect(get<Task>('cas/0.5/F00/T00')).toMatchObject({ work: 'COMPLETE', result: 'PASS' });
    expect(get<Task>('kyma/0.1/F00/T00').active).toBeUndefined();
    for (const ev of out.timeline.events) expect(byId.has(ev.entity), ev.id).toBe(true);
    expect(out.timeline.events.find(e => e.kind === 'version-instantiated' && e.entity === 'kyma@0.1')).toBeDefined();
    const archived = out.timeline.events.find(e => (e as { subject?: string }).subject === 'system/M04/T00');
    expect(archived).toMatchObject({ entity: 'system' });
    expect(out.core.diagnostics.filter(d => d.code === 'join-dangling-ref' && d.level !== 'info')).toEqual([]);
  });

  // ---- what each task produced (the review's attribution findings) ----

  const rec = (path: string) => get<HistoryRecord>(`progress/history/${path}`);

  it('ADRs: same PR as the task\'s record, 交付, 记入; planning records that leave a task alone give it none', () => {
    // coverage-1, ux-desktop-2, data-adrs-records-2: "ADR-0040 也在这个 PR 中提交" (casxi-build#326).
    expect(get<Task>('krepi/0.1/F04/T08').adrs).toEqual(['ADR-0040']);
    expect(get<Task>('krepi/0.1/F04/T08').adrLinks).toEqual([{ adr: 'ADR-0040', via: ['record', 'same-pr'], record: 'progress/history/krepi/2026-11-11-f04-t08-start.md' }]);
    expect(rec('krepi/2026-11-11-f04-t08-start.md').adrs).toEqual(['ADR-0040']);
    // data-adrs-records-1: "不开工任何任务…；`krepi/0.1/F00/T00` 的 COMPLETE 不重开".
    expect(get<Task>('krepi/0.1/F00/T00').adrs).toEqual([]);
    expect(get<Task>('krepi/0.1/F00/T00').records).toEqual(['progress/history/krepi/2026-11-03-f00-t00-start.md', 'progress/history/krepi/2026-11-03-f00-t00-close.md']);
    expect(rec('krepi/2026-11-03-layout-tiers-checkpoints.md')).toMatchObject({ tasks: [], adrs: ['ADR-0019'] });
    expect(rec('krepi/2026-11-03-layout-tiers-checkpoints.md').task).toBeUndefined();
    expect(rec('krepi/2026-11-03-plan-change.md')).toMatchObject({ tasks: [], adrs: ['ADR-0018'] });
    // The F00/T04 split only cites ADR-0036 (added by #295).
    expect(get<Task>('krepi/0.1/F00/T04').adrs).toEqual([]);
    expect(rec('krepi/2026-11-10-f00-t04-split.md')).toMatchObject({ adrs: [], citedAdrs: ['ADR-0036', 'ADR-0031'] });
    // "负责人同日选定 A，…记入 ADR-0026": the stop record decided it.
    expect(get<Task>('kalyx/0.1/F01/T04').adrLinks).toEqual([{ adr: 'ADR-0026', via: ['record'], record: 'progress/history/kalyx/2026-11-06-f01-t04-stop.md' }]);
    // data-adrs-records-11: citations are not ADRs of the record.
    expect(rec('krepi/2026-11-08-plan-change.md').adrs).toEqual([]);
    expect(rec('maintenance/2026-11-10-kyto-public.md').adrs).toEqual([]);
    // A decision record and its ADR in one PR; ADR-0017 is not F00/T00's although #162 added both.
    expect(rec('krepi/2026-11-05-f01-decisions.md').adrs).toEqual(['ADR-0020', 'ADR-0021', 'ADR-0022']);
    expect(rec('krepi/2026-11-03-refoundation.md').adrs).toEqual(['ADR-0017']);
  });

  it('batch PRs: the delivery items and "本 PR"; baselines and other batches are mentions', () => {
    // data-adrs-records-3 (a): kosmo/0.1/F04/T02 was delivered by #327 (批 1, "交付：[显示栈提案] 原位修订") and #328.
    const k = get<Task>('kosmo/0.1/F04/T02');
    expect(k.batches.map(b => [b.n, b.kind, b.prs])).toEqual([[1, 'batch', ['casxi-build#327']], [2, 'close', ['casxi-build#328']]]);
    expect(get<Criterion>('kosmo/0.1/F04/T02#D1').checked?.prs).toEqual(['casxi-build#327']);
    expect(get<Criterion>('kosmo/0.1/F04/T02#D4').checked?.prs).toEqual(['casxi-build#328']);
    expect(rec('kosmo/2026-11-11-f04-t02-batch1.md').mentionedPrs).toEqual(['casxi-build#265', 'casxi-build#263', 'casxi-build#325', 'casxi-build#326']);
    // (b) "交付：本 PR 中的 ADR-0038": batch 1 is #319.
    expect(get<Task>('kalyx/0.2/F00/T01').batches.map(b => b.prs)).toEqual([['casxi-build#319'], ['kalyx#30']]);
    expect(get<Task>('kalyx/0.1/F01/T00').batches[0].prs).toEqual(['casxi-build#198']);
    expect(get<Task>('kalyx/0.2/F00/T02').batches[0].prs).toEqual(['casxi-build#311']);
    // (c) #333 is cited in batch 2 only to explain why KD-140 was deleted; the start lists its own PR.
    expect(get<Task>('krepi/0.1/F04/T08').batches.map(b => b.prs)).toEqual([['krepi#43'], ['krepi#44']]);
    expect(get<Criterion>('krepi/0.1/F04/T08#D2').checked?.prs).toEqual(['krepi#44']);
    expect(rec('krepi/2026-11-12-f04-t08-batch2.md')).toMatchObject({ prs: ['krepi#44'], mentionedPrs: ['casxi-build#333'] });
    expect(rec('krepi/2026-11-11-f04-t08-start.md').prs).toEqual(['casxi-build#326']);
    // (d) V00/T00's close delivered krepi#17; #10–#16 are the earlier batches'.
    expect(get<Task>('krepi/0.1/V00/T00').batches.map(b => b.prs.join())).toEqual(['krepi#10', 'krepi#12', 'krepi#13', 'krepi#14', 'krepi#15', 'krepi#16', 'krepi#17']);
    // Component PRs still list the records that only mention them.
    expect(get<PullRequest>('krepi#34').records).toEqual(expect.arrayContaining(['progress/history/krepi/2026-11-10-f03-t09-batch1.md', 'progress/history/krepi/2026-11-10-f03-t09-close.md']));
  });

  it('batch order: the stop before the close of the same number (data-adrs-records-8)', () => {
    expect(get<Task>('kalyx/0.1/F01/T04').batches.map(b => [b.n, b.kind])).toEqual([[1, 'stop'], [1, 'close']]);
    expect(get<Task>('kalyx/0.1/F02/T00').batches.map(b => [b.n, b.kind])).toEqual([[1, 'stop'], [1, 'close']]);
  });

  it('counters on the criterion whose denominator they count, never summed (data-adrs-records-7, -9)', () => {
    const v = (key: string) => get<Criterion>(`krepi/0.1/V00/T00#${key}`).progress.map(p => [p.batch, `${p.done}/${p.total}`]);
    expect(v('D2')).toEqual([[1, '9/93'], [2, '21/93'], [3, '48/93'], [4, '88/93'], [5, '88/93'], [6, '93/93']]);
    expect(v('D4')).toEqual([[4, '9/9']]);
    expect(v('D5')).toEqual([]);
    expect(get<Task>('krepi/0.1/V00/T00').batches.find(b => b.n === 4)!.progress).toEqual({ D2: '88/93', D4: '9/9' });
    const d5 = get<Criterion>('krepi/0.1/F04/T08#D5');
    expect(d5.denominator?.total).toBe(28);
    expect(d5.progress.slice(0, 2)).toEqual([
      { record: 'progress/history/krepi/2026-11-11-f04-t08-batch1.md', batch: 1, done: 7, total: 28, day: '2026-11-11', text: '7/28、1/4' },
      { record: 'progress/history/krepi/2026-11-12-f04-t08-batch2.md', batch: 2, done: 21, total: 28, day: '2026-11-12', text: '21/28、3/4' },
    ]);
    // "- D2：5 例。D3：2 例。D4：2 例。D5：2 例。" and "D1：…；D2：…共 65 行；D4：…" in one line each.
    expect(['D2', 'D3', 'D4', 'D5'].map(k => get<Criterion>(`kalyx/0.1/F01/T04#${k}`).denominator?.total)).toEqual([5, 2, 2, 2]);
    expect(get<Criterion>('kalyx/0.2/F00/T01#D1').denominator).toMatchObject({ text: '文法总表 9 项，兼容核对 4 行' });
    expect(get<Criterion>('kalyx/0.2/F00/T01#D1').denominator?.total).toBeUndefined();
    expect(get<Criterion>('kalyx/0.2/F00/T01#D2').denominator?.total).toBe(65);
    expect(get<Criterion>('kalyx/0.2/F00/T01#D4').denominator?.text).toMatch(/^契约 4 项与分工 1 条/);
  });

  it('budget use counts casxi-build PRs where the budget does, and keeps the records\' own figure (data-adrs-records-6)', () => {
    expect(get<Task>('kalyx/0.2/F00/T01').budgetUse).toMatchObject({ scope: 'with-build', used: 2, stated: { used: 2 } });
    expect(get<Task>('kosmo/0.1/F04/T02').budgetUse).toMatchObject({ scope: 'build', stated: { used: 1, text: '预算：S，1 批，用 1' } });
    expect(get<Task>('krepi/0.1/F01/T00').budgetUse).toMatchObject({ scope: 'with-build', used: 2, stated: { used: 2, limit: 2 } });
    expect(get<Task>('kalyx/0.2/V00/T01').budgetUse).toMatchObject({ scope: 'build', stated: { used: 1 } });
    expect(get<Task>('krepi/0.1/F03/T09').budgetUse).toMatchObject({ scope: 'components', used: 2, prs: ['krepi#34', 'krepi#39'] });
  });

  it('artifacts the records name, with the repository and the merge commit (data-adrs-records-4)', async () => {
    const paths = (id: string) => get<Task>(id).artifacts.map(a => `${a.repo}${a.sha ? `@${a.sha}` : ''}:${a.path}`);
    expect(paths('kalyx/0.1/F01/T04')).toEqual(expect.arrayContaining([
      'kalyx@0869cb7:src/term.rs', 'kalyx@0869cb7:src/term/', 'kalyx@0869cb7:docs/components/terms/contract.md', 'kalyx@0869cb7:tests/term_properties.rs',
    ]));
    expect(paths('kalyx/0.1/F00/T01')).toEqual(expect.arrayContaining(['kalyx@89f0630:vectors/r02.tsv', 'kalyx@89f0630:tests/vectors.rs', 'kalyx@89f0630:vectors/README.md']));
    // The close record's merge "以合并提交合入：krepi `786f3f4…`" pins its files; the workspace roots,
    // their lock files ("两者各有 `Cargo.lock`") and `.cargo/config.toml` are files that merge changed.
    expect(paths('krepi/0.1/F00/T01')).toEqual(expect.arrayContaining([
      'krepi@786f3f4:rust-toolchain.toml', 'krepi@786f3f4:toolchains.toml', 'krepi@786f3f4:.cargo/config.toml',
      'krepi@786f3f4:kernel/', 'krepi@786f3f4:user/', 'krepi@786f3f4:xtask/', 'krepi@786f3f4:kernel/Cargo.lock', 'krepi@786f3f4:user/Cargo.lock',
    ]));
    expect(get<Task>('krepi/0.1/F00/T01').batches[0].merges).toEqual(['krepi@786f3f4', 'kosmo@d69db12', 'kalyx@4bdc6db']);
    // "三仓共用同一份 `xtask/src/workflows.rs`": the file each repository's merge (the 合并提交 table) added.
    expect(paths('krepi/0.1/F00/T02')).toEqual(expect.arrayContaining(['krepi@80b53df:xtask/src/workflows.rs', 'kosmo@e603a8b:xtask/src/workflows.rs', 'kalyx@28b6f50:xtask/src/workflows.rs']));
    // "由 `64200e1` 入库（`…/calibration.json`）" and "（入库为 `xtask/src/formal/fixtures/classify/`）".
    expect(paths('krepi/0.1/V00/T06')).toEqual(expect.arrayContaining(['krepi@e823ddc:verification/qualification/calibration/mutants/calibration.json', 'krepi@9cc19e6:xtask/src/formal/fixtures/classify/']));
    // Paths relative to a stated directory: "`docs/domains/boot-platform/README.md`…；`boot/requirements.md`",
    // "顶层 `tools/` 工作区（…自带 `Cargo.lock`）", the SHA-256 table after "`docs/domains/objects-capabilities/` 下".
    expect(paths('krepi/0.1/F02/T00')).toEqual(expect.arrayContaining(['krepi@a655ec6:docs/domains/boot-platform/boot/requirements.md', 'krepi@a655ec6:docs/domains/boot-platform/boot/contract.md']));
    expect(paths('krepi/0.1/F02/T00').some(p => /^krepi(?:@[0-9a-f]+)?:boot\//.test(p) || p.includes('@71af8f7'))).toBe(false);
    expect(paths('krepi/0.1/F00/T03')).toEqual(expect.arrayContaining(['krepi@02d9ef4:tools/Cargo.lock']));
    expect(paths('krepi/0.1/F00/T03')).not.toContain('krepi@02d9ef4:Cargo.lock');
    expect(paths('krepi/0.1/F03/T07')).toEqual(expect.arrayContaining(['krepi@5e3c8d8:docs/domains/objects-capabilities/capabilities/contract.md']));
    expect(paths('krepi/0.1/F03/T07').some(p => /:(?:objects|capabilities)\//.test(p))).toBe(false);
    // "`src/number/migration.rs` 的 2 例不在分母内": not an artifact.
    expect(paths('kalyx/0.1/F01/T03').some(p => p.endsWith('migration.rs'))).toBe(false);
    // The repository-creation task (the start record's 仓库 | 提交 | 文件 table) pins the three
    // repositories' initial commits, which their main no longer reaches since the history was
    // rewritten: the pins are dropped whether or not a clone still holds those objects, and the files
    // are read at each repository's head.
    expect(paths('krepi/0.1/F00/T00')).toEqual(expect.arrayContaining(['krepi:AGENTS.md', 'kosmo:docs/scope.md', 'kalyx:README.md']));
    const unreachable: string[] = [];
    for (const a of get<Task>('krepi/0.1/F00/T00').artifacts.filter(x => x.sha)) {
      const git = new GitRepo(repoDir(a.repo), a.repo);
      if ((await git.tryRun(['merge-base', '--is-ancestor', a.sha!, 'origin/main'])) === undefined) unreachable.push(`${a.repo}@${a.sha}:${a.path}`);
      git.close();
    }
    expect(unreachable).toEqual([]);
    // Basenames under a directory named elsewhere are not top-level files.
    expect(out.core.entities.filter((e): e is Task => e.kind === 'task').flatMap(t => t.artifacts).some(a => /^(?:lib|main|mod)\.rs$/.test(a.path))).toBe(false);
    // 24 of 44 had none before. This one names its file only as a basename (`positive_compare_tests.rs`).
    const empty = out.core.entities.filter((e): e is Task => e.kind === 'task' && e.work === 'COMPLETE' && /^(krepi|kalyx|kosmo)\//.test(e.id) && e.artifacts.length === 0);
    expect(empty.map(t => t.id).sort()).toEqual(['kalyx/0.2/F01/T00']);
  });

  it('a batch lists the merge commits of its own PRs only, tables and 合并提交 lines included (verify data-adrs-records-3)', () => {
    const merges = (id: string) => get<Task>(id).batches.map(b => [b.n, b.merges]);
    // Summaries of earlier batches ("#10 → `cc61130` … #17 → `b7c2b5d`"), main merged into the branch
    // ("把 main `dc973a0`（#34）机械合入") and another task's PR ("同期的 krepi #21 … 合并为 main `e88909c`").
    expect(merges('krepi/0.1/V00/T00').at(-1)).toEqual([7, ['krepi@b7c2b5d']]);
    expect(merges('krepi/0.1/F03/T09')).toEqual([[1, ['krepi@dc973a0']], [2, ['krepi@8af7f86']]]);
    expect(merges('krepi/0.1/F03/T07')).toEqual([[1, ['krepi@0f2fc85']], [2, ['krepi@5e3c8d8']]]);
    expect(merges('krepi/0.1/F02/T00')[0]).toEqual([1, ['krepi@a655ec6']]);
    // The 合并提交 column of the closing record's table, and "合并：…合并提交 `2c8928a…`".
    expect(merges('krepi/0.1/F00/T03').at(-1)).toEqual([3, ['krepi@93473d1']]);
    expect(merges('krepi/0.1/F01/T00').at(-1)).toEqual([2, ['krepi@2c8928a']]);
    // The start record cites krepi #18 → `71af8f7` as context: no merge of its own.
    expect((byId.get('progress/history/krepi/2026-11-08-f02-t00-start.md') as HistoryRecord).merges).toEqual([]);
    // Every batch merge is the merge commit (git) of one of the batch's PRs.
    const prOfMerge = new Map(out.core.entities.filter((e): e is PullRequest => e.kind === 'pr' && !!e.mergeCommit).map(p => [`${p.repo}@${p.mergeCommit!.slice(0, 7)}`, p.id]));
    const foreign = out.core.entities.filter((e): e is Task => e.kind === 'task')
      .flatMap(t => t.batches.flatMap(b => b.merges.filter(m => prOfMerge.has(m) && !b.prs.includes(prOfMerge.get(m)!)).map(m => `${t.id} ${b.n} ${m}`)));
    expect(foreign).toEqual([]);
  });

  it('a record\'s registered findings are those whose source record it is (verify regressions)', () => {
    // "已有两入口登记 CD-15": the start record added with the CD-15 row (#337).
    expect(get<Finding>('CD-15').sourceRecord).toBe('progress/history/kalyx/2026-11-12-f01-t02-start.md');
    expect((byId.get('progress/history/kalyx/2026-11-12-f01-t02-start.md') as HistoryRecord).findings).toContain('CD-15');
    const records = out.core.entities.filter((e): e is HistoryRecord => e.kind === 'record');
    const disagree = out.core.entities.filter((e): e is Finding => e.kind === 'finding').filter(f => {
      const listing = records.filter(r => r.findings.includes(f.id)).map(r => r.id);
      return f.sourceRecord && byId.get(f.sourceRecord)?.kind === 'record' ? listing.join() !== f.sourceRecord : listing.length > 0;
    }).map(f => f.id);
    expect(disagree).toEqual([]);
  });

  it('finding sources: never a record added after the row; the record of the adding PR wins (data-registers-8, -9, ux-mobile-7)', () => {
    expect(get<Finding>('KD-25')).toMatchObject({ sourceTask: 'krepi/0.1/F01/T00', sourceRecord: 'progress/history/krepi/2026-11-05-f01-t00-security-page.md' });
    expect(get<Task>('krepi/0.1/F02/T00').findings).not.toContain('KD-25');
    expect(rec('krepi/2026-11-08-f02-t00-batch1.md')).toMatchObject({ findings: [], resolves: ['KD-16', 'KD-25', 'KD-45'] });
    for (const id of ['KD-171', 'KD-172']) expect(get<Finding>(id)).toMatchObject({ sourceTask: 'krepi/0.1/F04/T08', sourceRecord: 'progress/history/krepi/2026-11-12-f04-t08-batch2.md' });
    expect(get<Finding>('KD-80').sourceRecord).toBe('progress/history/krepi/2026-11-09-f01-t02-decisions.md');
    expect(get<Finding>('KD-103').sourceRecord).toBe('progress/history/krepi/2026-11-10-f02-t04-close.md');
  });

  it('negated and future statements are not resolutions; the baseline repository of a backticked owner/repo (data-adrs-records-11)', () => {
    expect(rec('kyto/2026-11-10-reinstantiation.md').resolves).toEqual(['OD-M01']);
    expect(rec('kyto/2026-11-10-reinstantiation.md').baseline).toContain('kyma@3dd6dd9');
    expect(rec('maintenance/2026-11-10-kyto-public.md').resolves).toEqual([]);
    expect(rec('krepi/2026-11-12-f04-t08-batch2.md').resolves).toEqual(['KD-140']);
    expect(rec('krepi/2026-11-10-f03-t09-close.md').resolves).not.toContain('KD-104');
  });

  it('ADR-0036 has no in-page anchor as a basis document (data-adrs-records-12)', () => {
    expect(get<Adr>('ADR-0036').basisDocs ?? []).not.toContain('docs/decisions/');
    // adrs.ts no longer produces one, so the join's guard has nothing to drop.
    expect(get<Adr>('ADR-0036').basisDocs).toEqual([]);
    expect(out.core.diagnostics.filter(d => d.code === 'join-adr-basis-anchor')).toEqual([]);
  });

  it('owner decisions and ADRs list the same pairs, each with its evidence (data-adrs-records-10, data-registers-1)', () => {
    const ods = out.core.entities.filter((e): e is OwnerDecision => e.kind === 'owner-decision');
    const adrs = out.core.entities.filter((e): e is Adr => e.kind === 'adr' && 'concludes' in e);
    const pairs = (xs: string[]) => xs.sort();
    expect(pairs(ods.flatMap(o => (o.decidedBy ?? []).filter(id => id.startsWith('ADR-')).map(id => `${id}→${o.id}`))))
      .toEqual(pairs(adrs.flatMap(a => a.concludes.map(od => `${a.id}→${od}`))));
    const link = (od: string, id: string) => get<OwnerDecision>(od).decidedByLinks?.find(l => l.id === id);
    // The status page pairs them (分别) and the F01 decision record says "OD-K12 已由 ADR-0020 作出结论";
    // ADR-0020 and ADR-0021 do not name the OD themselves. ADR-0022 does ("对 OD-K14 … 作出结论").
    expect(link('OD-K12', 'ADR-0020')).toEqual({ id: 'ADR-0020', via: ['register', 'record'], confidence: 'high' });
    expect(link('OD-K13', 'ADR-0021')).toEqual({ id: 'ADR-0021', via: ['register', 'record'], confidence: 'high' });
    expect(link('OD-K14', 'ADR-0022')).toMatchObject({ via: expect.arrayContaining(['adr-text', 'register', 'record', 'adr-mentions']), confidence: 'high' });
    expect(['OD-K12', 'OD-K13', 'OD-K14'].map(id => get<OwnerDecision>(id).decidedBy!.filter(x => x.startsWith('ADR-')))).toEqual([['ADR-0020'], ['ADR-0021'], ['ADR-0022']]);
    // ADR-0024 决策 14 and ADR-0030's 状态 conclude them in their own text.
    expect(get<Adr>('ADR-0024').concludesLinks!.map(l => [l.od, l.via.includes('adr-text'), l.confidence])).toEqual([
      ['OD-K06', true, 'high'], ['OD-K09', true, 'high'], ['OD-K10', true, 'high'],
    ]);
    expect(get<Adr>('ADR-0030').concludes).toEqual(['OD-U01', 'OD-U02', 'OD-U04', 'OD-U05']);
    expect(link('OD-U02', 'ADR-0030')!.via).toEqual(['register', 'adr-mentions']);
    for (const o of ods) expect((o.decidedByLinks ?? []).map(l => l.id)).toEqual(o.decidedBy ?? []);
  });

  it('kosmo keeps the state progress/README.md gives as readmeState (data-registers-11)', () => {
    expect(get<Entity & { state: string; readmeState?: string }>('kosmo')).toMatchObject({ state: 'active', readmeState: 'planned' });
    expect(get<Entity & { readmeState?: string }>('krepi').readmeState).toBeUndefined();
  });

  it('scope items are mentioned by their 「名称」', () => {
    const from = (id: string) => (out.backlinks[id] ?? []).map(b => b.from);
    expect(from('scope:kyto:HIL 的 CM5 板型')).toEqual(expect.arrayContaining(['ADR-0036', 'ADR-0039', 'plans/kyto.md']));
    expect((out.backlinks['scope:kyto:HIL 的 CM5 板型'] ?? []).some(b => b.from === get<Entity>('scope:kyto:HIL 的 CM5 板型').src?.path && b.line === get<Entity>('scope:kyto:HIL 的 CM5 板型').src?.line)).toBe(false);
  });

  it('every search shard stays within its limit, without the entities of the frozen projects', () => {
    const { manifest, docs } = out.searchShards;
    expect(manifest.limit).toBe(SEARCH_SHARD_LIMIT);
    expect(manifest.shards.length).toBeGreaterThan(1);
    manifest.shards.forEach((s, i) => {
      expect(Buffer.byteLength(JSON.stringify(docs[i])), s.file).toBe(s.bytes);
      expect(s.bytes, s.file).toBeLessThanOrEqual(SEARCH_SHARD_LIMIT);
    });
    expect(docs.flat()).toHaveLength(out.searchDocs.length);
    expect(out.searchDocs.some(d => d.kind === 'criterion')).toBe(false);
    // One search-budget per shard, all info, and none for the whole.
    const budget = out.core.diagnostics.filter(d => d.code === 'search-budget');
    expect(budget.map(d => d.message).sort()).toEqual(manifest.shards.map(s => `${s.file} ${s.bytes} bytes of ${SEARCH_SHARD_LIMIT}`).sort());
    expect(budget.every(d => d.level === 'info')).toBe(true);
    // System and CAS are frozen: their entities are found by id and title only.
    expect(['system', 'cas'].map(p => get<Entity & { state: string }>(p).state)).toEqual(['frozen', 'frozen']);
    const hidden = titleOnly(out.core.entities);
    expect(out.core.entities.filter(e => e.project === 'cas' && hidden(e)).length).toBeGreaterThan(100);
    expect(out.searchDocs.filter(d => hidden(get<Entity>(d.id)))).toEqual([]);
    expect(get<Task>('cas/0.5/F00/T00')?.kind).toBe('task');
    expect(out.searchDocs.some(d => d.id === 'cas/0.5/F00/T00')).toBe(false);
  });
});
