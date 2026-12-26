// Search shards (extractor/search-shards.ts; koine/0.3/A04/T05 D2): the group of every kind of search
// document, the shards' names, the split of a group over the limit (by kind, then by hash), the
// manifest (data/search.json) and its order, the files the bundle writer writes, the diagnostic
// search-budget per shard, and that the shards together are the documents of one list. Every input is
// built here; nothing is read from the checkout.

import { readdirSync, readFileSync } from 'node:fs';
import { join as joinPath } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { join, type JoinInput, type JoinOutput } from '../../extractor/join.ts';
import { buildSearchDocs } from '../../extractor/search.ts';
import { fnv1a32, SEARCH_SHARD_LIMIT, searchBudget, searchGroupOf, shardSearch, shortName } from '../../extractor/search-shards.ts';
import { writeBundle } from '../../extractor/write.ts';
import type { Entity, EntityKind, SearchDoc, SearchManifest } from '../../shared/model.ts';
import { tempDir } from './temp-repo.ts';

const e = (x: Record<string, unknown>) => x as unknown as Entity;
const PAGE3 = 'progress/projects/koine-0.3.md';
const PAGE2 = 'progress/projects/koine-0.2.md';

/** Every kind and case of the attribution rules, with the group each belongs to. */
const CASES: [Entity, string][] = [
  [e({ id: 'koine@0.3', kind: 'version', project: 'koine', version: '0.3', phase: 'active', statusPage: PAGE3 }), 'koine@0.3'],
  [e({ id: 'koine@0.2', kind: 'version', project: 'koine', version: '0.2', phase: 'done', statusPage: PAGE2 }), 'koine@0.2'],
  [e({ id: 'koine@1.0', kind: 'version', project: 'koine', version: '1.0', phase: 'future' }), 'other'],
  [e({ id: 'koine/0.3/A04', kind: 'milestone', project: 'koine', version: 'koine@0.3' }), 'koine@0.3'],
  [e({ id: 'koine/0.3/A04/T05', kind: 'task', project: 'koine', version: 'koine@0.3' }), 'koine@0.3'],
  [e({ id: 'koine/0.3/A04/T05#D1', kind: 'criterion', project: 'koine', task: 'koine/0.3/A04/T05' }), 'other'],
  [e({ id: 'koine/0.2/A01/T03', kind: 'task', project: 'koine', version: 'koine@0.2' }), 'koine@0.2'],
  [e({ id: 'koine@v0.2.0', kind: 'checkpoint', project: 'koine', version: 'koine@0.2' }), 'koine@0.2'],
  [e({ id: 'koine/1.0/A00/T00', kind: 'task', project: 'koine', version: 'koine@1.0' }), 'other'],
  [e({ id: 'koine/1.0/A00', kind: 'milestone', project: 'koine', version: 'koine@1.0' }), 'other'],
  [e({ id: 'DD-380', kind: 'finding', project: 'koine', version: 'koine@0.3' }), 'koine@0.3'],
  [e({ id: 'DD-1', kind: 'finding', project: 'koine' }), 'nostage'],
  [e({ id: 'DD-2', kind: 'finding', project: 'koine', version: 'koine@1.0' }), 'nostage'],
  // Records: by `task`, then the first item of `tasks` that belongs to a stage (a criterion by its task).
  [e({ id: 'progress/history/koine/r1.md', kind: 'record', task: 'koine/0.3/A04/T05', tasks: ['koine/0.2/A01/T03'] }), 'koine@0.3'],
  [e({ id: 'progress/history/koine/r2.md', kind: 'record', tasks: ['ADR-0101', 'koine/1.0/A00/T00', 'koine/0.2/A01/T03'] }), 'koine@0.2'],
  [e({ id: 'progress/history/koine/r3.md', kind: 'record', task: 'koine/1.0/A00/T00', tasks: ['koine/0.3/A04/T05#D1'] }), 'koine@0.3'],
  [e({ id: 'progress/history/koine/r4.md', kind: 'record', tasks: ['koine/0.3/A04'] }), 'koine@0.3'],
  [e({ id: 'progress/history/koine/r5.md', kind: 'record', tasks: ['koine@0.2'] }), 'koine@0.2'],
  [e({ id: 'progress/history/koine/r6.md', kind: 'record', tasks: [] }), 'nostage'],
  [e({ id: 'progress/history/koine/r7.md', kind: 'record', task: 'koine/1.0/A00/T00', tasks: ['gone/0.1/A00/T00'] }), 'nostage'],
  // Owner decisions: the stage of the page or the register they are on first, then the tasks.
  [e({ id: 'OD-D568', kind: 'owner-decision', tasks: ['koine/0.2/A01/T03'], src: { repo: 'casxi-build', path: PAGE3, line: 9 } }), 'koine@0.3'],
  [e({ id: 'OD-K84', kind: 'owner-decision', tasks: ['koine/1.0/A00/T00', 'koine/0.2/A01/T03'], src: { repo: 'casxi-build', path: 'progress/projects/krepi-0.1.md', line: 9 } }), 'koine@0.2'],
  [e({ id: 'OD-D1', kind: 'owner-decision', tasks: [] }), 'nostage'],
  // One read from the ledger by the stage whose register holds it (0.3's DD-505), its source the rendered page or the
  // event's line on the `ledger` branch; without that stage in the bundle by its tasks, as one of an older bundle.
  [e({ id: 'OD-D600', kind: 'owner-decision', project: 'koine', tasks: [], src: { repo: 'casxi-build', path: 'snapshot/koine-0.3/status.md', line: 9 }, ledger: { seq: 7, stage: '0.3' } }), 'koine@0.3'],
  [e({ id: 'OD-D601', kind: 'owner-decision', project: 'koine', tasks: ['koine/0.3/A04/T05'], src: { repo: 'casxi-build', path: 'events/2026-12-12.jsonl', line: 3 }, ledger: { seq: 3, stage: '0.2' } }), 'koine@0.2'],
  [e({ id: 'OD-D602', kind: 'owner-decision', project: 'koine', tasks: ['koine/0.2/A01/T03'], src: { repo: 'casxi-build', path: 'events/2026-12-12.jsonl', line: 4 }, ledger: { seq: 4, stage: '1.0' } }), 'koine@0.2'],
  [e({ id: 'OD-D603', kind: 'owner-decision', project: 'koine', tasks: [], src: { repo: 'casxi-build', path: 'snapshot/koine-0.3/status.md', line: 9 }, ledger: { seq: 8 } }), 'nostage'],
  // ADRs by number, 100 to a group; decisions with their ADR.
  [e({ id: 'ADR-0040', kind: 'adr', number: 40 }), 'adr-00'],
  [e({ id: 'ADR-0099', kind: 'adr', number: 99 }), 'adr-00'],
  [e({ id: 'ADR-0101', kind: 'adr', number: 101 }), 'adr-01'],
  [e({ id: 'ADR-0101#1', kind: 'decision', adr: 'ADR-0101' }), 'adr-01'],
  [e({ id: 'ADR-9999#1', kind: 'decision', adr: 'ADR-9999' }), 'other'],
  [e({ id: 'casxi-build#1290', kind: 'pr' }), 'pr'],
  [e({ id: 'docs/governance/x.md', kind: 'doc' }), 'other'],
  [e({ id: 'scope:koine:K01', kind: 'scope-item' }), 'other'],
  [e({ id: 'component:krepi/page-tables', kind: 'component' }), 'other'],
  [e({ id: 'CAP-1', kind: 'capability' }), 'other'],
  [e({ id: 'IF-1', kind: 'interface' }), 'other'],
  [e({ id: 'R03', kind: 'stage' }), 'other'],
  [e({ id: 'koine', kind: 'project', project: 'koine', state: 'active' }), 'other'],
  [e({ id: 'sample:kyto:1', kind: 'sample' }), 'other'],
];

