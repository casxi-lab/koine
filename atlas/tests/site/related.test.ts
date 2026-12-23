// Related ADRs and owner decisions (src/views/entity/related.ts):
// - an ADR page lists the owner decisions whose register names the ADR as what decided them, not
//   only those the ADR text concludes (data-adrs-records-10: ADR-0024 ↔ OD-K06/K09/K10);
// - task, milestone and version pages gather ADRs and owner decisions from their tasks
//   (coverage-4: OD-U06 names kosmo/0.1/F06/T02, which never showed it).

import { describe, expect, it } from 'vitest';
import type { Core, Entity } from '../../shared/model.ts';

// The site's atlas index (src/data/atlas.ts has no runtime path-alias imports).
interface AtlasLike { get(id: string | undefined): Entity | undefined }
const atlasModule = () =>
  import(/* @vite-ignore */ new URL('../../src/data/atlas.ts', import.meta.url).pathname) as Promise<{ buildAtlas(core: Core): AtlasLike }>;

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
interface OdRow { od: { id: string }; via: string[]; tasks?: string[] }
interface AdrRow { adr: { id: string }; via: string[]; tasks: string[] }
const related = () =>
  import(/* @vite-ignore */ site('views/entity/related.ts')) as Promise<{
    concludedOwnerDecisions(atlas: AtlasLike, adr: Entity): OdRow[];
    relatedAdrs(atlas: AtlasLike, tasks: string[], o?: { docPaths?: string[]; asOf?: string }): AdrRow[];
    relatedOwnerDecisions(atlas: AtlasLike, tasks: string[], o?: { adrs?: string[]; statusPaths?: string[] }): OdRow[];
    versionOwnerDecisions(atlas: AtlasLike, v: Entity, tasks: string[], adrs: string[]): OdRow[];
    taskOwnerDecisions(atlas: AtlasLike, task: Entity): OdRow[];
  }>;

const e = (x: Record<string, unknown>) => x as unknown as Entity;
const STATUS = 'progress/projects/krepi-0.1.md';
const PLAN = 'plans/krepi-0.1.md';
const REC = 'progress/history/krepi/2026-11-05-f01-decisions.md';

function adr(n: number, x: Record<string, unknown> = {}) {
  const id = `ADR-${String(n).padStart(4, '0')}`;
  return e({ id, kind: 'adr', number: n, title: id, status: 'accepted', projects: ['krepi'], delivers: [], concludes: [], decisions: [], basis: [], relations: [], inbound: [], amendedBy: [], header: [], day: '2026-11-05', ...x });
}
const od = (id: string, x: Record<string, unknown>) =>
  e({ id, kind: 'owner-decision', project: 'krepi', number: id, title: id, question: '', concerns: '', tasks: [], state: 'decided', present: false, src: { repo: 'casxi-build', path: STATUS, sha: 'x' }, ...x });
const task = (id: string, x: Record<string, unknown> = {}) =>
  e({ id, kind: 'task', project: 'krepi', title: id, version: 'krepi@0.1', milestone: id.split('/').slice(0, 3).join('/'), criteria: [`${id}#D1`, `${id}#D2`], adrs: [], records: [], statusHistory: [], work: 'IN PROGRESS', ...x });

function core(): Core {
  const entities: Entity[] = [
    task('krepi/0.1/F01/T00', { adrs: ['ADR-0020'], records: [REC] }),
    task('krepi/0.1/F01/T01'),
    task('krepi/0.1/F04/T09'),
    e({ id: 'krepi/0.1/F01/T01#D2', kind: 'criterion', task: 'krepi/0.1/F01/T01', key: 'D2', title: 'D2', text: '', progress: [] }),
    adr(20),
    adr(21, { delivers: ['krepi/0.1/F01/T01#D2'] }),
    adr(24, { concludes: [] }),
    adr(30, { concludes: ['OD-U01'] }),
    adr(19, { authorities: [{ path: PLAN, line: 3 }] }),
    adr(40, { created: { t: '2026-11-11T10:00:00-08:00', commit: 'c' } }),
    // Concluded only on the register's side.
    od('OD-K06', { decidedBy: ['ADR-0024', 'plans/krepi-id-migration.md'] }),
    od('OD-K09', { decidedBy: ['ADR-0024'] }),
    // Concluded on both sides.
    od('OD-U01', { project: 'kosmo', decidedBy: ['ADR-0030'], src: { repo: 'casxi-build', path: 'progress/projects/kosmo-0.1.md', sha: 'x' } }),
    // Decided by a record of F01/T00.
    od('OD-K12', { decidedBy: [REC, 'ADR-0020'] }),
    // Open, names a task.
    od('OD-K08', { state: 'open', present: true, tasks: ['krepi/0.1/F04/T09'] }),
  ];
  const edges = [
    { from: 'ADR-0030', to: 'OD-U01', kind: 'concludes', structured: true },
    { from: 'ADR-0021', to: 'krepi/0.1/F01/T01#D2', kind: 'delivers', structured: true },
  ];
  return { schema: 1, generatedAt: '2026-11-12T00:00:00-08:00', repos: [], entities, edges, diagnostics: [] } as Core;
}

