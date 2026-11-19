// Files moved to the archive directory on entity pages (src/data/atlas.ts fileAt,
// src/views/entity/indexes.ts): an archived file keeps its original path as id and only its path
// changes (archive/<id>), while the PRs merged before the move list the original path. A path
// names the file now at that path, else the file whose original path it is, so a document's change
// history keeps the PRs that changed it before the move (and gains the move), and a PR's changed
// files still open the moved documents and records, with their titles and added/changed marks.
// Both pages read the same before and after the move, apart from the move itself.

import { describe, expect, it } from 'vitest';
import type { Core, Doc, Entity, PullRequest } from '../../shared/model.ts';

interface FileAtLike { entity?: Entity; doc?: Doc }
interface AtlasLike { get(id: string | undefined): Entity | undefined; fileAt(path: string): FileAtLike | undefined }
interface ChangedFileLike { path: string; entity?: Entity; doc?: Doc; added: boolean }
const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
const atlasModule = () => import(/* @vite-ignore */ site('data/atlas.ts')) as Promise<{ buildAtlas(core: Core): AtlasLike }>;
const indexesModule = () =>
  import(/* @vite-ignore */ site('views/entity/indexes.ts')) as Promise<{
    indexes(atlas: AtlasLike): { prsByDoc: Map<string, PullRequest[]> };
    changedFiles(atlas: AtlasLike, pr: PullRequest): ChangedFileLike[];
  }>;

const SHA = '0123456789abcdef0123456789abcdef01234567';
const PLAN = 'plans/archive/cas-0.5.md';
const RECORD = 'progress/history/system/2026-10-10-capability-transfers.md';
const LIVE = 'plans/krepi-0.1.md';
const ADR = 'docs/decisions/0001-multi-repository.md';
const MOVE = 'casxi-build#30';

/** A whole-file entity as the bundle has it: the id is the original path, `path` is where the file is. */
function file(id: string, kind: Doc['kind'], title: string, created: string, moved: boolean, extra: Record<string, unknown> = {}): Entity {
  const path = moved ? `archive/${id}` : id;
  return {
    id, kind, title, path, docKind: kind === 'doc' ? 'plan' : kind, headings: [], bytes: 1, contentShard: 'misc-0',
    src: { repo: 'casxi-build', path, sha: SHA, line: 1 }, created: { t: '2026-10-01T00:00:00-08:00', commit: SHA, pr: created }, ...extra,
  } as unknown as Entity;
}
const pr = (n: number, day: string, files: string[]) =>
  ({ id: `casxi-build#${n}`, kind: 'pr', repo: 'casxi-build', number: n, title: `PR ${n}`, mergedAt: `2026-${day}T12:00:00-08:00`, files, tasks: [], records: [], url: '' }) as unknown as PullRequest;

/** The PRs merged before the move: they name the files by their original paths. */
const BEFORE = [
  pr(10, '10-01', [PLAN, LIVE, 'scripts/check-docs.py']),
  pr(11, '10-10', [RECORD, ADR]),
  pr(12, '10-20', [PLAN]),
];

function core(moved: boolean): Core {
  const files = [
    file(PLAN, 'doc', 'cas 0.5', 'casxi-build#10', moved),
    file(RECORD, 'record', 'Capability transfers', 'casxi-build#11', moved, { recordKind: 'batch', dir: 'system', tasks: [], checked: [], progress: {} }),
    file(LIVE, 'doc', 'krepi 0.1', 'casxi-build#1', false),
    { ...(file('ADR-0001', 'adr', 'Multi-repository', 'casxi-build#1', false) as object), path: ADR, src: { repo: 'casxi-build', path: ADR, sha: SHA, line: 8 } } as Entity,
  ];
  const prs = moved
    ? [...BEFORE, pr(30, '11-18', [PLAN, `archive/${PLAN}`, RECORD, `archive/${RECORD}`, LIVE]), pr(31, '11-19', [`archive/${PLAN}`])]
    : BEFORE;
  return { schema: 1, generatedAt: '2026-11-19T00:00:00-08:00', repos: [], edges: [], diagnostics: [], entities: [...files, ...prs] } as unknown as Core;
}