const doc = (id: string, kind: EntityKind, text = `text of ${id}`): SearchDoc => ({ id, kind, title: id, text });

describe('the group of a search document', () => {
  const groupOf = searchGroupOf(CASES.map(([x]) => x));
  for (const [x, group] of CASES) it(`${x.kind} ${x.id} → ${group}`, () => expect(groupOf(x.id)).toBe(group));

  it('puts a document without an entity in other', () => {
    expect(groupOf('plans/y.md')).toBe('other');
  });

  it('writes no shard for a group without documents, nor for the entities of a frozen project', () => {
    const entities = [
      e({ id: 'cas', kind: 'project', project: 'cas', state: 'frozen', title: 'cas', displayName: 'cas', role: '', versions: ['cas@0.5'] }),
      e({ id: 'cas@0.5', kind: 'version', project: 'cas', title: 'cas 0.5', version: '0.5', phase: 'frozen', summary: '冻结阶段的内容' }),
      e({ id: 'cas/0.5/F00/T00', kind: 'task', project: 'cas', version: 'cas@0.5', title: '冻结的任务', summary: '冻结任务的正文', criteria: [] }),
      e({ id: 'koine@0.3', kind: 'version', project: 'koine', title: 'koine 0.3', version: '0.3', phase: 'active', summary: '当前阶段的内容' }),
      e({ id: 'koine@0.2', kind: 'version', project: 'koine', title: 'koine 0.2', version: '0.2', phase: 'done' }),
    ];
    const docs = buildSearchDocs(entities, []);
    expect(docs.map(d => d.id)).toEqual(['koine@0.3']);
    const { manifest } = shardSearch(entities, docs);
    expect(manifest.shards.map(s => s.group)).toEqual(['koine@0.3']);
  });
});

