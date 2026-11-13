// Palette ranking (src/data/search.ts, rankHits): entities the query names come before text hits,
// current work before frozen work, tasks before their criteria (review finding ux-desktop-5).
//
// The site module is loaded by a computed path: it is type-checked by the app config (its imports
// use the site's path aliases), not by this one.

import { describe, expect, it } from 'vitest';
import type { Entity, EntityId } from '../../shared/model.ts';

interface Hit { id: EntityId; kind: string; title: string; score: number }
interface RankSource { byId: ReadonlyMap<EntityId, Entity>; get(id: EntityId | undefined): Entity | undefined }
interface SearchModule {
  rankHits(atlas: RankSource, query: string, hits: Hit[]): Hit[];
  namedBy(atlas: RankSource, query: string): Entity[];
}

const SITE_SEARCH = new URL('../../src/data/search.ts', import.meta.url).pathname;
const { rankHits, namedBy } = (await import(/* @vite-ignore */ SITE_SEARCH)) as SearchModule;

function fixture(): RankSource {
  const e = (x: Record<string, unknown>) => x as unknown as Entity;
  const list: Entity[] = [
    e({ id: 'krepi', kind: 'project', title: 'krepi', project: 'krepi', state: 'active' }),
    e({ id: 'cas', kind: 'project', title: 'casxi-cas', project: 'cas', state: 'frozen' }),
    e({ id: 'kosmo', kind: 'project', title: 'kosmo', project: 'kosmo', state: 'planned' }),
    e({ id: 'krepi@0.1', kind: 'version', title: 'krepi 0.1', project: 'krepi', phase: 'active' }),
    e({ id: 'cas@0.5', kind: 'version', title: 'casxi-cas 0.5', project: 'cas', phase: 'frozen' }),
    e({ id: 'kosmo@0.1', kind: 'version', title: 'kosmo 0.1', project: 'kosmo', phase: 'active' }),
    e({ id: 'kosmo@1.0', kind: 'version', title: 'kosmo 1.0', project: 'kosmo', phase: 'future' }),
    e({ id: 'cas/0.5/F04', kind: 'milestone', title: '旧里程碑', project: 'cas', version: 'cas@0.5' }),
    e({ id: 'cas/0.5/F04/T08', kind: 'task', title: '旧任务', project: 'cas', version: 'cas@0.5' }),
    e({ id: 'krepi/0.1/F04', kind: 'milestone', title: '对象与能力', project: 'krepi', version: 'krepi@0.1' }),
    e({ id: 'krepi/0.1/F04/T08', kind: 'task', title: '生命周期', project: 'krepi', version: 'krepi@0.1' }),
    e({ id: 'krepi/0.1/F04/T08#D1', kind: 'criterion', title: 'D1', project: 'krepi', task: 'krepi/0.1/F04/T08' }),
    e({ id: 'krepi/0.1/F04/T08#D2', kind: 'criterion', title: 'D2', project: 'krepi', task: 'krepi/0.1/F04/T08' }),
    e({ id: 'krepi/0.1/F04/T02', kind: 'task', title: '另一个任务', project: 'krepi', version: 'krepi@0.1' }),
    e({ id: 'ADR-0040', kind: 'adr', title: 'krepi 子项目的初始能力', project: 'krepi' }),
    e({ id: 'KD-40', kind: 'finding', title: 'KD-40', project: 'krepi' }),
    e({ id: 'KD-61', kind: 'finding', title: 'KD-61', project: 'krepi' }),
    e({ id: 'casxi-build#338', kind: 'pr', title: 'docs: something', project: 'build', repo: 'casxi-build', number: 338 }),
    e({ id: 'krepi#34', kind: 'pr', title: 'feat: a', project: 'krepi', repo: 'krepi', number: 34 }),
    e({ id: 'casxi-cas#34', kind: 'pr', title: 'feat: b', project: 'cas', repo: 'casxi-cas', number: 34 }),
    e({ id: 'casxi-build#34', kind: 'pr', title: 'docs: c', project: 'build', repo: 'casxi-build', number: 34 }),
    e({ id: 'CAP-01', kind: 'capability', title: '能力一' }),
    e({ id: 'krepi@v0.1.0-dev.1', kind: 'checkpoint', title: 'v0.1.0-dev.1', project: 'krepi', version: 'krepi@0.1', tag: 'v0.1.0-dev.1' }),
    e({ id: 'krepi@540baf6', kind: 'commit', title: 'fix', project: 'krepi', repo: 'krepi', sha: '540baf6d00000000000000000000000000000000' }),
    e({ id: 'docs/a.md', kind: 'doc', title: '对象与能力' }),
  ];
  const byId = new Map(list.map(x => [x.id, x]));
  return { byId, get: id => (id === undefined ? undefined : byId.get(id)) };
}

