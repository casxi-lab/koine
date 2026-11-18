// Dependency graph model (src/views/graph/model.ts) on the current bundle: the header counts tasks
// the way the rest of the site does (cancelled ones apart; review findings ux-desktop-12,
// ux-mobile-10, coverage-9), and relations with work of a frozen or archived version outside the
// scope (the void kyma/0.1 ids) are counted, not drawn (data-plans-6).
//
// Reads public/data/core.json (skipped when there is no bundle). The site modules are loaded by a
// computed path: they are type-checked by the app config, not by this one (see search-rank.test.ts).

import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Core, Entity, Task, Version } from '../../shared/model.ts';

const CORE = new URL('../../public/data/core.json', import.meta.url);
const hasBundle = existsSync(CORE);

interface Stats { tasks: number; cancelled: number; archived: { count: number; versions: string[] } }
interface GNode { id: string; entity?: string; type: string }
interface GEdge { source: string; target: string; rels: { from: string; to: string }[] }
interface Model { stats: Stats; nodes: GNode[]; edges: GEdge[] }
type Scope = Record<string, unknown>;

const site = (path: string) => new URL(`../../src/${path}`, import.meta.url).pathname;

async function load() {
  const core = JSON.parse(readFileSync(CORE, 'utf8')) as Core;
  const { buildAtlas } = (await import(/* @vite-ignore */ site('data/atlas.ts'))) as { buildAtlas(c: Core): unknown };
  const { buildGraph } = (await import(/* @vite-ignore */ site('views/graph/model.ts'))) as { buildGraph(a: unknown, s: Scope): Model };
  const { DEFAULT_SCOPE } = (await import(/* @vite-ignore */ site('views/graph/scope.ts'))) as { DEFAULT_SCOPE: Scope };
  const atlas = buildAtlas(core);
  const byId = new Map<string, Entity>(core.entities.map(e => [e.id, e]));
  return { core, byId, graph: (s: Scope) => buildGraph(atlas, { ...DEFAULT_SCOPE, ...s }) };
}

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