describe('owner decisions an ADR concludes', () => {
  it('lists decisions whose register names the ADR, marked as such', async () => {
    const { buildAtlas } = await atlasModule();
    const r = await related();
    const atlas = buildAtlas(core());
    const k = r.concludedOwnerDecisions(atlas, atlas.get('ADR-0024')!);
    expect(k.map(x => x.od.id)).toEqual(['OD-K06', 'OD-K09']);
    expect(k.every(x => x.via.join() === 'decided-by')).toBe(true);
    const u = r.concludedOwnerDecisions(atlas, atlas.get('ADR-0030')!);
    expect(u.map(x => [x.od.id, x.via.sort().join('+')])).toEqual([['OD-U01', 'concludes+decided-by']]);
  });
});

describe('ADRs and owner decisions of tasks', () => {
  it('gathers task ADRs, delivered criteria and ADRs that defer to the documents', async () => {
    const { buildAtlas } = await atlasModule();
    const r = await related();
    const atlas = buildAtlas(core());
    const tasks = ['krepi/0.1/F01/T00', 'krepi/0.1/F01/T01', 'krepi/0.1/F04/T09'];
    const adrs = r.relatedAdrs(atlas, tasks, { docPaths: [PLAN, STATUS] });
    expect(adrs.map(a => [a.adr.id, a.via.join('+'), a.tasks.join(',')])).toEqual([
      ['ADR-0021', 'delivers', 'krepi/0.1/F01/T01'],
      ['ADR-0020', 'task', 'krepi/0.1/F01/T00'],
      ['ADR-0019', 'authority', ''],
    ]);
    // ADR-0040 is not related at all; with asOf an ADR added later is left out.
    expect(r.relatedAdrs(atlas, tasks, { asOf: '2026-11-04' }).map(a => a.adr.id)).toEqual([]);
  });

  it('owner decisions: named tasks, decided by the tasks’ records or ADRs, registered on the status page', async () => {
    const { buildAtlas } = await atlasModule();
    const r = await related();
    const atlas = buildAtlas(core());
    const tasks = ['krepi/0.1/F01/T00', 'krepi/0.1/F04/T09'];
    const ods = r.relatedOwnerDecisions(atlas, tasks, { adrs: ['ADR-0020'] });
    expect(ods.map(o => [o.od.id, o.via.join('+'), (o.tasks ?? []).join(',')])).toEqual([
      ['OD-K08', 'task', 'krepi/0.1/F04/T09'],
      ['OD-K12', 'record+adr', 'krepi/0.1/F01/T00'],
    ]);
    const all = r.relatedOwnerDecisions(atlas, tasks, { statusPaths: [STATUS] }).map(o => o.od.id);
    expect(all).toEqual(['OD-K08', 'OD-K06', 'OD-K09', 'OD-K12']);
    expect(r.taskOwnerDecisions(atlas, atlas.get('krepi/0.1/F04/T09')!).map(o => o.od.id)).toEqual(['OD-K08']);
  });

  it('a version page lists what its registers hold: its status page, and the export\'s rendered page of a switched project', async () => {
    const { buildAtlas } = await atlasModule();
    const r = await related();
    const rendered = 'snapshot/krepi-0.1/status.md', c = core();
    const version = (id: string, x: Record<string, unknown>) => e({ id, kind: 'version', project: 'krepi', title: id, version: id.split('@')[1], milestones: [], checkpoints: [], ...x });
    c.entities.push(
      e({ id: STATUS, kind: 'doc', title: STATUS, path: STATUS, contentShard: 'status', headings: [] }),
      version('krepi@0.1', { statusPage: STATUS, ledger: { sha: 'x', dir: 'snapshot/krepi-0.1', page: rendered } }),
      version('krepi@0.0', { statusPage: STATUS }),
      od('OD-K11', { state: 'open', present: true, src: { repo: 'casxi-build', path: rendered, sha: 'x' } }),
    );
    const atlas = buildAtlas(c);
    const of = (id: string) => r.versionOwnerDecisions(atlas, atlas.get(id)!, [], []).map(o => [o.od.id, o.via.join('+')]);
    expect(of('krepi@0.1')).toEqual([['OD-K08', 'register'], ['OD-K11', 'register'], ['OD-K06', 'register'], ['OD-K09', 'register'], ['OD-K12', 'register']]);
    expect(of('krepi@0.0').map(([id]) => id)).toEqual(['OD-K08', 'OD-K06', 'OD-K09', 'OD-K12']);
  });
});
