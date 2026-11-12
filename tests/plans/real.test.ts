// Real-repository tests: the plans of casxi-build at c7bdb98 (the snapshot whose counts
// check-docs.py printed: krepi 19 milestones / 84 tasks / 5 checkpoints / 3 cancelled, kalyx 0.1
// 3/15/1, kalyx 0.2 13/40/1, kosmo 10/36/2, kyto 4/14/0, capabilities 23, interfaces 26), and
// extractPlans at the current head (no error diagnostics). Skipped when casxi-build is missing.

import { afterAll, describe, expect, it } from 'vitest';
import type { Checkpoint, Edge, Entity, Milestone, Project, ScopeItem, Task } from '../../shared/model.ts';
import { createContext, parseCtx } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import { extractPlans, parsePlans, planPaths, type PlanVersion } from '../../extractor/sources/plans.ts';

const BUILD_DIR = repoDir('casxi-build');
const PINNED = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';

const of = <T extends Entity>(es: Entity[], kind: T['kind']) => es.filter(e => e.kind === kind) as T[];

/** check_krepi_stages.py's guardrail-2 figure: the most cross-milestone handoff rows one task receives. */
function maxHandoffs(edges: Edge[], project: string): number {
  const recv = new Map<string, Set<string>>();
  for (const e of edges) {
    if (e.kind !== 'handoff' || !e.structured || !e.from.startsWith(`${project}/`) || !/\/T\d\d$/.test(e.to)) continue;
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
    const part = parsePlans(files, parseCtx(PINNED), { known: all });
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
    expect(of<Project>(es, 'project').map(p => p.id)).toEqual(['krepi', 'kalyx', 'kosmo', 'kyto', 'system', 'cas', 'kyma', 'kamp', 'krino', 'kyklo', 'build']);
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
    expect(['krepi@0.1', 'kalyx@0.1', 'kalyx@0.2', 'kosmo@0.1', 'kyto@0.1'].map(caps)).toEqual([295, 25, 116, 77, 36]);
    expect(['krepi', 'kalyx', 'kosmo', 'kyto'].map(p => maxHandoffs(part.edges, p))).toEqual([3, 3, 3, 2]);

    // Cross-project relations.
    const has = (from: string, to: string, kind: string) => part.edges.some(e => e.from === from && e.to === to && e.kind === kind);
    expect(has('krepi/0.1/F04/T07', 'kalyx@v0.1.0', 'locks')).toBe(true);
    expect(has('krepi/0.1/F06/T01', 'kalyx@0.3', 'locks')).toBe(true);
    expect(has('krepi@0.1', 'kalyx@0.1', 'locks')).toBe(true);
    expect(has('kosmo@0.4', 'krepi@0.2', 'pairs')).toBe(true);
    expect(has('system', 'krepi@0.1', 'sequence')).toBe(true);
    expect(has('krepi/0.1/F00/T04#D4', 'kyto/0.1/H00', 'criterion-prereq')).toBe(true);
    expect(has('kyto/0.1/E00/T00#D5', 'krepi/0.1/F01/T04#D4', 'criterion-prereq')).toBe(true);
    expect(has('krepi/0.1/F01/T04', 'kosmo/0.1/F04/T02', 'criterion-prereq')).toBe(true);
    expect(part.edges.filter(e => e.kind === 'criterion-prereq' && e.structured && !e.src?.path.startsWith('plans/archive/'))).toHaveLength(30);
    // kyma 0.1's own table (archived): 5 rows into ids retired with it.
    expect(part.edges.filter(e => e.kind === 'criterion-prereq' && e.structured && e.src?.path === 'plans/archive/kyma-0.1.md')).toHaveLength(5);
    for (const e of part.edges) {
      expect(e.src?.sha).toBe(PINNED);
      if (e.label) expect(e.label.length).toBeLessThanOrEqual(160);
    }

    // Every entity has a source with a line; nothing above info.
    for (const e of es) expect(e.src?.line, e.id).toBeGreaterThan(0);
    expect(part.diagnostics.filter(d => d.level !== 'info')).toEqual([]);
  });

  it('extracts at the current head without errors', async () => {
    const { ctx, close } = await createContext({ keys: ['casxi-build'] });
    try {
      const part = await extractPlans(ctx!);
      expect(part.diagnostics.filter(d => d.level === 'error')).toEqual([]);
      expect(of(part.entities, 'task').length).toBeGreaterThan(100);
      expect(of(part.entities, 'version').length).toBeGreaterThan(10);
      expect(part.entities.every(e => e.src?.sha === ctx!.buildHead)).toBe(true);
    } finally {
      close();
    }
  });
});
