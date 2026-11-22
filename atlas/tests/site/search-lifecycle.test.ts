// Palette search and the documents' lifecycles (src/data/search.ts; koine's
// docs/governance/documents.md#生命周期): frozen and archived documents are left out of the text hits
// (the partial matches of a long query too) and of the entities a query names unless the search asks
// for them (the palette's toggle, off by default); a legacy document is returned with its lifecycle,
// so the palette marks it.
//
// The site module is loaded by a computed path: it is type-checked by the app config (its imports
// use the site's path aliases), not by this one.

import { describe, expect, it } from 'vitest';
import type { Entity, EntityId, Lifecycle, SearchDoc } from '../../shared/model.ts';

interface Hit { id: EntityId; kind: string; title: string; lifecycle?: Lifecycle; score: number }
interface RankSource { byId: ReadonlyMap<EntityId, Entity>; get(id: EntityId | undefined): Entity | undefined }
type Row = [EntityId, string, string, string | undefined, Lifecycle?];
interface Engine { search(query: string, limit: number, opts?: { frozen?: boolean }): Hit[] }
interface SearchModule {
  createEngine(docs: SearchDoc[], rows: Row[]): Promise<Engine>;
  entityRows(atlas: RankSource): Row[];
  rankHits(atlas: RankSource, query: string, hits: Hit[], opts?: { frozen?: boolean }): Hit[];
}

const SITE_SEARCH = new URL('../../src/data/search.ts', import.meta.url).pathname;
const { createEngine, entityRows, rankHits } = (await import(/* @vite-ignore */ SITE_SEARCH)) as SearchModule;

const e = (x: Record<string, unknown>) => x as unknown as Entity;
const list: Entity[] = [
  e({ id: 'docs/governance/a.md', kind: 'doc', title: '调度规则', lifecycle: 'active' }),
  e({ id: 'progress/history/cas/b.md', kind: 'record', title: '调度记录', lifecycle: 'archived' }),
  e({ id: 'docs/governance/cas-c.md', kind: 'doc', title: '调度旧页', lifecycle: 'frozen' }),
  e({ id: 'docs/research/d.md', kind: 'doc', title: '调度研究', lifecycle: 'legacy' }),
  e({ id: 'krepi/0.1/F04/T08', kind: 'task', title: '调度任务', project: 'krepi' }),
];
const byId = new Map(list.map(x => [x.id, x]));
const atlas: RankSource = { byId, get: id => (id === undefined ? undefined : byId.get(id)) };
const ids = (hits: Hit[]) => hits.map(h => h.id).sort();

describe('search and lifecycles', () => {
  it('passes each document lifecycle to the index', () => {
    expect(entityRows(atlas)).toEqual([
      ['docs/governance/a.md', 'doc', '调度规则', undefined, 'active'],
      ['progress/history/cas/b.md', 'record', '调度记录', undefined, 'archived'],
      ['docs/governance/cas-c.md', 'doc', '调度旧页', undefined, 'frozen'],
      ['docs/research/d.md', 'doc', '调度研究', undefined, 'legacy'],
      ['krepi/0.1/F04/T08', 'task', '调度任务', 'krepi'],
    ]);
  });

  it('leaves frozen and archived documents out of the hits unless asked for, and returns the lifecycle', async () => {
    const engine = await createEngine([{ id: 'progress/history/cas/b.md', kind: 'record', title: '调度记录', text: '归档的正文' }], entityRows(atlas));
    expect(ids(engine.search('调度', 20))).toEqual(['docs/governance/a.md', 'docs/research/d.md', 'krepi/0.1/F04/T08']);
    expect(ids(engine.search('调度', 20, { frozen: true }))).toEqual([...list.map(x => x.id)].sort());
    expect(engine.search('正文', 20)).toEqual([]);
    expect(ids(engine.search('正文', 20, { frozen: true }))).toEqual(['progress/history/cas/b.md']);
    expect(engine.search('调度研究', 20)[0]).toMatchObject({ id: 'docs/research/d.md', lifecycle: 'legacy' });
    expect(engine.search('调度任务', 20)[0].lifecycle).toBeUndefined();
  });

  it('leaves them out of the partial matches a long query adds too', async () => {
    const rows: Row[] = [
      ['docs/governance/x.md', 'doc', 'alpha beta gamma', undefined, 'active'],
      ['progress/history/cas/y.md', 'record', 'alpha beta delta', undefined, 'archived'],
    ];
    const engine = await createEngine([], rows);
    // One hit has all three terms; the archived record, with two of them, would follow it.
    expect(ids(engine.search('alpha beta gamma', 20))).toEqual(['docs/governance/x.md']);
    expect(ids(engine.search('alpha beta gamma', 20, { frozen: true }))).toEqual(['docs/governance/x.md', 'progress/history/cas/y.md']);
  });

  it('puts a named frozen or archived document first only when asked for', () => {
    expect(rankHits(atlas, 'progress/history/cas/b.md', [])).toEqual([]);
    expect(rankHits(atlas, 'progress/history/cas/b.md', [], { frozen: true }).map(h => [h.id, h.lifecycle])).toEqual([['progress/history/cas/b.md', 'archived']]);
    expect(rankHits(atlas, 'docs/research/d.md', []).map(h => [h.id, h.lifecycle])).toEqual([['docs/research/d.md', 'legacy']]);
  });
});
