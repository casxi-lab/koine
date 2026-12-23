// Real-repository tests: the plans of casxi-build at c7bdb98 (the snapshot whose counts
// check-docs.py printed: krepi 19 milestones / 84 tasks / 5 checkpoints / 3 cancelled, kalyx 0.1
// 3/15/1, kalyx 0.2 13/40/1, kosmo 10/36/2, kyto 4/14/0, capabilities 23, interfaces 26), and
// extractPlans at the current head (no error diagnostics). Skipped when casxi-build is missing.

import { afterAll, describe, expect, it } from 'vitest';
import type { Checkpoint, Edge, Entity, Milestone, Project, ScopeItem, Task } from '../../shared/model.ts';
import { createContext, parseCtx } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { tableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import { extractPlans, parsePlans, planPaths, type PlanVersion } from '../../extractor/sources/plans.ts';

const BUILD_DIR = repoDir('casxi-build');
const PINNED = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';

const of = <T extends Entity>(es: Entity[], kind: T['kind']) => es.filter(e => e.kind === kind) as T[];

/** check_krepi_stages.py's guardrail-2 figure: the most cross-milestone handoff rows one task receives in its project. */
function maxHandoffs(edges: Edge[], project: string): number {
  const recv = new Map<string, Set<string>>();
  for (const e of edges) {
    if (e.kind !== 'handoff' || !e.structured || ![e.from, e.to].every(x => x.startsWith(`${project}/`)) || !/\/T\d\d$/.test(e.to)) continue;
    const ms = (id: string) => id.split('/').slice(0, 3).join('/');
    if (ms(e.from) === ms(e.to)) continue;
    if (!recv.has(e.to)) recv.set(e.to, new Set());
    recv.get(e.to)!.add(e.from);
  }
  return Math.max(0, ...[...recv.values()].map(s => s.size));
}

describe.skipIf(!isRepo(BUILD_DIR))('plans of casxi-build at c7bdb98', async () => {
  const repo = new GitRepo(BUILD_DIR, 'casxi-build');
  afterAll(() => repo.close());
  const pinned = await repo.resolveRef(PINNED);

  it.skipIf(!pinned)('matches the checker counts', async () => {
    const entries = await repo.lsTree(PINNED);
    const all = entries.map(e => e.path);
    const want = new Set(planPaths(all));
    const files: Record<string, string> = {};
    for (const e of entries) if (want.has(e.path)) files[e.path] = (await repo.readBlob(e.blob))!;
    // c7bdb98 predates the table spec: its plans are history, read with the old headers too (lib/spec.ts).
    const part = withTableSpec(tableSpec(), () => parsePlans(files, parseCtx(PINNED), { known: all, legacy: true }), true);
    const es = part.entities;

    // Stage plans archived with their project are frozen versions (cas 0.5, kyma 0.1), counted apart.
    const frozenVersions = ['cas@0.5', 'kyma@0.1'];
    const allTasks = of<Task>(es, 'task');
    const tasks = allTasks.filter(t => !frozenVersions.includes(t.version));
    const live = tasks.filter(t => t.work !== 'CANCELLED');
    const milestones = of<Milestone>(es, 'milestone');
    const checkpoints = of<Checkpoint>(es, 'checkpoint');
    const per = (v: string) => [
      milestones.filter(m => m.version === v).length,
      live.filter(t => t.version === v).length,
      checkpoints.filter(c => c.version === v).length,
      tasks.filter(t => t.version === v && t.work === 'CANCELLED').length,
    ];
    expect(per('krepi@0.1')).toEqual([19, 84, 5, 3]);
    expect(per('kalyx@0.1')).toEqual([3, 15, 1, 0]);
    expect(per('kalyx@0.2')).toEqual([13, 40, 1, 0]);
    expect(per('kosmo@0.1')).toEqual([10, 36, 2, 0]);
    expect(per('kyto@0.1')).toEqual([4, 14, 0, 0]);
    // Frozen: 23 milestones and 141 task rows of cas 0.5 (status from the archived page), 1 and 3 of kyma 0.1.
    const frozen = (v: string) => [milestones.filter(m => m.version === v).length, allTasks.filter(t => t.version === v).length];
    expect(frozen('cas@0.5')).toEqual([23, 141]);
    expect(frozen('kyma@0.1')).toEqual([1, 3]);
    expect(checkpoints.filter(c => c.version === 'krepi@0.1').map(c => c.tasks.length)).toEqual([25, 16, 11, 15, 17]);
    expect(checkpoints.filter(c => c.version === 'kosmo@0.1').map(c => c.tasks.length)).toEqual([22, 14]);
    expect(tasks.filter(t => t.work === 'CANCELLED').map(t => t.id)).toEqual(['krepi/0.1/V00/T01', 'krepi/0.1/V00/T02', 'krepi/0.1/V00/T03']);
    // Every live task is in exactly one milestone, queued, and (where checkpoints exist) in one checkpoint.
    for (const t of live) {
      expect(milestones.find(m => m.id === t.milestone)!.tasks).toContain(t.id);
      expect(t.queue).toBeGreaterThan(0);
      if (t.version !== 'kyto@0.1') expect(t.checkpoint).toBeDefined();
      expect(t.criteria.length).toBeGreaterThanOrEqual(1);
      expect(t.criteria.length).toBeLessThanOrEqual(6);
    }

    // Catalogues, versions, projects, scopes.
    expect(of(es, 'capability')).toHaveLength(23);
    expect(of(es, 'interface')).toHaveLength(26);
    expect(of(es, 'stage').map(s => s.id)).toEqual(['R00', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06']);
    // In the order of the project key table.
    expect(of<Project>(es, 'project').map(p => p.id)).toEqual(['build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'kyma', 'system', 'cas']);
    const versions = of<PlanVersion>(es, 'version');
    expect(versions.filter(v => v.instantiated).map(v => v.id)).toEqual(['krepi@0.1', 'kalyx@0.1', 'kalyx@0.2', 'kosmo@0.1', 'kyto@0.1', 'cas@0.5', 'kyma@0.1']);
    expect(versions.filter(v => v.phase === 'frozen').map(v => [v.id, v.plan, v.statusPage])).toEqual([
      ['cas@0.5', 'plans/archive/cas-0.5.md', 'progress/archive/cas-0.5.md'],
      ['kyma@0.1', 'plans/archive/kyma-0.1.md', 'progress/archive/kyma-0.1.md'],
    ]);
    expect(versions).toHaveLength(27);
    const scope = of<ScopeItem>(es, 'scope-item');
    expect(['krepi', 'kalyx', 'kosmo', 'kyto'].map(p => scope.filter(s => s.project === p).length)).toEqual([45, 172, 197, 16]);

    // Dependency graph: task→task pairs per stage (survey), PR caps, guardrail 2.
    const deps = (v: string) => part.edges.filter(e => e.kind === 'depends' && live.find(t => t.id === e.from)?.version === v).length;
    expect(['krepi@0.1', 'kalyx@0.1', 'kalyx@0.2', 'kosmo@0.1', 'kyto@0.1'].map(deps)).toEqual([365, 17, 91, 72, 5]);
    const caps = (v: string) => live.filter(t => t.version === v).reduce((a, t) => a + (t.budget.prLimit ?? 0), 0);
    // Batch budgets ("≤3 批（casxi-build…，不计 PR 预算）", "1 批（只改 casxi-build）") set no PR cap; nor does a cell of this
    // commit whose limit is in other words ("krepi 1 个 PR", "合计按 1 个 PR 计"), which only the old reading took.
    expect(['krepi@0.1', 'kalyx@0.1', 'kalyx@0.2', 'kosmo@0.1', 'kyto@0.1'].map(caps)).toEqual([275, 25, 116, 75, 36]);
    expect(['krepi', 'kalyx', 'kosmo', 'kyto'].map(p => maxHandoffs(part.edges, p))).toEqual([3, 3, 3, 2]);

    // Cross-project relations.
    const has = (from: string, to: string, kind: string) => part.edges.some(e => e.from === from && e.to === to && e.kind === kind);
    // The locks this commit has in sentences only are not read (koine/0.3/A02/T01 item 20): they stand in T06 now.
    expect(part.edges.filter(e => e.kind === 'locks' && !e.aggregate && e.from.includes('/'))).toEqual([]);
    expect(has('kosmo@0.4', 'krepi@0.2', 'pairs')).toBe(true);
    expect(has('system', 'krepi@0.1', 'sequence')).toBe(true);
    expect(has('kyto/0.1/E00/T00#D5', 'krepi/0.1/F01/T04#D4', 'criterion-prereq')).toBe(true);
    // kosmo's 跨项目时点 table states deliveries: kosmo/0.1/F04/T02 supplies krepi/0.1/F01/T04 (data-plans-2).
    expect(part.edges.find(e => e.from === 'kosmo/0.1/F04/T02' && e.to === 'krepi/0.1/F01/T04' && e.kind === 'cross-ref')).toMatchObject({ structured: true, supplies: true });
    expect(has('krepi/0.1/F01/T04', 'kosmo/0.1/F04/T02', 'criterion-prereq')).toBe(false);
    // Criterion prerequisites: the kyto 等待的判据 table (16). The clause labelled "前提（判据级的跨项目前提…）：…" of
    // krepi/0.1/F00/T04 D4, a mention of kyto/0.1/H00, is none.
    const crit = part.edges.filter(e => e.kind === 'criterion-prereq' && !e.aggregate && !e.src?.path.startsWith('plans/archive/'));
    expect(crit.every(e => e.structured)).toBe(true);
    expect(crit).toHaveLength(16);
    expect(has('krepi/0.1/F00/T04', 'kyto/0.1/H00', 'cross-ref')).toBe(true);
    // kyma 0.1's own table (archived) names ids retired with it; its edges into live projects are left out.
    expect(part.edges.filter(e => e.src?.path === 'plans/archive/kyma-0.1.md' && !e.to.startsWith('kyma'))).toEqual([]);
    // R stages: every version the roadmap names for a stage, kalyx 0.3 of R04's lock clause too (koine/0.3/A02/T01, x5).
    const stage = (k: string) => of<Entity & { versions: string[] }>(es, 'stage').find(s => s.id === k)!.versions;
    expect(stage('R04')).toEqual(['krepi@0.2', 'kalyx@0.3', 'kosmo@0.1', 'kosmo@0.4', 'kyto@0.1']);
    expect(stage('R05')).toEqual(['krepi@0.3', 'kyto@0.1']);
    // Target-scope relations by the relation words of 三格的文法, which this commit's 前提 cells hardly write: one clause
    // turned round ("…以本条目为前提"), the other references mentions.
    const scopeEdges = part.edges.filter(e => e.targetScope && !e.aggregate);
    expect(scopeEdges.filter(e => e.kind === 'version-prereq').map(e => `${e.from}→${e.to}`)).toEqual(['scope:krepi:设备权限、输入与显示→scope:kyto:HIL 输入注入与显示采集']);
    expect(scopeEdges.find(e => e.from === 'scope:krepi:CM5 板级支持' && e.to === 'scope:kyto:HIL 的 CM5 板型')).toMatchObject({ kind: 'cross-ref', structured: false });
    for (const e of part.edges) {
      expect(e.src?.sha).toBe(PINNED);
      if (e.label) expect(e.label.length).toBeLessThanOrEqual(160);
    }

    // Every entity has a source with a line; nothing above info but the budgets this commit has in other words.
    for (const e of es) expect(e.src?.line, e.id).toBeGreaterThan(0);
    expect(part.diagnostics.filter(d => d.level !== 'info' && d.code !== 'plan-budget-unparsed')).toEqual([]);
  });

  it('extracts at the current head without errors', async () => {
    const { ctx, close } = await createContext({ keys: ['casxi-build'] });
    try {
      const part = await extractPlans(ctx!);
      expect(part.diagnostics.filter(d => d.level === 'error')).toEqual([]);
      expect(of(part.entities, 'task').length).toBeGreaterThan(100);
      expect(of(part.entities, 'version').length).toBeGreaterThan(10);
      // Every entity has a source at the head, the coordination project `build` too: its source is
      // the repository table's row of casxi-lab/koine (原 casxi-build).
      expect(part.entities.filter(e => e.src?.sha !== ctx!.buildHead).map(e => e.id)).toEqual([]);
    } finally {
      close();
    }
  });
});
