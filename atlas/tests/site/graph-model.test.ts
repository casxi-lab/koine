// Dependency graph model (src/views/graph/model.ts) on the current bundle: the header counts tasks
// the way the rest of the site does (cancelled ones apart; review findings ux-desktop-12,
// ux-mobile-10, coverage-9), and relations with work of a frozen or archived version outside the
// scope (the void kyma/0.1 ids) are counted, not drawn (data-plans-6).
//
// And, on a small made-up bundle, the grouping of milestones by the checkpoint they close in.
//
// The first two read public/data/core.json (skipped when there is no bundle). The site modules are loaded by a
// computed path: they are type-checked by the app config, not by this one (see search-rank.test.ts).

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Core, Entity, Task, Version } from '../../shared/model.ts';

const CORE = new URL('../../public/data/core.json', import.meta.url);
const hasBundle = existsSync(CORE);

interface Stats { tasks: number; cancelled: number; archived: { count: number; versions: string[] } }
interface GNode { id: string; entity?: string; type: string; parent?: string; groupKind?: string; label?: string }
interface GEdge { source: string; target: string; rels: { from: string; to: string }[] }
interface Model { stats: Stats; nodes: GNode[]; edges: GEdge[] }
type Scope = Record<string, unknown>;

const site = (path: string) => new URL(`../../src/${path}`, import.meta.url).pathname;

async function modules() {
  const { buildAtlas } = (await import(/* @vite-ignore */ site('data/atlas.ts'))) as { buildAtlas(c: Core): unknown };
  const { buildGraph } = (await import(/* @vite-ignore */ site('views/graph/model.ts'))) as { buildGraph(a: unknown, s: Scope): Model };
  const { DEFAULT_SCOPE } = (await import(/* @vite-ignore */ site('views/graph/scope.ts'))) as { DEFAULT_SCOPE: Scope };
  return { buildAtlas, graph: (core: Core, s: Scope) => buildGraph(buildAtlas(core), { ...DEFAULT_SCOPE, ...s }), buildGraph, DEFAULT_SCOPE };
}

async function load() {
  const core = JSON.parse(readFileSync(CORE, 'utf8')) as Core;
  const { buildAtlas, buildGraph, DEFAULT_SCOPE } = await modules();
  const atlas = buildAtlas(core);
  const byId = new Map<string, Entity>(core.entities.map(e => [e.id, e]));
  return { core, byId, graph: (s: Scope) => buildGraph(atlas, { ...DEFAULT_SCOPE, ...s }) };
}

describe('graph model, grouped by checkpoint', () => {
  it('puts a milestone in the lane of the latest checkpoint among its tasks, and one without a checkpoint apart', async () => {
    const task = (id: string, checkpoint?: string) => {
      const [project, ver, ms] = id.split('/');
      return {
        id, kind: 'task', project, title: id, version: `${project}@${ver}`, milestone: `${project}/${ver}/${ms}`, stream: ms[0], checkpoint, deliverable: '',
        deps: [], depsRaw: '', criteria: [], excludes: '', budget: { raw: '' }, work: 'PLANNED', result: 'NOT RUN', statusHistory: [], records: [], batches: [],
        prs: [], adrs: [], findings: [], artifacts: [],
      };
    };
    const milestone = (id: string, tasks: string[]) => ({
      id, kind: 'milestone', project: 'krepi', title: id, version: 'krepi@0.1', stream: 'F', number: id.slice(-2), outcome: '', closeCondition: '', tasks,
      work: 'PLANNED', result: 'NOT RUN', statusHistory: [],
    });
    const checkpoint = (tag: string, order: number) => ({ id: `krepi@${tag}`, kind: 'checkpoint', project: 'krepi', title: tag, version: 'krepi@0.1', tag, order, tasks: [] });
    const F = 'krepi/0.1/F0';
    const tasks = [task(`${F}0/T00`, 'krepi@v0.0.1'), task(`${F}0/T01`, 'krepi@v0.0.2'), task(`${F}1/T00`, 'krepi@v0.0.1'), task(`${F}2/T00`)];
    const core = {
      schema: 1, generatedAt: '2026-11-11T12:00:00-08:00', repos: [], edges: [], diagnostics: [],
      entities: [
        { id: 'krepi', kind: 'project', project: 'krepi', title: 'krepi', displayName: 'krepi', role: '', state: 'active', versions: ['krepi@0.1'], currentVersion: 'krepi@0.1' },
        { id: 'krepi@0.1', kind: 'version', project: 'krepi', title: 'krepi 0.1', version: '0.1', order: 0, phase: 'active', instantiated: true,
          checkpoints: ['krepi@v0.0.1', 'krepi@v0.0.2'], milestones: [`${F}0`, `${F}1`, `${F}2`], scopeItems: [], stages: [] },
        checkpoint('v0.0.1', 1), checkpoint('v0.0.2', 2),
        milestone(`${F}0`, [`${F}0/T00`, `${F}0/T01`]), milestone(`${F}1`, [`${F}1/T00`]), milestone(`${F}2`, [`${F}2/T00`]),
        ...tasks,
      ],
    } as unknown as Core;
    const { nodes } = (await modules()).graph(core, { versions: ['krepi@0.1'], group: 'checkpoint' });
    const lane = (id: string) => nodes.find(n => n.id === nodes.find(m => m.id === id)!.parent);
    expect([`${F}0`, `${F}1`, `${F}2`].map(m => [lane(m)?.groupKind, lane(m)?.entity, lane(m)?.label])).toEqual([
      ['checkpoint', 'krepi@v0.0.2', 'v0.0.2'],
      ['checkpoint', 'krepi@v0.0.1', 'v0.0.1'],
      ['checkpoint', undefined, '未分检查点'],
    ]);
  });
});