describe('shard names', () => {
  it('lower-cases the group and turns every run of other characters into one hyphen', () => {
    expect(shortName('koine@0.3')).toBe('koine-0-3');
    expect(shortName('adr-00')).toBe('adr-00');
    expect(shortName('@Krepi@@0.1+')).toBe('krepi-0-1');
    expect(shortName('owner-decision')).toBe('owner-decision');
  });

  it('is FNV-1a 32 over UTF-8', () => {
    expect(fnv1a32('')).toBe(0x811c9dc5);
    expect(fnv1a32('a')).toBe(0xe40c292c);
    expect(fnv1a32('foobar')).toBe(0xbf9cf968);
    expect(fnv1a32('é')).toBe(0x1e9de8c1);
    expect(fnv1a32('调度')).toBe(0x360ba1c1);
  });

  it('stops on two groups of one short name', () => {
    const entities = [
      e({ id: 'a@0.1', kind: 'version', project: 'a', version: '0.1', phase: 'active' }),
      e({ id: 'a-0.1', kind: 'version', project: 'a', version: '0.1', phase: 'active' }),
    ];
    expect(() => shardSearch(entities, [doc('a@0.1', 'version'), doc('a-0.1', 'version')])).toThrow(/have one name: search-a-0-1/);
  });
});