async function atlases() {
  const { buildAtlas } = await atlasModule();
  return { unmoved: buildAtlas(core(false)), moved: buildAtlas(core(true)) };
}

const rows = (list: ChangedFileLike[]) => list.map(f => [f.path, f.entity?.id ?? null, f.doc?.id ?? null, f.added]);

describe('files moved to the archive directory', () => {
  it('a path names the file now there, else the file whose original path it is', async () => {
    const { moved } = await atlases();
    for (const id of [PLAN, RECORD]) {
      const want = { entity: moved.get(id), doc: moved.get(id) };
      expect(moved.fileAt(`archive/${id}`)).toEqual(want);
      expect(moved.fileAt(id)).toEqual(want);
    }
    expect(moved.fileAt(RECORD)?.entity?.kind).toBe('record');
    expect(moved.fileAt(LIVE)?.doc?.path).toBe(LIVE);
    expect(moved.fileAt(ADR)?.entity?.id).toBe('ADR-0001');
    // An id that is not a path finds nothing; neither does a path with nothing at or archived from it.
    expect(moved.fileAt('ADR-0001')).toBeUndefined();
    expect(moved.fileAt('scripts/check-docs.py')).toBeUndefined();
    expect(moved.fileAt(`archive/${LIVE}`)).toBeUndefined();
  });

  it('a document’s change history keeps the PRs from before the move, and the move once', async () => {
    const { indexes } = await indexesModule();
    const { unmoved, moved } = await atlases();
    const history = (a: AtlasLike, id: string) => (indexes(a).prsByDoc.get(id) ?? []).map(p => p.id);
    expect(history(unmoved, PLAN)).toEqual(['casxi-build#10', 'casxi-build#12']);
    expect(history(moved, PLAN)).toEqual([...history(unmoved, PLAN), MOVE, 'casxi-build#31']);
    expect(history(moved, RECORD)).toEqual([...history(unmoved, RECORD), MOVE]);
    expect(history(unmoved, LIVE)).toEqual(['casxi-build#10']);
    expect(history(moved, LIVE)).toEqual(['casxi-build#10', MOVE]);
    expect(history(moved, 'ADR-0001')).toEqual(['casxi-build#11']);
  });

  it('the changed files of a PR merged before the move open the moved files, as before the move', async () => {
    const { changedFiles } = await indexesModule();
    const { unmoved, moved } = await atlases();
    for (const p of BEFORE) expect(rows(changedFiles(moved, p))).toEqual(rows(changedFiles(unmoved, p)));
    expect(rows(changedFiles(moved, BEFORE[0]))).toEqual([
      [PLAN, PLAN, PLAN, true],
      [LIVE, LIVE, LIVE, false],
      ['scripts/check-docs.py', null, null, false],
    ]);
    const [record, adr] = changedFiles(moved, BEFORE[1]);
    expect([record.entity?.kind, record.doc?.path, record.added]).toEqual(['record', `archive/${RECORD}`, true]);
    expect([adr.entity?.id, adr.added]).toEqual(['ADR-0001', false]);
    expect(rows(changedFiles(moved, BEFORE[2]))).toEqual([[PLAN, PLAN, PLAN, false]]);
  });

  it('the move opens each file from the path it moved to; the path it left names no file', async () => {
    const { changedFiles } = await indexesModule();
    const { moved } = await atlases();
    expect(rows(changedFiles(moved, moved.get(MOVE) as PullRequest))).toEqual([
      [PLAN, null, null, false],
      [`archive/${PLAN}`, PLAN, PLAN, false],
      [RECORD, null, null, false],
      [`archive/${RECORD}`, RECORD, RECORD, false],
      [LIVE, LIVE, LIVE, false],
    ]);
    expect(rows(changedFiles(moved, moved.get('casxi-build#31') as PullRequest))).toEqual([[`archive/${PLAN}`, PLAN, PLAN, false]]);
  });
});
