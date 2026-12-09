// The staged projects of a bundle that does not name them (koine/0.3/A02/T02 batch 1, review 1 M1): an atlas/ before
// koine/0.3/A02/T02 wrote no Core.ids, or one without `staged`, and src/data/atlas.ts buildAtlas reads them from the
// bundle's own version entities (stagedProjectsOf), System's and CAS's left out. Run without the table spec and the
// grammar tests/lib/spec-setup.ts gives every test file: the modules are loaded afresh (vi.resetModules), so the grammar
// is that of a process (the site, slice, query) that has configured nothing before it reads a bundle.

import { describe, expect, it, vi } from 'vitest';
import type { IdKeys } from '../../shared/ids.ts';
import type { Core, Entity } from '../../shared/model.ts';

const fresh = async () => {
  vi.resetModules();
  const ids = await import('../../shared/ids.ts');
  const atlas = await import('../../src/data/atlas.ts');
  const parsed = (...xs: string[]) => xs.map(x => ids.parseWorkId(x)?.project ?? null);
  return { ...ids, ...atlas, parsed };
};

const e = (x: Record<string, unknown>) => x as unknown as Entity;
const project = (id: string) => e({ id, kind: 'project', project: id, title: id, displayName: id, role: '', state: 'active', versions: [] });
const version = (id: string) => e({
  id, kind: 'version', project: id.split('@')[0], title: id, version: id.split('@')[1], order: 0, phase: 'active', instantiated: true,
  checkpoints: [], milestones: [], scopeItems: [], stages: [],
});
/**
 * A bundle with the versions of a project founded after koine/0.3/A02/T02 (kamp), of krepi and of CAS; kalyx and System
 * are projects without a version entity. `ids` absent: as an atlas/ before koine/0.3/A02/T02 wrote it without key tables.
 */
const core = (ids?: IdKeys): Core => ({
  schema: 1, generatedAt: '2026-12-09T00:00:00-08:00', repos: [], edges: [], diagnostics: [],
  entities: [
    project('kamp'), project('krepi'), project('kalyx'), project('cas'), project('system'),
    version('kamp@0.1'), version('krepi@0.1'), version('krepi@0.2'), version('cas@0.5'),
  ],
  ...(ids ? { ids } : {}),
});

describe('the staged projects of a bundle that does not name them (koine/0.3/A02/T02)', () => {
  it('stages none in a process that has read neither a spec nor a bundle', async () => {
    const { idKeys, parsed } = await fresh();
    // No key, no staged project; System's and CAS's work IDs keep their own shapes.
    expect(idKeys()).toEqual({ repos: [], findings: [], decisions: [], staged: [] });
    expect(parsed('krepi/0.1/F00/T00', 'system/M01', 'cas/0.5/F00/T00')).toEqual([null, 'system', 'cas']);
  });

  it('stages the projects of the version entities of a bundle without Core.ids', async () => {
    const { buildAtlas, idKeys, parsed, scanRefs } = await fresh();
    buildAtlas(core());
    // The projects of the version entities, in their order, but CAS; the other keys stay unknown, as before the change.
    expect(idKeys()).toEqual({ repos: [], findings: [], decisions: [], staged: ['kamp', 'krepi'] });
    expect(parsed('kamp/0.1/N00/T01', 'krepi/0.2/F00', 'kalyx/0.1/F00/T00', 'system/M01', 'cas/0.5/F00/T00'))
      .toEqual(['kamp', 'krepi', null, 'system', 'cas']);
    expect(scanRefs('见 `kamp/0.1/N00/T01`–`T02`、krepi/0.2/F00、kalyx/0.1/F00、krepi#12、OD-12。').map(r => [r.kind, r.id])).toEqual([
      ['work', 'kamp/0.1/N00/T01'], ['work', 'kamp/0.1/N00/T02'], ['work', 'krepi/0.2/F00'],
    ]);
  });

  it('configures the keys of a Core.ids without staged with the projects of the version entities, and takes a staged it names', async () => {
    const { buildAtlas, idKeys, parsed, stagedProjectsOf } = await fresh();
    buildAtlas(core({ repos: ['krepi'], findings: ['KD'], decisions: ['K'] }));
    expect(idKeys()).toEqual({ repos: ['krepi'], findings: ['KD'], decisions: ['K'], staged: ['kamp', 'krepi'] });
    expect(parsed('kamp/0.1/N00/T01', 'kalyx/0.1/F00/T00')).toEqual(['kamp', null]);
    expect(stagedProjectsOf(core())).toEqual(['kamp', 'krepi']);
    // A bundle of this atlas/ names them (the spec's key table): read as named, not from its versions.
    buildAtlas(core({ repos: ['krepi'], findings: ['KD'], decisions: ['K'], staged: ['krepi', 'kalyx'] }));
    expect(idKeys().staged).toEqual(['krepi', 'kalyx']);
    expect(parsed('kamp/0.1/N00/T01', 'kalyx/0.1/F00/T00')).toEqual([null, 'kalyx']);
  });
});