describe('the manifest', () => {
  const versions = [
    ['koine', '0.3', 'active'], ['kosmo', '0.2', 'active'], ['krepi', '0.1', 'active'], ['koine', '0.10', 'active'],
    ['kalyx', '0.3', 'planned'], ['krino', '0.1', 'planned'],
    ['kalyx', '0.2', 'done'], ['kalyx', '0.1', 'done'], ['koine', '0.2', 'done'], ['koine', '0.1', 'done'], ['kosmo', '0.1', 'done'],
  ].map(([project, version, phase]) => e({ id: `${project}@${version}`, kind: 'version', project, version, phase }));
  const others = [
    e({ id: 'ADR-0040', kind: 'adr', number: 40 }), e({ id: 'ADR-0101', kind: 'adr', number: 101 }), e({ id: 'ADR-0201', kind: 'adr', number: 201 }),
    e({ id: 'casxi-build#1', kind: 'pr' }), e({ id: 'progress/history/x.md', kind: 'record', tasks: [] }), e({ id: 'docs/x.md', kind: 'doc' }),
  ];
  const entities = [...others, ...versions].reverse();
  const docs = entities.map(x => doc(x.id, x.kind));

  it('lists active and planned stages, then the groups of no stage, then closed stages', () => {
    const { manifest } = shardSearch(entities, docs);
    expect(manifest.shards.map(s => s.group)).toEqual([
      'koine@0.3', 'koine@0.10', 'kosmo@0.2', 'krepi@0.1', 'kalyx@0.3', 'krino@0.1',
      'other', 'nostage', 'adr-02', 'adr-01', 'adr-00', 'pr',
      'kalyx@0.2', 'kalyx@0.1', 'koine@0.2', 'koine@0.1', 'kosmo@0.1',
    ]);
  });

  it('has the file, group, phase of a stage, documents, bytes and SHA-256 of every shard', () => {
    const { manifest, docs: parts } = shardSearch(entities, docs);
    expect(Object.keys(manifest)).toEqual(['schema', 'limit', 'shards']);
    expect(manifest.schema).toBe(1);
    expect(manifest.limit).toBe(SEARCH_SHARD_LIMIT);
    expect(SEARCH_SHARD_LIMIT).toBe(1_500_000);
    expect(manifest.shards[0]).toEqual({
      file: 'docs/search-koine-0-3.json', group: 'koine@0.3', phase: 'active', docs: 1,
      bytes: Buffer.byteLength(JSON.stringify(parts[0])), sha256: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
    expect(Object.keys(manifest.shards[0])).toEqual(['file', 'group', 'phase', 'docs', 'bytes', 'sha256']);
    expect(manifest.shards.find(s => s.group === 'kalyx@0.3')?.phase).toBe('planned');
    expect(manifest.shards.find(s => s.group === 'koine@0.1')?.phase).toBe('done');
    expect(manifest.shards.find(s => s.group === 'adr-00')).not.toHaveProperty('phase');
    manifest.shards.forEach((s, i) => expect(s.docs).toBe(parts[i].length));
  });
});

describe('a group over the limit', () => {
  const v = e({ id: 'koine@0.3', kind: 'version', project: 'koine', version: '0.3', phase: 'active' });
  const recId = (i: number) => `progress/history/koine/2026-12-0${(i % 9) + 1}-r${i}.md`;
  const recs = Array.from({ length: 6 }, (_, i) => e({ id: recId(i + 2), kind: 'record', task: 'koine/0.3/A04/T05', tasks: [] }));
  const task = e({ id: 'koine/0.3/A04/T05', kind: 'task', project: 'koine', version: 'koine@0.3' });
  const finding = e({ id: 'DD-380', kind: 'finding', version: 'koine@0.3' });
  const entities = [v, task, finding, ...recs];
  const LIMIT = 400;
  // Six records of about 0.4 of the limit: no part holds three; the task and the finding are small.
  const pad = (id: string) => 'x'.repeat(LIMIT * 0.4 - Buffer.byteLength(JSON.stringify(doc(id, 'record', ''))));
  const docs = [doc(task.id, 'task'), ...recs.map(r => doc(r.id, 'record', pad(r.id))), doc(finding.id, 'finding')];

  it('splits by kind, and a kind still over it by hash into the fewest parts within it', () => {
    const { manifest, docs: parts } = shardSearch(entities, docs, LIMIT);
    const recParts = manifest.shards.filter(s => s.kind === 'record');
    const k = recParts[0].part![1];
    const bucketBytes = (kk: number) => {
      const sums = new Array<number>(kk).fill(1);
      for (const r of recs) sums[fnv1a32(r.id) % kk] += Buffer.byteLength(JSON.stringify(docs.find(d => d.id === r.id))) + 1;
      return sums;
    };
    const start = Math.ceil((2 + recs.reduce((n, r) => n + Buffer.byteLength(JSON.stringify(docs.find(d => d.id === r.id))) + 1, 0) - 1) / LIMIT);
    expect(start).toBe(3);
    for (let kk = start; kk < k; kk++) expect(bucketBytes(kk).some(b => b > LIMIT), `k ${kk}`).toBe(true);
    expect(bucketBytes(k).every(b => b <= LIMIT)).toBe(true);
    expect(manifest.shards.map(s => [s.file, s.kind, s.part])).toEqual([
      ['docs/search-koine-0-3-finding.json', 'finding', undefined],
      ...recParts.map(s => [`docs/search-koine-0-3-record-${s.part![0]}.json`, 'record', [s.part![0], k]]),
      ['docs/search-koine-0-3-task.json', 'task', undefined],
    ]);
    expect(recParts.map(s => s.part![0])).toEqual([...recParts.map(s => s.part![0])].sort((a, b) => a - b));
    for (const s of manifest.shards) {
      expect(s.bytes).toBeLessThanOrEqual(LIMIT);
      expect(s.group).toBe('koine@0.3');
      expect(s.phase).toBe('active');
    }
    // Each part keeps the documents' relative order; together they are the group's documents.
    for (const p of parts) expect(p).toEqual(docs.filter(d => p.includes(d)));
    expect(parts.flat().map(d => d.id).sort()).toEqual(docs.map(d => d.id).sort());
  });

  it('writes a part over the limit at the most parts when one document is larger, and no empty part', () => {
    // Both records hash to 1 modulo 2; the first is larger than the limit by itself.
    const [big, small] = [recId(0), recId(1)];
    expect([fnv1a32(big) % 2, fnv1a32(small) % 2]).toEqual([1, 1]);
    const two = [e({ id: big, kind: 'record', tasks: [] }), e({ id: small, kind: 'record', tasks: [] })];
    const { manifest, docs: parts } = shardSearch(two, [doc(big, 'record', 'y'.repeat(LIMIT)), doc(small, 'record', 'z')], LIMIT);
    expect(manifest.shards.map(s => [s.file, s.part])).toEqual([['docs/search-nostage-record-1.json', [1, 2]]]);
    expect(manifest.shards[0].bytes).toBeGreaterThan(LIMIT);
    expect(parts[0].map(d => d.id)).toEqual([big, small]);
    // One document alone over the limit: one part of one.
    const one = shardSearch(two.slice(0, 1), [doc(big, 'record', 'y'.repeat(LIMIT))], LIMIT).manifest;
    expect(one.shards.map(s => [s.file, s.part])).toEqual([['docs/search-nostage-record-0.json', [0, 1]]]);
  });
});

describe('search-budget', () => {
  it('is one diagnostic per shard: warning for the shard over the limit, info for the rest', () => {
    const entities = CASES.map(([x]) => x);
    const docs = entities.filter(x => x.kind !== 'criterion').map(x => doc(x.id, x.kind, x.id === 'DD-380' ? '长'.repeat(200) : 'w'));
    const limit = 500;
    const { manifest } = shardSearch(entities, docs, limit);
    const notes = searchBudget(manifest);
    expect(notes.map(n => n.message)).toEqual(manifest.shards.map(s => `${s.file} ${s.bytes} bytes of 500`));
    expect(notes.filter(n => n.level === 'warning').map(n => n.message)).toEqual([expect.stringMatching(/^docs\/search-koine-0-3-finding-0\.json \d+ bytes of 500$/)]);
    expect(notes.filter(n => n.level === 'info')).toHaveLength(notes.length - 1);
    expect(notes.length).toBeGreaterThan(5);
  });

  it('is what the join reports, without the one for the whole search.json', () => {
    const out = join(input([
      e({ id: 'docs/a.md', kind: 'doc', title: '甲', path: 'docs/a.md', docKind: 'other', headings: [], bytes: 1, contentShard: 'misc-0', src: { repo: 'casxi-build', path: 'docs/a.md', line: 1 } }),
    ], [doc('docs/a.md', 'doc', '甲的正文 调度规则')]));
    const budget = out.core.diagnostics.filter(d => d.code === 'search-budget');
    expect(budget).toEqual([expect.objectContaining({ level: 'info', message: `docs/search-other.json ${out.searchShards.manifest.shards[0].bytes} bytes of 1500000` })]);
    expect(out.searchShards.manifest.shards.map(s => s.file)).toEqual(['docs/search-other.json']);
    expect(out.searchShards.docs.flat()).toEqual(out.searchDocs);
  });
});

describe('the shards together', () => {
  it('are the documents of one list, each in exactly one shard', () => {
    const entities = CASES.map(([x]) => x);
    const docs = [...entities.filter(x => x.kind !== 'criterion').map(x => doc(x.id, x.kind)), doc('plans/y.md', 'doc')];
    for (const limit of [SEARCH_SHARD_LIMIT, 120]) {
      const { manifest, docs: parts } = shardSearch(entities, docs, limit);
      const all = parts.flat();
      expect(all).toHaveLength(docs.length);
      expect(new Set(all.map(d => d.id)).size).toBe(docs.length);
      expect([...all].sort((a, b) => (a.id < b.id ? -1 : 1))).toEqual([...docs].sort((a, b) => (a.id < b.id ? -1 : 1)));
      manifest.shards.forEach((s, i) => expect(s.bytes).toBe(Buffer.byteLength(JSON.stringify(parts[i]))));
    }
  });

  it('are what buildSearchDocs writes as one list from the same input (id, kind, title, text, project)', () => {
    // Entities with text of their own and documents with and without an entity, frozen and archived
    // ones among them: the one list leaves those out or keeps their ids only, and the shards hold
    // exactly that list.
    const entities = [
      ...CASES.map(([x]) => ({ criteria: [], tasks: [], prerequisites: [], documents: [], sections: [], ...x, title: `${x.id} 的标题`, summary: `${x.id} 的摘要 调度 规则` }) as unknown as Entity),
      e({ id: 'cas', kind: 'project', project: 'cas', state: 'frozen', title: 'cas' }),
      e({ id: 'cas@0.5', kind: 'version', project: 'cas', version: '0.5', phase: 'frozen', title: 'cas 0.5', summary: '冻结阶段' }),
      e({ id: 'docs/old.md', kind: 'doc', title: '归档的文档', lifecycle: 'archived' }),
    ];
    const sources = [
      doc('docs/governance/x.md', 'doc', '规则页的正文 分片 清单'),
      doc('docs/old.md', 'doc', '归档的正文'),
      { ...doc('plans/y.md', 'doc', '没有实体的文档 字形'), project: 'koine' },
    ];
    const one = buildSearchDocs(entities, sources);
    expect(one.length).toBeGreaterThan(20);
    expect(one.some(d => d.id === 'plans/y.md' && d.project === 'koine')).toBe(true);
    expect(one.some(d => d.id === 'cas@0.5' || d.id === 'docs/old.md')).toBe(false);
    for (const limit of [SEARCH_SHARD_LIMIT, 200]) {
      const { docs: parts } = shardSearch(entities, one, limit);
      if (limit === 200) expect(parts.length).toBeGreaterThan(one.length / 3);
      const byId = (ds: SearchDoc[]) => [...ds].sort((a, b) => (a.id < b.id ? -1 : 1));
      expect(byId(parts.flat())).toEqual(byId(one));
      expect(new Set(parts.flat().map(d => d.id)).size).toBe(one.length);
    }
  });
});

describe('the bundle writer', () => {
  const dirs: { remove(): void }[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) d.remove();
  });
  const entities = CASES.map(([x]) => x);
  const docs = entities.filter(x => x.kind !== 'criterion').map(x => doc(x.id, x.kind, `${x.id} 的正文`));
  const output = (shards: JoinOutput['shards'] = { 'misc-0': { 'docs/a.md': '正文' } }): JoinOutput => ({
    core: { schema: 1, entities: [], diagnostics: [] } as unknown as JoinOutput['core'],
    timeline: { commits: [], events: [], burnup: {} },
    backlinks: {},
    searchDocs: docs,
    searchShards: shardSearch(entities, docs, 300),
    shards,
  });
  const write = async (out: JoinOutput) => {
    const tmp = tempDir('search-shards');
    dirs.push(tmp);
    const dir = joinPath(tmp.dir, 'data');
    const manifest = await writeBundle(dir, out, { generatedAt: '2026-12-16T09:00:00-08:00', repos: [] });
    return { dir, manifest };
  };

  it('writes search.json as the manifest and every shard into manifest.json', async () => {
    const out = output();
    const { dir, manifest } = await write(out);
    const search = JSON.parse(readFileSync(joinPath(dir, 'search.json'), 'utf8')) as SearchManifest;
    expect(search).toEqual(out.searchShards.manifest);
    expect(search.shards.length).toBeGreaterThan(3);
    const listed = manifest.files.filter(f => f.file.startsWith('docs/search-'));
    expect(listed.map(f => f.file).sort()).toEqual(search.shards.map(s => s.file).sort());
    for (const s of search.shards) {
      expect(manifest.files.find(f => f.file === s.file)).toEqual({ file: s.file, bytes: s.bytes, sha256: s.sha256 });
      expect(JSON.parse(readFileSync(joinPath(dir, s.file), 'utf8'))).toEqual(out.searchShards.docs[search.shards.indexOf(s)]);
    }
    expect(manifest.files.map(f => f.file).slice(0, 4)).toEqual(['core.json', 'timeline.json', 'backlinks.json', 'search.json']);
    expect(manifest.files.map(f => f.file)).toContain('docs/misc-0.json');
    expect(readdirSync(joinPath(dir, 'docs')).sort()).toEqual(manifest.files.filter(f => f.file.startsWith('docs/')).map(f => f.file.slice(5)).sort());
  });

  it('writes the same bytes twice from one input, but for the time', async () => {
    const a = await write(output());
    const b = await write(output());
    for (const f of a.manifest.files) expect(readFileSync(joinPath(b.dir, f.file)), f.file).toEqual(readFileSync(joinPath(a.dir, f.file)));
    expect({ ...a.manifest, generatedAt: '' }).toEqual({ ...b.manifest, generatedAt: '' });
  });

  it('stops on a document shard of a search shard name', async () => {
    expect(output().searchShards.manifest.shards.map(s => s.file)).toContain('docs/search-pr.json');
    await expect(write(output({ 'search-pr': { 'docs/a.md': '正文' } }))).rejects.toThrow(/two files of the bundle are docs\/search-pr\.json/);
  });
});

/** A join input with only documents (their entities and search texts). */
function input(docs: Entity[], searchDocs: SearchDoc[]): JoinInput {
  const empty = { entities: [], edges: [], diagnostics: [] };
  return {
    generatedAt: '2026-12-16T09:00:00-08:00',
    repos: [{ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head: 'a'.repeat(40), ref: 'origin/main', url: 'https://github.com/casxi-lab/koine' }],
    plans: empty,
    status: { ...empty, status: {}, archived: {}, next: {}, nextItems: [], active: [], checkpoints: {}, pages: [], projects: [], stages: [] },
    adrs: { ...empty, adrs: [] },
    records: empty,
    docs: { part: { entities: docs, edges: [], diagnostics: [] }, shards: {}, backlinks: {}, searchDocs },
    components: { part: empty, events: [], repos: [] },
    timeline: { timeline: { commits: [], events: [], burnup: {} }, part: empty, statusHistory: {}, pathTimes: {}, registerTimes: {} },
    diagnostics: [],
  } as unknown as JoinInput;
}