describe.skipIf(!hasBundle)('graph model on the bundle', async () => {
  const { core, byId, graph } = hasBundle ? await load() : ({} as Awaited<ReturnType<typeof load>>);
  const versions = hasBundle ? (core.entities.filter(e => e.kind === 'version') as Version[]) : [];
  const tasksOf = (v: string) => core.entities.filter((e): e is Task => e.kind === 'task' && e.version === v);

  it('counts the tasks of a version like its progress figures, cancelled apart', () => {
    for (const v of versions.filter(x => (x.counts?.total ?? 0) > 0)) {
      for (const level of ['ms', 'task']) {
        const st = graph({ versions: [v.id], level }).stats;
        expect(st.tasks, `${v.id} ${level}`).toBe(v.counts?.total);
        expect(st.cancelled, `${v.id} ${level}`).toBe(tasksOf(v.id).filter(t => t.work === 'CANCELLED').length);
      }
    }
  });

  it('does not draw relations with archived work outside the scope, and counts them', () => {
    const frozen = new Set(versions.filter(v => v.phase === 'frozen').map(v => v.id));
    const project = (id: string) => byId.get(byId.get(id)?.project ?? '');
    const archived = (id?: string) => {
      const e = id ? byId.get(id) : undefined;
      if (!e || (e.kind !== 'task' && e.kind !== 'milestone')) return false;
      const p = project(e.id);
      return frozen.has(e.version) || (p?.kind === 'project' && (p.state === 'frozen' || p.state === 'archived'));
    };
    let counted = 0;
    for (const v of versions.filter(x => x.phase !== 'frozen' && (x.counts?.total ?? 0) > 0)) {
      for (const level of ['ms', 'task']) {
        const m = graph({ versions: [v.id], level, kinds: ['depends', 'prereq', 'handoff'] });
        for (const e of m.edges) for (const r of e.rels) expect(archived(r.from) || archived(r.to), `${v.id} ${r.from} → ${r.to}`).toBe(false);
        for (const n of m.nodes) expect(archived(n.entity), `${v.id} node ${n.id}`).toBe(false);
        counted += m.stats.archived.count;
        for (const a of m.stats.archived.versions) {
          const p = byId.get(byId.get(a)?.project ?? '');
          expect(frozen.has(a) || (p?.kind === 'project' && (p.state === 'frozen' || p.state === 'archived')), a).toBe(true);
        }
      }
    }
    // Relations into the archived kyma plan (plans/archive/kyma-0.1.md) are counted when the bundle
    // has them; since data-plans-6 the extractor leaves them out (the archived ids are void), so a
    // current bundle may have none and nothing is drawn or counted.
    const kyma = (id: string) => id === 'kyma' || id.startsWith('kyma/') || id.startsWith('kyma@');
    const archivedRelations = core.edges.filter(e => e.kind !== 'sequence' && kyma(e.from) !== kyma(e.to)).length;
    if (byId.has('kyma@0.1')) {
      if (archivedRelations > 0) expect(counted).toBeGreaterThan(0);
      else expect(counted).toBe(0);
      const krepi = graph({ versions: ['krepi@0.1'] }).stats.archived;
      if (krepi.count) expect(krepi.versions).toContain('kyma@0.1');
      // In its own scope the archived plan is drawn as it is.
      const own = graph({ versions: ['kyma@0.1'], level: 'task' });
      expect(own.stats.archived.versions).not.toContain('kyma@0.1');
    }
  });
});
