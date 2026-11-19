// The document browser (src/views/lists/docs/model.ts): history records are counted in the history
// directory, which opens the records list, and are left out of the file tree and of the document
// count and kind facets. Records are told by their kind, not their path: a record moved to the
// archive directory keeps its id and kind and only its path changes (archive/progress/history/…),
// while an archived document stays in the tree where the file is.

import { describe, expect, it } from 'vitest';
import type { Core, Doc, DocKind, Entity } from '../../shared/model.ts';

interface DirLike { path: string; files: { id: string }[]; dirs: Map<string, DirLike>; files_n: number; bytes: number; records?: number }
interface AtlasLike { docs: Map<string, Doc>; ofKind(kind: string): Entity[] }
const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
const atlasModule = () => import(/* @vite-ignore */ site('data/atlas.ts')) as Promise<{ buildAtlas(core: Core): AtlasLike }>;
const modelModule = () =>
  import(/* @vite-ignore */ site('views/lists/docs/model.ts')) as Promise<{
    buildTree(atlas: AtlasLike): DirLike;
    isHistoryRecord(doc: Doc): boolean;
  }>;

const SHA = '0123456789abcdef0123456789abcdef01234567';
/** A whole-file entity as the bundle has it: the id is the original path, `path` is where the file is. */
const file = (id: string, kind: Doc['kind'], docKind: DocKind, bytes: number, path = id) =>
  ({ id, kind, title: id, path, docKind, headings: [], bytes, contentShard: 'misc-0', src: { repo: 'casxi-build', path, sha: SHA } }) as unknown as Entity;

const RECORD = 'progress/history/krepi/2026-11-03-f00-t00-start.md';
const ARCHIVED_RECORD = 'progress/history/system/2026-10-10-capability-transfers.md';
const ARCHIVED_PLAN = 'plans/archive/cas-0.5.md';

async function atlas(): Promise<AtlasLike> {
  const { buildAtlas } = await atlasModule();
  return buildAtlas({
    schema: 1, generatedAt: '2026-11-18T00:00:00-08:00', repos: [], edges: [], diagnostics: [],
    entities: [
      file('README.md', 'doc', 'readme', 1),
      file('docs/decisions/0001-first.md', 'adr', 'adr', 2),
      file(RECORD, 'record', 'record', 100),
      file(ARCHIVED_RECORD, 'record', 'record', 200, `archive/${ARCHIVED_RECORD}`),
      file(ARCHIVED_PLAN, 'doc', 'archive', 4, `archive/${ARCHIVED_PLAN}`),
    ],
  });
}

const at = (root: DirLike, path: string) => path.split('/').reduce<DirLike | undefined>((d, p) => d?.dirs.get(p), root);

describe('document tree', () => {
  it('counts archived records in the history directory, not as files of the archive directory', async () => {
    const { buildTree } = await modelModule();
    const a = await atlas();
    const root = buildTree(a);
    const history = at(root, 'progress/history');
    expect(history?.records).toBe(2);
    expect(history?.records).toBe(a.ofKind('record').length);
    expect(history?.bytes).toBe(300);
    expect(at(root, 'archive/progress')).toBeUndefined();
    expect(at(root, 'archive/plans/archive')?.files.map(f => f.id)).toEqual([ARCHIVED_PLAN]);
    expect(root.files_n).toBe(5);
    expect(root.bytes).toBe(307);
  });

  it('tells history records by their kind wherever the file is', async () => {
    const { isHistoryRecord } = await modelModule();
    const docs = [...(await atlas()).docs.values()];
    expect(docs.filter(d => !isHistoryRecord(d)).map(d => d.id)).toEqual(['README.md', 'docs/decisions/0001-first.md', ARCHIVED_PLAN]);
    expect(docs.filter(isHistoryRecord).map(d => d.path)).toEqual([RECORD, `archive/${ARCHIVED_RECORD}`]);
  });
});