const atlas = fixture();
const named = (q: string) => namedBy(atlas, q).map(e => e.id);
const text = (...ids: string[]): Hit[] => ids.map((id, i) => ({ id, kind: atlas.get(id)?.kind ?? 'doc', title: atlas.get(id)?.title ?? id, score: 10 - i }));

describe('rankHits', () => {
  it('puts the current task of a short id before the frozen one', () => {
    expect(named('F04/T08')).toEqual(['krepi/0.1/F04/T08', 'cas/0.5/F04/T08']);
    expect(named('f04/t08')).toEqual(['krepi/0.1/F04/T08', 'cas/0.5/F04/T08']);
    const out = rankHits(atlas, 'F04/T08', text('cas/0.5/F04/T08', 'krepi/0.1/F04/T02', 'krepi/0.1/F04/T08'));
    expect(out.map(h => h.id)).toEqual(['krepi/0.1/F04/T08', 'cas/0.5/F04/T08', 'krepi/0.1/F04/T02']);
  });

  it('takes the project and version qualifiers of a short id', () => {
    const out = rankHits(atlas, 'krepi F04/T08', text('krepi/0.1/F04/T08#D1', 'krepi/0.1/F04/T08#D2', 'krepi/0.1/F04', 'krepi/0.1/F04/T08'));
    expect(out[0].id).toBe('krepi/0.1/F04/T08');
    expect(named('krepi 0.1 F04/T08')).toEqual(['krepi/0.1/F04/T08']);
    expect(named('0.5/F04/T08')).toEqual(['cas/0.5/F04/T08']);
    expect(named('krepi F04/T08 D2')).toEqual(['krepi/0.1/F04/T08#D2']);
    expect(named('F04')).toEqual(['krepi/0.1/F04', 'cas/0.5/F04']);
  });

  it('names versions, ADRs, PRs, register numbers, checkpoints and commits by their short forms', () => {
    expect(named('kosmo 0.1')[0]).toBe('kosmo@0.1');
    expect(named('ADR-40')).toEqual(['ADR-0040']);
    expect(named('adr 40')).toEqual(['ADR-0040']);
    expect(named('PR 338')).toEqual(['casxi-build#338']);
    expect(named('#338')).toEqual(['casxi-build#338']);
    expect(named('pr#34')).toEqual(['casxi-build#34', 'krepi#34', 'casxi-cas#34']);
    expect(named('kd61')).toEqual(['KD-61']);
    expect(named('KD-61')).toEqual(['KD-61']);
    expect(named('cap1')).toEqual(['CAP-01']);
    expect(named('v0.1.0-dev.1')).toEqual(['krepi@v0.1.0-dev.1']);
    expect(named('540baf6d')).toEqual(['krepi@540baf6']);
  });

  it('puts exact titles first, current work before documents', () => {
    expect(named('对象与能力')).toEqual(['krepi/0.1/F04', 'docs/a.md']);
    const out = rankHits(atlas, '对象与能力', text('docs/a.md', 'krepi/0.1/F04/T02', 'krepi/0.1/F04'));
    expect(out.map(h => h.id)).toEqual(['krepi/0.1/F04', 'docs/a.md', 'krepi/0.1/F04/T02']);
  });

  it('leaves text hits alone when the query names nothing', () => {
    const hits = text('docs/a.md', 'KD-40');
    expect(rankHits(atlas, '生命周期 进度', hits)).toBe(hits);
    expect(named('')).toEqual([]);
  });
});
