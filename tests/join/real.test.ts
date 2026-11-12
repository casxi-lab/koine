// The whole pipeline (every extractor, the historical register rows and the join) on the real
// repositories, with casxi-build pinned to f0b5f3e (origin/main on 2026-11-12, after #338) so the
// spot-checked facts hold while origin/main moves on. Component repositories are read at their
// heads; the facts asserted about them (krepi#34, kalyx v0.1.0) are history and do not change.
// Skipped when casxi-build or the pinned commit is missing.
//
// Each fact below was checked by hand against the source documents at f0b5f3e.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Adr, Checkpoint, Criterion, Entity, Finding, OwnerDecision, PullRequest, Task, Version } from '../../shared/model.ts';
import { createContext, Snapshot, sourceRef, type ExtractCtx } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import type { JoinOutput } from '../../extractor/join.ts';
import { buildBundle } from '../../extractor/main.ts';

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
    expect(t.batches.find(b => b.n === 2)).toMatchObject({ kind: 'close', closes: true, checked: ['D1', 'D3', 'D4'], prs: ['krepi#34', 'krepi#39'] });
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
    expect(a.relations.map(r => `${r.type} ${r.to}`)).toEqual([
      'revises ADR-0004', 'revises ADR-0031', 'revises ADR-0036', 'supplements ADR-0036', 'partially-supersedes ADR-0036',
    ]);
    expect(a.path).toBe('docs/decisions/0039-kyto-form-families-and-cm5-platform.md');
    expect(out.shards[a.contentShard!]['ADR-0039']).toMatch(/^# ADR-0039/);
    expect(byId.has(a.path!)).toBe(false);
    const inbound = out.core.edges.filter(e => e.kind === 'adr' && e.to === 'ADR-0036' && e.from === 'ADR-0039').map(e => e.label).sort();
    expect(inbound).toEqual(['partially-supersedes', 'revises', 'supplements']);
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

  it('search.json stays within its budget', () => {
    const bytes = Buffer.byteLength(JSON.stringify(out.searchDocs));
    expect(bytes).toBeLessThanOrEqual(2_450_000);
    expect(out.searchDocs.some(d => d.kind === 'criterion')).toBe(false);
    expect(out.core.diagnostics.find(d => d.code === 'search-budget')?.level).toBe('info');
  });
});
