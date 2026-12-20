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

// The records list's 记录类型 filter (src/views/lists/docs/DocsView.tsx recordKindOptions; koine/0.3/A05/T07 D1 (e), D5;
// 0.3's DD-421; design rows 7, 12): the options the list computes from its rows (buildRecordRows) and their counts by
// kind, as RecordsTab does with no other filter set. A single record (`kind: single`, ADR-0083) is offered, after close.
interface RecordRowLike { r: { recordKind: string } }
interface OptionLike { value: string; text?: string; count?: number }
const docsViewModule = () =>
  import(/* @vite-ignore */ site('views/lists/docs/DocsView.tsx')) as Promise<{ recordKindOptions(rows: readonly RecordRowLike[], counts: ReadonlyMap<string, number>): OptionLike[] }>;
const recordsModel = () => import(/* @vite-ignore */ site('views/lists/docs/model.ts')) as Promise<{ buildRecordRows(atlas: AtlasLike): RecordRowLike[] }>;

/** The 17 kinds the filter offered before single, in its order. */
const BEFORE = ['start', 'batch', 'close', 'stop', 'decision', 'plan-change', 'instantiation', 'founding', 'checkpoint', 'owner-pause', 'directive', 'reply', 'review', 'sample', 'maintenance', 'ledger', 'evidence'];

/** The options of the filter over records of `kinds` (a record each, in koine's history directory). */
async function kindOptions(kinds: readonly string[]): Promise<OptionLike[]> {
  const { buildAtlas } = await atlasModule();
  const records = kinds.map((k, i) => {
    const path = `progress/history/koine/2026-12-${String(10 + (i % 18)).padStart(2, '0')}-r${i}-${k}.md`;
    return { ...(file(path, 'record', 'record', 10) as object), recordKind: k, project: 'koine', dir: 'koine', day: path.slice(23, 33), tasks: [], checked: [], progress: {}, closes: k === 'single', prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], amendedBy: [], fromFrontMatter: true, confidence: 'front-matter' } as unknown as Entity;
  });
  const atlas = buildAtlas({ schema: 1, generatedAt: '2026-12-20T00:00:00-08:00', repos: [], edges: [], diagnostics: [], entities: records });
  const rows = (await recordsModel()).buildRecordRows(atlas);
  const counts = new Map<string, number>();
  for (const x of rows) counts.set(x.r.recordKind, (counts.get(x.r.recordKind) ?? 0) + 1);
  return (await docsViewModule()).recordKindOptions(rows, counts);
}

describe('the records list\'s kind filter (DD-421)', () => {
  it('offers 单份 when there is a single record, after close', async () => {
    const options = await kindOptions(['start', 'batch', 'single', 'close', 'single']);
    expect(options.map(o => [o.value, o.text, o.count])).toEqual([['start', '开工', 1], ['batch', '批次', 1], ['close', '关闭', 1], ['single', '单份', 2]]);
    const after = [...BEFORE];
    after.splice(BEFORE.indexOf('close') + 1, 0, 'single');
    expect((await kindOptions([...BEFORE, 'single'])).map(o => o.value)).toEqual(after);
  });

  it('the other 17 kinds keep their options and order', async () => {
    expect((await kindOptions([...BEFORE].reverse())).map(o => [o.value, o.count])).toEqual(BEFORE.map(k => [k, 1]));
    expect((await kindOptions([...BEFORE, 'single'])).map(o => o.value).filter(k => k !== 'single')).toEqual(BEFORE);
  });
});
